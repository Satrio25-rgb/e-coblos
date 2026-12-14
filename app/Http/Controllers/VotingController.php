<?php

namespace App\Http\Controllers;

use App\Models\Candidate;
use App\Models\Vote;
use App\Models\Voter;
use App\Models\VoterParticipation;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class VotingController extends Controller
{
    private const BALLOTS = [
        'bemu' => ['category' => 'PRESMA', 'title' => 'BEM Universitas'],
        'dpm' => ['category' => 'DPM', 'title' => 'Dewan Perwakilan Mahasiswa'],
        'bemf' => ['category' => 'BEM_FAKULTAS', 'title' => 'BEM Fakultas'],
        'hima' => ['category' => 'HIMA_PRODI', 'title' => 'Himpunan Mahasiswa Program Studi'],
    ];

    public function index(Request $request): Response
    {
        $voter = $request->user('voter')->load('prodi.fakultas');
        $activePeriod = $this->activePeriod();

        $candidates = Candidate::query()
            ->with(['kategori:id,nama', 'periode:id,nama,status'])
            ->when($activePeriod, fn ($query) => $query->where('periode_id', $activePeriod->id), fn ($query) => $query->whereRaw('1 = 0'))
            ->where(function ($query) use ($voter) {
                $query->whereHas('kategori', fn ($category) => $category->whereIn('nama', ['PRESMA', 'DPM']))
                    ->orWhere(function ($facultyCandidates) use ($voter) {
                        $facultyCandidates
                            ->where('fakultas_id', $voter->prodi->fakultas_id)
                            ->whereHas('kategori', fn ($category) => $category->where('nama', 'BEM_FAKULTAS'));
                    })
                    ->orWhere(function ($prodiCandidates) use ($voter) {
                        $prodiCandidates
                            ->where('prodi_id', $voter->prodi_id)
                            ->whereHas('kategori', fn ($category) => $category->where('nama', 'HIMA_PRODI'));
                    });
            })
            ->orderBy('nomor_urut')
            ->get();

        $ballots = collect(self::BALLOTS)->map(function (array $ballot, string $key) use ($candidates) {
            return [
                'key' => $key,
                'title' => $ballot['title'],
                'candidates' => $candidates
                    ->filter(fn (Candidate $candidate) => $candidate->kategori->nama === $ballot['category'])
                    ->values(),
            ];
        })->values();

        return Inertia::render('Voting/Index', [
            'ballots' => $ballots,
            'hasVoted' => $activePeriod ? VoterParticipation::where('voter_id', $voter->id)->where('periode_id', $activePeriod->id)->exists() : false,
            'activePeriod' => $activePeriod,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'selections' => ['required', 'array', 'min:1'],
            'selections.*' => ['required', 'integer', 'distinct', 'exists:candidates,id'],
        ]);

        $voter = $request->user('voter');

        try {
            DB::transaction(function () use ($validated, $voter) {
                $voter->load('prodi.fakultas');
                $activePeriod = $this->activePeriod();

                if (! $activePeriod) {
                    throw ValidationException::withMessages([
                        'selections' => 'Tidak ada periode pemilihan yang sedang dibuka.',
                    ]);
                }

                if (! $voter->canVote($activePeriod)) {
                    throw ValidationException::withMessages([
                        'selections' => 'Anda tidak terdaftar aktif pada DPT periode pemilihan ini.',
                    ]);
                }

                $candidates = Candidate::query()
                    ->with(['kategori:id,nama', 'periode:id,status'])
                    ->whereIn('id', array_values($validated['selections']))
                    ->where('periode_id', $activePeriod->id)
                    ->lockForUpdate()
                    ->get();

                if ($candidates->count() !== count($validated['selections'])) {
                    throw ValidationException::withMessages([
                        'selections' => 'Salah satu kandidat tidak ditemukan.',
                    ]);
                }

                $keys = $candidates->map(fn (Candidate $candidate) => "{$candidate->periode_id}-{$candidate->kategori_id}");

                if ($keys->unique()->count() !== $keys->count()) {
                    throw ValidationException::withMessages([
                        'selections' => 'Anda hanya dapat memilih satu kandidat untuk setiap kategori pemilihan.',
                    ]);
                }

                foreach ($candidates as $candidate) {
                    if ($candidate->periode->status !== 'OPEN' || ! $this->isEligible($candidate, $voter)) {
                        throw ValidationException::withMessages([
                            'selections' => 'Anda tidak memiliki hak pilih untuk salah satu kandidat yang dipilih.',
                        ]);
                    }

                    $hasVoted = VoterParticipation::query()
                        ->where('voter_id', $voter->id)
                        ->where('periode_id', $candidate->periode_id)
                        ->where('kategori_id', $candidate->kategori_id)
                        ->lockForUpdate()
                        ->exists();

                    if ($hasVoted) {
                        throw ValidationException::withMessages([
                            'selections' => 'Anda sudah menggunakan hak suara pada salah satu kategori pemilihan.',
                        ]);
                    }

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
                }
            });
        } catch (QueryException $exception) {
            if ($exception->getCode() === '23000') {
                throw ValidationException::withMessages([
                    'selections' => 'Hak suara Anda untuk kategori tersebut sudah digunakan.',
                ]);
            }

            throw $exception;
        }

        return to_route('pemilihan.index')
            ->with('success', 'Seluruh pilihan Anda berhasil direkam. Terima kasih telah berpartisipasi.');
    }

    private function isEligible(Candidate $candidate, Voter $voter): bool
    {
        return match ($candidate->kategori->nama) {
            'PRESMA', 'DPM' => true,
            'BEM_FAKULTAS' => (int) $candidate->fakultas_id === (int) $voter->prodi->fakultas_id,
            'HIMA_PRODI' => (int) $candidate->prodi_id === (int) $voter->prodi_id,
            default => false,
        };
    }

    private function activePeriod()
    {
        return \App\Models\Periode::query()
            ->where('status', 'OPEN')
            ->latest('id')
            ->first();
    }
}
