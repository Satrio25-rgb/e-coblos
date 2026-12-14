<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Candidate;
use App\Models\Kategori;
use App\Models\Periode;
use App\Models\VoterParticipation;
use App\Models\VoterPeriod;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LandingController extends Controller
{
    public function index(Request $request): Response
    {
        // Resolve one public period using the election lifecycle priority.
        $activePeriod = Periode::query()
            ->whereIn('status', ['OPEN', 'PUBLISHED', 'FINALIZE', 'CLOSE'])
            ->orderByRaw("CASE status WHEN 'OPEN' THEN 1 WHEN 'PUBLISHED' THEN 2 WHEN 'FINALIZE' THEN 3 WHEN 'CLOSE' THEN 4 END")
            ->orderByDesc('id')
            ->first();

        $candidates = collect();

        if ($activePeriod) {
            $candidates = Candidate::query()
                ->where('periode_id', $activePeriod->id)
                ->with([
                    'kategori:id,nama,level',
                    'fakultas:id,nama_fakultas',
                    'prodi:id,nama_prodi',
                ])
                ->orderBy('kategori_id')
                ->orderBy('nomor_urut')
                ->get();
        }

        $categories = Kategori::query()->orderBy('id')->get();

        $statistics = [
            'totalDpt' => 0,
            'votesIn' => 0,
            'participationRate' => 0,
        ];

        if ($activePeriod) {
            $statistics['totalDpt'] = VoterPeriod::query()
                ->where('periode_id', $activePeriod->id)
                ->where('status', 'ACTIVE')
                ->whereHas('voter', fn ($voters) => $voters->where('is_active', true))
                ->count();
            $statistics['votesIn'] = VoterParticipation::query()
                ->where('periode_id', $activePeriod->id)
                ->distinct()
                ->count('voter_id');
            $statistics['participationRate'] = $statistics['totalDpt'] > 0
                ? round(($statistics['votesIn'] / $statistics['totalDpt']) * 100, 1)
                : 0;
        }

        return Inertia::render('Landing', [
            'activePeriod' => $activePeriod,
            'candidates' => $candidates,
            'categories' => $categories,
            'statistics' => $statistics,
            'hasPublishedResults' => Periode::query()->where('status', 'PUBLISHED')->exists(),
        ]);
    }
}
