<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Periode;
use App\Models\VoterPeriod;
use App\Services\AuditLogger;
use App\Services\DptImportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DptManagementController extends Controller
{
    public function index(Request $request): Response
    {
        $periods = Periode::query()
            ->orderByDesc('start_date')
            ->get(['id', 'nama', 'status']);
        $defaultPeriod = $periods->firstWhere('status', 'DRAFT') ?? $periods->first();
        $periodId = $request->query('periode_id', $defaultPeriod?->id);
        $selectedPeriod = $periods->firstWhere('id', (int) $periodId);
        $search = trim((string) $request->query('search', ''));

        $enrollments = VoterPeriod::query()
            ->with('voter:id,nim,nama,email,prodi_id,is_active', 'voter.prodi:id,nama_prodi')
            ->where('periode_id', $selectedPeriod?->id ?? 0)
            ->when($search !== '', function ($query) use ($search): void {
                $query->whereHas('voter', function ($voters) use ($search): void {
                    $voters->where('nim', 'like', "%{$search}%")
                        ->orWhere('nama', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('status')
            ->orderBy('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/Dpt/Index', [
            'periods' => $periods,
            'selectedPeriod' => $selectedPeriod,
            'enrollments' => $enrollments,
            'filters' => $request->only('search'),
        ]);
    }

    public function import(Request $request, DptImportService $importer): RedirectResponse
    {
        $data = $request->validate([
            'periode_id' => ['required', 'integer', 'exists:periodes,id'],
            'file' => ['required', 'file', 'mimes:csv,txt,xlsx,xls', 'max:10240'],
        ]);
        $periode = Periode::query()->findOrFail($data['periode_id']);
        $counts = $importer->import($request->file('file'), $periode);

        return to_route('admin.dpt.index', ['periode_id' => $periode->id])
            ->with('success', sprintf(
                'Import DPT %s selesai: %d enrolment baru, %d diaktifkan kembali, %d sudah aktif, %d voter baru.',
                $periode->nama,
                $counts['enrolled'],
                $counts['reactivated'],
                $counts['already_active'],
                $counts['created'],
            ));
    }

    public function updateStatus(Request $request, VoterPeriod $voterPeriod): RedirectResponse
    {
        $data = $request->validate([
            'periode_id' => ['required', 'integer', 'exists:periodes,id'],
            'status' => ['required', Rule::in(['ACTIVE', 'INACTIVE'])],
        ]);

        abort_unless((int) $data['periode_id'] === $voterPeriod->periode_id, 404);
        DB::transaction(function () use ($voterPeriod, $data): void {
            $periode = Periode::query()->lockForUpdate()->findOrFail($voterPeriod->periode_id);
            abort_unless($periode->status === 'DRAFT', 403);

            $oldStatus = $voterPeriod->status;
            $voterPeriod->update(['status' => $data['status']]);
            AuditLogger::log('UPDATE_DPT_STATUS', 'VoterPeriod', [
                'periode_id' => $voterPeriod->periode_id,
                'status' => $oldStatus,
            ], [
                'periode_id' => $voterPeriod->periode_id,
                'status' => $data['status'],
            ]);
        });

        return to_route('admin.dpt.index', ['periode_id' => $data['periode_id']])
            ->with('success', 'Status enrolment DPT berhasil diperbarui.');
    }

    public function template(): \Symfony\Component\HttpFoundation\Response
    {
        return response("NIM,Nama,Email,Prodi\r\n20260001,Nama Mahasiswa,nama@kampus.ac.id,Teknik Informatika\r\n")
            ->header('Content-Type', 'text/csv; charset=UTF-8')
            ->header('Content-Disposition', 'attachment; filename="template-dpt.csv"');
    }
}