<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Periode;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\PeriodeLifecycleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PeriodeManagementController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Periods/Index', [
            'periods' => Periode::query()
                ->with(['panitia:id,name,email,role_id', 'panitia.role:id,name'])
                ->withCount(['candidates', 'voterPeriods'])
                ->orderByDesc('start_date')
                ->get(),
            'eligiblePanitia' => User::query()
                ->with('role:id,name')
                ->whereHas('role', fn ($query) => $query->whereIn('name', ['admin_kpu', 'saksi', 'bawaslu']))
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'role_id']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
        ]);

        Periode::create([...$data, 'status' => 'DRAFT']);

        return to_route('admin.periods.index')->with('success', 'Periode Pemira berhasil dibuat sebagai DRAFT.');
    }

    public function update(Request $request, Periode $periode): RedirectResponse
    {
        abort_unless($periode->status === 'DRAFT', 403);

        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
        ]);

        $periode->update($data);

        return to_route('admin.periods.index')->with('success', 'Informasi periode berhasil diperbarui.');
    }

    public function assignPanitia(Request $request, Periode $periode): RedirectResponse
    {
        abort_unless($periode->status === 'DRAFT', 403);

        $data = $request->validate([
            'user_ids' => ['present', 'array'],
            'user_ids.*' => ['integer', 'distinct', 'exists:users,id'],
        ]);

        $userIds = $data['user_ids'];
        $eligibleIds = User::query()
            ->whereIn('id', $userIds)
            ->whereHas('role', fn ($query) => $query->whereIn('name', ['admin_kpu', 'saksi', 'bawaslu']))
            ->pluck('id')
            ->all();

        if (count($eligibleIds) !== count($userIds)) {
            throw ValidationException::withMessages([
                'user_ids' => 'Hanya akun Admin KPU, Saksi, atau Bawaslu yang dapat ditugaskan sebagai panitia.',
            ]);
        }

        $previousIds = $periode->panitia()->pluck('users.id')->all();

        DB::transaction(function () use ($periode, $userIds, $previousIds): void {
            $periode->panitia()->sync($userIds);
            AuditLogger::log('ASSIGN_PERIODE_PANITIA', 'PeriodePanitia', [
                'periode_id' => $periode->id,
                'user_ids' => $previousIds,
            ], [
                'periode_id' => $periode->id,
                'user_ids' => $userIds,
            ]);
        });

        return to_route('admin.periods.index')->with('success', 'Penugasan panitia periode berhasil diperbarui.');
    }

    public function transition(Request $request, Periode $periode, PeriodeLifecycleService $lifecycle): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:OPEN,CLOSE,FINALIZE,PUBLISHED'],
        ]);

        $lifecycle->transition($periode, $data['status'], $request->user('web'));

        return to_route('admin.periods.index')->with('success', "Status periode {$periode->nama} berhasil diperbarui.");
    }
}