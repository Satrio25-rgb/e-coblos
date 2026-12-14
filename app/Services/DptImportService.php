<?php

namespace App\Services;

use App\Models\Periode;
use App\Models\Prodi;
use App\Models\Voter;
use App\Models\VoterPeriod;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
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
                $fakultasValue = $values['fakultas'] ?? null;
                $prodi = Prodi::resolveByName($prodiValue, $fakultasValue);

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
                'is_active' => ! in_array(strtolower($values['status'] ?? 'aktif'), ['nonaktif', 'inactive', '0', 'tidak aktif'], true),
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
                        'is_active' => $row['is_active'],
                    ]);
                    $counts['created']++;
                } elseif (array_key_exists('is_active', $row)) {
                    $voter->update(['is_active' => $row['is_active']]);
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

    /** Return validated rows without writing anything, for the pre-import preview. */
    public function preview(UploadedFile $file): array
    {
        $rows = $this->readRows($file);
        $headers = $this->mapHeaders($rows[0] ?? []);
        return collect(array_slice($rows, 1))->filter(fn ($row) => count(array_filter($row, fn ($value) => trim((string) $value) !== '')) > 0)
            ->take(100)->map(function ($row) use ($headers) {
                $values = [];
                foreach ($headers as $field => $column) $values[$field] = trim((string) ($row[$column] ?? ''));
                return $values;
            })->values()->all();
    }

    private function readRows(UploadedFile $file): array
    {
        $extension = strtolower($file->getClientOriginalExtension());
        if ($extension === 'xlsx' && ! class_exists('ZipArchive')) {
            return $this->readXlsxWithoutZip($file->getRealPath());
        }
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

    private function readXlsxWithoutZip(string $path): array
    {
        $dir = storage_path('app/'.uniqid('xlsx_', true));
        if (! is_dir($dir)) mkdir($dir, 0777, true);
        $command = 'tar -xf '.escapeshellarg($path).' -C '.escapeshellarg($dir);
        exec($command, $output, $code);
        if ($code !== 0 || ! file_exists($dir.'/xl/worksheets/sheet1.xml')) {
            $this->invalidRow(1, 'File XLSX tidak dapat dibaca pada server.');
        }
        $shared = [];
        if (file_exists($dir.'/xl/sharedStrings.xml')) {
            $xml = simplexml_load_file($dir.'/xl/sharedStrings.xml');
            foreach ($xml->si as $item) $shared[] = (string) ($item->t ?? implode('', array_map('strval', (array) $item->r)));
        }
        $sheet = simplexml_load_file($dir.'/xl/worksheets/sheet1.xml');
        $rows = [];
        foreach ($sheet->sheetData->row as $row) {
            $values = [];
            foreach ($row->c as $cell) {
                $ref = (string) $cell['r']; preg_match('/([A-Z]+)/', $ref, $match);
                $column = 0; foreach (str_split($match[1] ?? 'A') as $char) $column = $column * 26 + ord($char) - 64; $column--;
                $value = (string) ($cell->v ?? ''); if ((string) $cell['t'] === 's') $value = $shared[(int) $value] ?? $value;
                $values[$column] = $value;
            }
            if ($values) { ksort($values); $rows[] = array_values($values); }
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
        $normalizedHeaders = [];
        foreach ($headerRow as $index => $header) {
            $value = $this->normalizeHeader((string) $header);
            if ($value === '') {
                continue;
            }

            $normalizedHeaders[$value] = $index;
            $normalizedHeaders[$this->compactHeader($value)] = $index;
        }

        $aliases = [
            'nim' => ['nim', 'nim mahasiswa', 'nomor induk mahasiswa'],
            'nama' => ['nama', 'nama lengkap', 'nama mahasiswa'],
            'email' => ['email', 'alamat email'],
            'fakultas' => ['fakultas', 'nama fakultas'],
            'prodi' => ['prodi', 'program studi', 'nama prodi'],
            'status' => ['status', 'status mahasiswa', 'aktif'],
        ];

        $mapped = [];
        foreach ($aliases as $field => $labels) {
            foreach ($labels as $label) {
                $lookup = $this->normalizeHeader($label);
                if (array_key_exists($lookup, $normalizedHeaders)) {
                    $mapped[$field] = $normalizedHeaders[$lookup];
                    break;
                }

                $compact = $this->compactHeader($lookup);
                if (array_key_exists($compact, $normalizedHeaders)) {
                    $mapped[$field] = $normalizedHeaders[$compact];
                    break;
                }
            }
        }

        Log::info('DPT import headers normalized', [
            'raw_headers' => $headerRow,
            'normalized_headers' => $normalizedHeaders,
            'mapped_headers' => $mapped,
        ]);

        if (! isset($mapped['nim'], $mapped['nama'], $mapped['prodi'])) {
            throw ValidationException::withMessages([
                'file' => 'Header wajib memuat kolom NIM, Nama/Nama Lengkap, dan Prodi/Program Studi.',
            ]);
        }

        return $mapped;
    }

    private function normalizeHeader(string $header): string
    {
        $normalized = str_replace(["\xEF\xBB\xBF", "\u{FEFF}"], '', $header);
        $normalized = trim($normalized);
        $normalized = mb_strtolower($normalized, 'UTF-8');
        $normalized = preg_replace('/\s+/', ' ', $normalized) ?? $normalized;
        $normalized = preg_replace('/[^\pL\pN\s]+/u', ' ', $normalized) ?? $normalized;
        $normalized = preg_replace('/\s+/', ' ', $normalized) ?? $normalized;

        return trim($normalized);
    }

    private function compactHeader(string $header): string
    {
        return preg_replace('/\s+/', '', $this->normalizeHeader($header)) ?? '';
    }

    private function invalidRow(int $line, string $message): never
    {
        throw ValidationException::withMessages([
            'file' => "Data baris {$line} tidak valid: {$message}",
        ]);
    }
}
