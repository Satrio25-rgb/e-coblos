<?php

namespace App\Services;

use App\Models\Periode;
use App\Models\Prodi;
use App\Models\Voter;
use App\Models\VoterPeriod;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Reader\Csv;

class DptImportService
{
    public function import(UploadedFile $file, Periode $periode): array
    {
        if ($periode->status !== 'DRAFT') {
            throw ValidationException::withMessages([
                'periode_id' => 'Import DPT hanya dapat dilakukan saat periode berstatus DRAFT.',
            ]);
        }

        $rows = $this->readRows($file);
        $headers = $this->mapHeaders($rows[0] ?? []);
        $preparedRows = [];
        $seenNims = [];

        foreach (array_slice($rows, 1, null, true) as $index => $row) {
            $line = $index + 1;
            $values = [];

            foreach ($headers as $field => $column) {
                $values[$field] = trim((string) ($row[$column] ?? ''));
            }

            if (count(array_filter($values, fn ($value) => $value !== '')) === 0) {
                continue;
            }

            $nim = $values['nim'] ?? '';

            if ($nim === '') {
                $this->invalidRow($line, 'NIM wajib diisi.');
            }

            if (isset($seenNims[$nim])) {
                $this->invalidRow($line, "NIM {$nim} muncul lebih dari sekali di file.");
            }

            $seenNims[$nim] = true;
            $voter = Voter::query()->where('nim', $nim)->first();
            $prodi = null;

            if (! $voter) {
                $prodiValue = $values['prodi'] ?? '';
                $prodi = ctype_digit($prodiValue)
                    ? Prodi::query()->find($prodiValue)
                    : Prodi::query()->where('nama_prodi', $prodiValue)->first();

                $validator = Validator::make([
                    'nim' => $nim,
                    'nama' => $values['nama'] ?? '',
                    'email' => $values['email'] ?? null,
                    'prodi_id' => $prodi?->id,
                ], [
                    'nim' => ['required', 'string', 'max:30', 'unique:voters,nim'],
                    'nama' => ['required', 'string', 'max:255'],
                    'email' => ['nullable', 'email', 'max:255', 'unique:voters,email', 'unique:users,email'],
                    'prodi_id' => ['required', 'exists:prodis,id'],
                ]);

                if ($validator->fails()) {
                    $this->invalidRow($line, implode(' ', $validator->errors()->all()));
                }
            }

            $preparedRows[] = [
                'line' => $line,
                'nim' => $nim,
                'nama' => $values['nama'] ?? '',
                'email' => ($values['email'] ?? '') !== '' ? $values['email'] : null,
                'prodi_id' => $prodi?->id,
                'voter' => $voter,
            ];
        }

        if ($preparedRows === []) {
            throw ValidationException::withMessages([
                'file' => 'Tidak ada data DPT yang dapat diimpor dari file.',
            ]);
        }

        return DB::transaction(function () use ($preparedRows, $periode): array {
            $lockedPeriod = Periode::query()->lockForUpdate()->findOrFail($periode->id);

            if ($lockedPeriod->status !== 'DRAFT') {
                throw ValidationException::withMessages([
                    'periode_id' => 'Import DPT hanya dapat dilakukan saat periode berstatus DRAFT.',
                ]);
            }

            $counts = ['created' => 0, 'enrolled' => 0, 'already_active' => 0, 'reactivated' => 0];

            foreach ($preparedRows as $row) {
                $voter = $row['voter'];

                if (! $voter) {
                    $voter = Voter::create([
                        'nim' => $row['nim'],
                        'nama' => $row['nama'],
                        'email' => $row['email'],
                        'prodi_id' => $row['prodi_id'],
                        'password' => Hash::make($row['nim']),
                        'is_active' => true,
                    ]);
                    $counts['created']++;
                }

                $enrollment = VoterPeriod::query()
                    ->where('voter_id', $voter->id)
                    ->where('periode_id', $periode->id)
                    ->first();

                if (! $enrollment) {
                    VoterPeriod::create([
                        'voter_id' => $voter->id,
                        'periode_id' => $periode->id,
                        'status' => 'ACTIVE',
                    ]);
                    $counts['enrolled']++;
                } elseif ($enrollment->status === 'INACTIVE') {
                    $enrollment->update(['status' => 'ACTIVE']);
                    $counts['reactivated']++;
                } else {
                    $counts['already_active']++;
                }
            }

            AuditLogger::log('IMPORT_DPT', 'VoterPeriod', null, [
                'periode_id' => $periode->id,
                'rows' => count($preparedRows),
                'created_voters' => $counts['created'],
                'new_enrollments' => $counts['enrolled'],
                'reactivated_enrollments' => $counts['reactivated'],
            ]);

            return $counts;
        });
    }

