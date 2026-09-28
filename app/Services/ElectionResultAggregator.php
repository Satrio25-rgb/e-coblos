<?php

namespace App\Services;

use App\Models\Candidate;
use App\Models\Periode;
use App\Models\Vote;

class ElectionResultAggregator
{
    public function forPeriod(Periode $periode): array
    {
        $votesByCandidate = Vote::query()
            ->where('periode_id', $periode->id)
            ->selectRaw('candidate_id, COUNT(*) as votes_count')
            ->groupBy('candidate_id')
            ->pluck('votes_count', 'candidate_id');

        $candidatesByCategory = Candidate::query()
            ->with('kategori:id,nama,level')
            ->where('periode_id', $periode->id)
            ->orderBy('kategori_id')
            ->orderBy('nomor_urut')
            ->get()
            ->groupBy('kategori_id');

        return $candidatesByCategory->map(function ($candidates) use ($votesByCandidate): array {
            $totalVotes = $candidates->sum(fn (Candidate $candidate): int => (int) ($votesByCandidate[$candidate->id] ?? 0));
            $candidateResults = $candidates->map(function (Candidate $candidate) use ($totalVotes, $votesByCandidate): array {
                $votes = (int) ($votesByCandidate[$candidate->id] ?? 0);

                return [
                    'id' => $candidate->id,
                    'nomorUrut' => $candidate->nomor_urut,
                    'namaPaslon' => $candidate->nama_paslon,
                    'foto' => $candidate->foto,
                    'votes' => $votes,
                    'percentage' => $totalVotes > 0 ? round(($votes / $totalVotes) * 100, 2) : 0,
                ];
            })->values();
            $highestVotes = $candidateResults->max('votes');
            $leaders = $highestVotes > 0
                ? $candidateResults->where('votes', $highestVotes)->values()
                : collect();

            return [
                'id' => $candidates->first()->kategori->id,
                'nama' => $candidates->first()->kategori->nama,
                'level' => $candidates->first()->kategori->level,
                'totalVotes' => $totalVotes,
                'winner' => $leaders->count() === 1 ? $leaders->first() : null,
                'isTie' => $leaders->count() > 1,
                'candidates' => $candidateResults,
            ];
        })->values()->all();
    }

    public function forPublishedPeriods()
    {
        return Periode::query()
            ->where('status', 'PUBLISHED')
            ->orderByDesc('start_date')
            ->orderByDesc('id');
    }

}