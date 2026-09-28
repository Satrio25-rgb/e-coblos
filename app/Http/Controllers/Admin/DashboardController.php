<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Candidate;
use App\Models\Periode;
use App\Models\Vote;
use App\Models\VoterParticipation;
use App\Models\VoterPeriod;
use App\Services\ElectionResultAggregator;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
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
