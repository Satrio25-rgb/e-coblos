<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Candidate;
use App\Models\Periode;
use App\Models\Vote;
use App\Models\VoterParticipation;
use App\Models\VoterPeriod;
use App\Models\Fakultas;
use App\Models\AuditLog;
use App\Services\ElectionResultAggregator;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function monitoring(Request $request): Response
    {
        $user = $request->user('web');
        $periodQuery = Periode::query();
        if ($user->effectiveRoleName() !== 'super_admin') {
            $periodQuery->whereHas('panitia', fn ($panitia) => $panitia->where('users.id', $user->id));
        }
        $periods = $periodQuery->orderByDesc('id')->get(['id','nama','status']);
        $period = $periods->firstWhere('id', (int) $request->query('periode_id'))
            ?? $periods->first(fn ($item) => $item->status === 'OPEN') ?? $periods->first();
        $resultsReady = $period && in_array($period->status, ['FINALIZE', 'PUBLISHED'], true);
        $canViewAudit = $user->effectiveRoleName() === 'super_admin' || $user->hasPermission('view_audit_log');
        $total = $period ? VoterPeriod::where('periode_id', $period->id)->where('status','ACTIVE')->whereHas('voter', fn ($q) => $q->where('is_active', true))->count() : 0;
        $voted = $period ? VoterParticipation::where('periode_id', $period->id)->whereHas('voter', fn ($q) => $q->where('is_active', true))->distinct()->count('voter_id') : 0;
        $votes = ($period && $resultsReady) ? Vote::where('periode_id', $period->id)->count() : 0;
        $byCandidate = $period
            ? Candidate::query()
                ->when($resultsReady, fn ($query) => $query->withCount('votes'))
                ->where('periode_id', $period->id)
                ->orderBy('nomor_urut')
                ->get(['id', 'nomor_urut', 'nama_paslon', 'foto', 'kategori_id'])
                ->map(function (Candidate $candidate) use ($resultsReady) {
                    if (! $resultsReady) {
                        $candidate->setAttribute('votes_count', 0);
                    }

                    return $candidate;
                })
            : collect();
        $faculty = $period ? \Illuminate\Support\Facades\DB::table('voter_periods')
            ->join('voters','voters.id','=','voter_periods.voter_id')->join('prodis','prodis.id','=','voters.prodi_id')
            ->join('fakultas','fakultas.id','=','prodis.fakultas_id')->where('voter_periods.periode_id',$period->id)
            ->where('voter_periods.status','ACTIVE')->where('voters.is_active',true)
            ->groupBy('fakultas.id','fakultas.nama_fakultas','prodis.id','prodis.nama_prodi')
            ->select('fakultas.nama_fakultas','prodis.nama_prodi',\Illuminate\Support\Facades\DB::raw('COUNT(DISTINCT voters.id) as voters_count'))->get() : collect();
        return Inertia::render('Admin/Monitoring/Index', [
            'periods'=>$periods, 'selectedPeriod'=>$period,
            'resultsReady'=>$resultsReady,
            'canViewAudit'=>$canViewAudit,
            'statistics'=>['totalDpt'=>$total,'votes'=>$votes,'voted'=>$voted,'notVoted'=>max(0,$total-$voted),'participation'=>$total ? round($voted*100/$total,1) : 0],
            'candidates'=>$byCandidate,
            'facultyParticipation'=>$faculty,
            'activity'=>$canViewAudit ? AuditLog::with('user:id,name')->latest('created_at')->limit(10)->get() : [],
            'lastLogin'=>$canViewAudit ? \Illuminate\Support\Facades\DB::table('login_histories')->whereNotNull('user_id')->orderByDesc('login_at')->limit(10)->get() : [],
        ]);
    }

    public function index(Request $request, ElectionResultAggregator $results): Response
    {
        $user = $request->user('web');
        $periodQuery = Periode::query();

        if ($user->effectiveRoleName() !== 'super_admin') {
            $periodQuery->whereHas('panitia', fn ($panitia) => $panitia->where('users.id', $user->id));
        }

        $periods = $periodQuery
            ->orderByDesc('start_date')
            ->orderByDesc('id')
            ->get(['id', 'nama', 'status', 'start_date', 'end_date']);
        $selectedPeriod = $periods->firstWhere('id', (int) $request->query('periode_id'));

        if (! $selectedPeriod) {
            $selectedPeriod = $periods->first(fn (Periode $periode) => in_array($periode->status, ['OPEN', 'CLOSE', 'FINALIZE', 'PUBLISHED'], true))
                ?? $periods->first();
        }

        $statistics = [
            'totalVoters' => 0,
            'votedVoters' => 0,
            'totalCandidates' => 0,
            'totalVotes' => 0,
            'turnoutRate' => 0,
            'resultsReady' => false,
        ];
        $periodResults = [];

        if ($selectedPeriod) {
            $statistics['totalVoters'] = VoterPeriod::query()
                ->where('periode_id', $selectedPeriod->id)
                ->where('status', 'ACTIVE')
                ->whereHas('voter', fn ($voters) => $voters->where('is_active', true))
                ->count();
            $statistics['votedVoters'] = VoterParticipation::query()
                ->where('periode_id', $selectedPeriod->id)
                ->whereHas('voter', fn ($voters) => $voters
                    ->where('is_active', true)
                    ->whereHas('voterPeriods', fn ($periods) => $periods
                        ->where('periode_id', $selectedPeriod->id)
                        ->where('status', 'ACTIVE')))
                ->distinct()
                ->count('voter_id');
            $statistics['totalCandidates'] = Candidate::query()
                ->where('periode_id', $selectedPeriod->id)
                ->count();
            $statistics['resultsReady'] = in_array($selectedPeriod->status, ['FINALIZE', 'PUBLISHED'], true);
            $statistics['totalVotes'] = $statistics['resultsReady']
                ? Vote::query()->where('periode_id', $selectedPeriod->id)->count()
                : 0;
            $statistics['turnoutRate'] = $statistics['totalVoters'] > 0
                ? round(($statistics['votedVoters'] / $statistics['totalVoters']) * 100, 1)
                : 0;
            $periodResults = $statistics['resultsReady'] ? $results->forPeriod($selectedPeriod) : [];
        }

        return Inertia::render('Admin/Dashboard', [
            'periods' => $periods,
            'selectedPeriod' => $selectedPeriod,
            'statistics' => $statistics,
            'results' => $periodResults,
        ]);
    }
}
