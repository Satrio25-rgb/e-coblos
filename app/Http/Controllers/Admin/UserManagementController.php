<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Prodi;
use App\Models\Role;
use App\Models\User;
use App\Models\Voter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UserManagementController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Users/Index', [
            'voters' => Voter::query()
                ->with(['prodi:id,nama_prodi', 'adminAccount:id,voter_id,role,email'])
                ->orderBy('nama')
                ->paginate(10)
                ->withQueryString(),
            'prodis' => Prodi::query()
                ->orderBy('nama_prodi')
                ->get(['id', 'nama_prodi']),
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

        return to_route('admin.users.index')
            ->with('success', 'Voter berhasil ditambahkan. Password awalnya adalah NIM voter.');
    }

    public function updateRole(Request $request, Voter $voter): RedirectResponse
    {
        $role = $request->validate([
            'role' => ['required', Rule::in(['admin_kpu', 'bawaslu', 'saksi', 'voter'])],
        ])['role'];

        $account = $voter->adminAccount;

        if ($role === 'voter') {
            $account?->delete();

            return to_route('admin.users.index')
                ->with('success', 'Akses admin dicabut. Pengguna tetap dapat login sebagai voter menggunakan NIM.');
        }

        if (! $voter->email) {
            throw ValidationException::withMessages([
                'role' => 'Voter harus memiliki alamat email sebelum dapat ditugaskan sebagai admin KPU atau saksi.',
            ]);
        }

        if ($account) {
            $account->update([
                'name' => $voter->nama,
                'email' => $voter->email,
                'role' => $role,
                'role_id' => Role::query()->where('name', $role)->value('id'),
            ]);
            $voter->user()->associate($account);
            $voter->save();
        } else {
            $newUser = User::create([
                'voter_id' => $voter->id,
                'name' => $voter->nama,
                'email' => $voter->email,
                'password' => Hash::make($voter->nim),
                'role' => $role,
                'role_id' => Role::query()->where('name', $role)->value('id'),
            ]);
            $voter->user()->associate($newUser);
            $voter->save();
        }

        return to_route('admin.users.index')
            ->with('success', 'Role pengguna berhasil diperbarui. Password akun admin menggunakan NIM pengguna.');
    }

    public function resetPassword(Voter $voter): RedirectResponse
    {
        $password = Hash::make($voter->nim);

        $voter->update(['password' => $password]);
        $voter->adminAccount?->update(['password' => $password]);

        return to_route('admin.users.index')
            ->with('success', 'Password berhasil direset ke NIM pengguna.');
    }
}
