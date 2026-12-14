<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Periode;
use App\Models\DptImport;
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
        $this->authorizeDptAccess($request);
        $periodQuery = Periode::query();
        if ($request->user('web')->effectiveRoleName() === 'admin_kpu') {
            $periodQuery->whereHas('panitia', fn ($query) => $query->where('users.id', $request->user('web')->id));
        }
        $periods = $periodQuery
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
            'statistics' => [
                'total' => \App\Models\Voter::query()->count(),
                'active' => \App\Models\Voter::query()->where('is_active', true)->count(),
                'inactive' => \App\Models\Voter::query()->where('is_active', false)->count(),
                'voted' => $selectedPeriod ? \App\Models\VoterParticipation::query()->where('periode_id', $selectedPeriod->id)->distinct('voter_id')->count('voter_id') : 0,
                'notVoted' => max(0, ($selectedPeriod ? VoterPeriod::query()->where('periode_id', $selectedPeriod->id)->where('status', 'ACTIVE')->count() : 0) - ($selectedPeriod ? \App\Models\VoterParticipation::query()->where('periode_id', $selectedPeriod->id)->distinct('voter_id')->count('voter_id') : 0)),
            ],
            'importHistory' => DptImport::with('user:id,name')->latest()->limit(10)->get(),
        ]);
    }

    public function preview(Request $request, DptImportService $importer): \Illuminate\Http\JsonResponse
    {
        $this->authorizeDptAccess($request);
        $request->validate(['file' => ['required', 'file', 'mimes:csv,txt,xlsx,xls', 'max:10240']]);
        return response()->json(['rows' => $importer->preview($request->file('file'))]);
    }

    public function import(Request $request, DptImportService $importer): RedirectResponse
    {
        $this->authorizeDptAccess($request);
        $data = $request->validate([
            'periode_id' => ['required', 'integer', 'exists:periodes,id'],
            'file' => ['required', 'file', 'mimes:csv,txt,xlsx,xls', 'max:10240'],
        ]);
        $periode = Periode::query()->findOrFail($data['periode_id']);
        $this->assertCanManagePeriodDpt($request, $periode);
        try {
            $counts = $importer->import($request->file('file'), $periode);
            DptImport::create(['periode_id'=>$periode->id, 'user_id'=>$request->user('web')->id,
                'file_name'=>$request->file('file')->getClientOriginalName(), 'success_count'=>$counts['enrolled'] + $counts['reactivated'] + $counts['already_active'],
                'failed_count'=>0, 'status'=>'SUCCESS']);
        } catch (\Throwable $exception) {
            DptImport::create(['periode_id'=>$periode->id, 'user_id'=>$request->user('web')->id,
                'file_name'=>$request->file('file')->getClientOriginalName(), 'success_count'=>0, 'failed_count'=>1,
                'status'=>'FAILED', 'error_message'=>mb_substr($exception->getMessage(), 0, 1000)]);
            throw $exception;
        }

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
        $this->authorizeDptAccess($request);
        $data = $request->validate([
            'periode_id' => ['required', 'integer', 'exists:periodes,id'],
            'status' => ['required', Rule::in(['ACTIVE', 'INACTIVE'])],
        ]);

        abort_unless((int) $data['periode_id'] === $voterPeriod->periode_id, 404);
        DB::transaction(function () use ($request, $voterPeriod, $data): void {
            $periode = Periode::query()->lockForUpdate()->findOrFail($voterPeriod->periode_id);
            $this->assertCanManagePeriodDpt($request, $periode);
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

    public function template(Request $request): \Symfony\Component\HttpFoundation\Response
    {
        $this->authorizeDptAccess($request);

        return response("NIM,Nama,Email,Prodi\r\n20260001,Nama Mahasiswa,nama@kampus.ac.id,Teknik Informatika\r\n")
            ->header('Content-Type', 'text/csv; charset=UTF-8')
            ->header('Content-Disposition', 'attachment; filename="template-dpt.csv"');
    }

    private function authorizeDptAccess(Request $request): void
    {
        $user = $request->user('web');
        $allowed = $user->effectiveRoleName() === 'super_admin'
            || ($user->effectiveRoleName() === 'admin_kpu' && $user->assignedPeriodes()->exists());
        abort_unless($allowed, 403);
    }

    private function assertCanManagePeriodDpt(Request $request, Periode $periode): void
    {
        $user = $request->user('web');
        if ($user->effectiveRoleName() !== 'super_admin') {
            abort_unless(
                $user->effectiveRoleName() === 'admin_kpu'
                && $periode->panitia()->where('users.id', $user->id)->exists(),
                403
            );
        }
    }
}