    private function readRows(UploadedFile $file): array
    {
        $extension = strtolower($file->getClientOriginalExtension());
        $readerType = match ($extension) {
            'xlsx' => 'Xlsx',
            'xls' => 'Xls',
            'csv', 'txt' => 'Csv',
            default => null,
        };

        if (! $readerType) {
            throw ValidationException::withMessages([
                'file' => 'Gunakan file Excel (.xlsx/.xls) atau CSV (.csv).',
            ]);
        }

        try {
            $reader = IOFactory::createReader($readerType);
            $reader->setReadDataOnly(true);

            if ($reader instanceof Csv) {
                $reader->setDelimiter($this->detectDelimiter($file->getRealPath()));
            }

            $spreadsheet = $reader->load($file->getRealPath());

            try {
                $rows = $spreadsheet->getActiveSheet()->toArray(null, false, true, false);
            } finally {
                $spreadsheet->disconnectWorksheets();
            }
        } catch (\Throwable $exception) {
            throw ValidationException::withMessages([
                'file' => 'File tidak dapat dibaca. Pastikan file Excel atau CSV valid.',
            ]);
        }

        if (count($rows) > 10001) {
            throw ValidationException::withMessages([
                'file' => 'File maksimal berisi 10.000 baris data.',
            ]);
        }

        return $rows;
    }

    private function detectDelimiter(string $path): string
    {
        $handle = fopen($path, 'r');
        $firstLine = $handle !== false ? (string) fgets($handle) : '';

        if ($handle !== false) {
            fclose($handle);
        }

        $delimiters = [',', ';', "\t"];
        $delimiter = ',';
        $maximumColumns = 0;

        foreach ($delimiters as $candidate) {
            $columns = count(str_getcsv($firstLine, $candidate));
            if ($columns > $maximumColumns) {
                $maximumColumns = $columns;
                $delimiter = $candidate;
            }
        }

        return $delimiter;
    }

    private function mapHeaders(array $headerRow): array
    {
        $normalized = [];

        foreach ($headerRow as $index => $header) {
            $label = preg_replace('/[^\pL\pN]/u', '', mb_strtolower(trim((string) $header)));
            $normalized[$label] = $index;
        }

        $aliases = [
            'nim' => ['nim'],
            'nama' => ['nama', 'namalengkap'],
            'email' => ['email', 'alamatemail'],
            'prodi' => ['prodi', 'programstudi', 'namaprodi'],
        ];
        $mapped = [];

        foreach ($aliases as $field => $labels) {
            foreach ($labels as $label) {
                if (array_key_exists($label, $normalized)) {
                    $mapped[$field] = $normalized[$label];
                    break;
                }
            }
        }

        if (! isset($mapped['nim'], $mapped['nama'], $mapped['prodi'])) {
            throw ValidationException::withMessages([
                'file' => 'Header wajib memuat kolom NIM, Nama, dan Prodi/Program Studi. Email bersifat opsional.',
            ]);
        }

        return $mapped;
    }

    private function invalidRow(int $line, string $message): never
    {
        throw ValidationException::withMessages([
            'file' => "Data baris {$line} tidak valid: {$message}",
        ]);
    }
}