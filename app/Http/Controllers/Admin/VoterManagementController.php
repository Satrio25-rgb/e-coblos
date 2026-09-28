<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Prodi;
use App\Models\Role;
use App\Models\User;
use App\Models\Voter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;

class VoterManagementController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $prodiId = $request->query('prodi');

        $query = Voter::query()
            ->with(['prodi:id,nama_prodi', 'adminAccount:id,voter_id,email,role']);

        if ($search !== '') {
            $query->where(function ($voters) use ($search) {
                $voters->where('nama', 'like', "%{$search}%")
                    ->orWhere('nim', 'like', "%{$search}%");
            });
        }

        if (filled($prodiId) && $prodiId !== 'all') {
            $query->where('prodi_id', $prodiId);
        }

        return Inertia::render('Admin/Voters/Index', [
            'voters' => $query
                ->orderBy('nama')
                ->paginate(10)
                ->withQueryString(),
            'prodis' => Prodi::query()
                ->orderBy('nama_prodi')
                ->get(['id', 'nama_prodi']),
            'filters' => $request->only('search', 'prodi'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'nim' => ['required', 'string', 'max:30', 'unique:voters,nim'],
            'nama' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:voters,email', 'unique:users,email'],
            'prodi_id' => ['required', 'exists:prodis,id'],
        ]);

        Voter::create([
            ...$data,
            'password' => Hash::make($data['nim']),
            'is_active' => true,
        ]);

        return to_route('admin.voters.index')
            ->with('success', 'Data DPT berhasil ditambahkan. Password login voter adalah NIM.');
    }

    public function importCsv(Request $request): RedirectResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt', 'max:5120'],
        ]);

        $handle = fopen($request->file('file')->getRealPath(), 'r');

        if ($handle === false) {
            throw ValidationException::withMessages([
                'file' => 'File CSV tidak dapat dibaca.',
            ]);
        }

        $imported = 0;
        $line = 0;

        try {
            DB::beginTransaction();

            while (($row = fgetcsv($handle, 0, ',')) !== false) {
                $line++;

                // Always skip the first row, which contains the CSV header.
                if ($line === 1) {
                    continue;
                }

                if ($row === [null] || count(array_filter($row, fn ($value) => trim((string) $value) !== '')) === 0) {
                    continue;
                }

                $row = array_map(fn ($value) => trim((string) $value), $row);
                $row[0] = preg_replace('/^\xEF\xBB\xBF/', '', $row[0]);

                if (count($row) < 4) {
                    throw ValidationException::withMessages([
                        'file' => "Baris {$line} tidak memiliki empat kolom: NIM, Nama, Email, Prodi.",
                    ]);
                }

                $prodiName = $row[3];

                // Match the full name or a partial value such as "Informatika"
                // against an existing "Teknik Informatika" record.
                $prodi = ctype_digit($prodiName)
                    ? Prodi::find($prodiName)
                    : Prodi::query()
                        ->where('nama_prodi', $prodiName)
                        ->orWhere('nama_prodi', 'like', "%{$prodiName}%")
                        ->first();

                if (! $prodi) {
                    $defaultFaculty = \App\Models\Fakultas::firstOrCreate([
                        'nama_fakultas' => 'Belum Ditentukan',
                    ]);

                    $prodi = Prodi::firstOrCreate(
                        ['nama_prodi' => $prodiName],
                        ['fakultas_id' => $defaultFaculty->id]
                    );
                }

                $validator = Validator::make([
                    'nim' => $row[0],
                    'nama' => $row[1],
                    'email' => $row[2],
                    'prodi_id' => $prodi->id,
                ], [
                    'nim' => ['required', 'string', 'max:30', 'unique:voters,nim'],
                    'nama' => ['required', 'string', 'max:255'],
                    'email' => ['required', 'email', 'max:255', 'unique:voters,email', 'unique:users,email'],
                    'prodi_id' => ['required', 'exists:prodis,id'],
                ]);

                if ($validator->fails()) {
                    throw ValidationException::withMessages([
                        'file' => "Data pada baris {$line} tidak valid: ".implode(' ', $validator->errors()->all()),
                    ]);
                }

                Voter::create([
                    'nim' => $row[0],
                    'nama' => $row[1],
                    'email' => $row[2],
                    'prodi_id' => $prodi->id,
                    'password' => Hash::make($row[0]),
                    'is_active' => true,
                ]);

                $imported++;
            }

            if ($imported === 0) {
                throw ValidationException::withMessages([
                    'file' => 'Tidak ada data voter yang dapat diimpor dari file CSV.',
                ]);
            }

            DB::commit();
        } catch (\Throwable $exception) {
            DB::rollBack();

            throw $exception;
        } finally {
            fclose($handle);
        }

        return to_route('admin.voters.index')
            ->with('success', "Berhasil mengimpor {$imported} data DPT. Password setiap voter adalah NIM masing-masing.");
    }

    public function promoteToAdmin(Request $request, Voter $voter): RedirectResponse
    {
        $role = $request->validate([
            'role' => ['required', Rule::in(['admin_kpu', 'bawaslu', 'saksi'])],
        ])['role'];

        if (! $voter->email) {
            throw ValidationException::withMessages([
                'role' => 'Voter harus memiliki email sebelum dapat dijadikan panitia.',
            ]);
        }

        if ($voter->adminAccount) {
            throw ValidationException::withMessages([
                'role' => 'Voter ini sudah memiliki akun panitia.',
            ]);
        }

        $existingUser = User::query()->where('email', $voter->email)->first();

        if ($existingUser) {
            throw ValidationException::withMessages([
                'role' => 'Email voter ini sudah digunakan oleh akun admin lain.',
            ]);
        }

        $plainPassword = Str::password(12, true, true, false, false);

        $newUser = User::create([
            'voter_id' => $voter->id,
            'name' => $voter->nama,
            'email' => $voter->email,
            'password' => Hash::make($plainPassword),
            'role' => $role,
            'role_id' => Role::query()->where('name', $role)->value('id'),
        ]);
        $voter->user()->associate($newUser);
        $voter->save();

        return to_route('admin.voters.index')
            ->with('success', 'Akun panitia berhasil dibuat.')
            ->with('adminCredentials', [
                'email' => $voter->email,
                'password' => $plainPassword,
                'role' => $role,
            ]);
    }

    public function demoteAdmin(Voter $voter): RedirectResponse
    {
        $voter->adminAccount?->delete();

        return to_route('admin.voters.index')
            ->with('success', 'Akun panitia dicopot. Akun voter dengan NIM tetap aktif.');
    }

    public function resetVoterPassword(Voter $voter): RedirectResponse
    {
        $voter->update([
            'password' => Hash::make($voter->nim),
        ]);

        return to_route('admin.voters.index')
            ->with('success', 'Password login voter berhasil direset ke NIM.');
    }
}
