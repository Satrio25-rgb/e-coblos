<?php

namespace App\Http\Controllers;

use App\Models\Candidate;
use App\Models\Vote;
use App\Models\VoterParticipation;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PemilihanController extends Controller
{
    public function index(): Response
    {
        $candidates = Candidate::query()
            ->orderBy('nomor_urut')
            ->get();

        return Inertia::render('Pemilihan/Index', [
            'candidates' => $candidates,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'candidate_id' => ['required', 'integer', 'exists:candidates,id'],
        ]);

        $voter = $request->user('voter');

        try {
            DB::transaction(function () use ($validated, $voter) {
                // Lock the candidate so its category and period cannot change mid-vote.
                $candidate = Candidate::query()
                    ->lockForUpdate()
                    ->findOrFail($validated['candidate_id']);

                $hasVoted = VoterParticipation::query()
                    ->where('voter_id', $voter->id)
                    ->where('periode_id', $candidate->periode_id)
                    ->where('kategori_id', $candidate->kategori_id)
                    ->lockForUpdate()
                    ->exists();

                if ($hasVoted) {
                    throw ValidationException::withMessages([
                        'candidate_id' => 'Anda sudah menggunakan hak suara untuk kategori ini.',
                    ]);
                }

                // The ballot stays anonymous: voter identity is recorded only in
                // voter_participations, while votes contains no voter_id.
                Vote::create([
                    'candidate_id' => $candidate->id,
                    'periode_id' => $candidate->periode_id,
                    'kategori_id' => $candidate->kategori_id,
                ]);

                VoterParticipation::create([
                    'voter_id' => $voter->id,
                    'periode_id' => $candidate->periode_id,
                    'kategori_id' => $candidate->kategori_id,
                    'waktu_memilih' => now(),
                ]);
            });
        } catch (QueryException $exception) {
            // The unique index is the final protection against simultaneous requests.
            if ($exception->getCode() === '23000') {
                throw ValidationException::withMessages([
                    'candidate_id' => 'Anda sudah menggunakan hak suara untuk kategori ini.',
                ]);
            }

            throw $exception;
        }

        return to_route('pemilihan.index')
            ->with('success', 'Suara Anda berhasil direkam. Terima kasih telah berpartisipasi.');
    }
}
