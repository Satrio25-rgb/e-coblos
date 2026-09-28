<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Services\ElectionResultAggregator;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PublishedResultController extends Controller
{
    public function index(Request $request, ElectionResultAggregator $aggregator): Response
    {
        $periods = $aggregator->forPublishedPeriods()
            ->get(['id', 'nama', 'status', 'start_date', 'end_date']);
        $selectedPeriod = $periods->firstWhere('id', (int) $request->query('periode_id'));

        if ($request->filled('periode_id') && ! $selectedPeriod) {
            abort(404);
        }

        $selectedPeriod ??= $periods->first();

        return Inertia::render('Public/Results', [
            'periods' => $periods,
            'selectedPeriod' => $selectedPeriod,
            'results' => $selectedPeriod ? $aggregator->forPeriod($selectedPeriod) : [],
        ]);
    }
}