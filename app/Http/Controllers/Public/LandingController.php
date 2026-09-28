<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\Candidate;
use App\Models\Kategori;
use App\Models\Periode;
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

        return Inertia::render('Welcome', [
            'activePeriod' => $activePeriod,
            'candidates' => $candidates,
            'categories' => $categories,
            'hasPublishedResults' => Periode::query()->where('status', 'PUBLISHED')->exists(),
        ]);
    }
}
