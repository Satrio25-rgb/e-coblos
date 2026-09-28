<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Periode;
use App\Services\ElectionResultAggregator;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Inertia\Inertia;
use Inertia\Response;

class ResultManagementController extends Controller
{
    public function index(Request $request, ElectionResultAggregator $aggregator): Response
    {
        $periodQuery = Periode::query();
        $user = $request->user('web');

        if ($user->effectiveRoleName() !== 'super_admin') {
            $periodQuery->whereHas('panitia', fn ($panitia) => $panitia->where('users.id', $user->id));
        }

        $periods = $periodQuery->orderByDesc('start_date')->orderByDesc('id')->get(['id', 'nama', 'status']);
        $selectedPeriod = $periods->firstWhere('id', (int) $request->query('periode_id'));

        if (! $selectedPeriod) {
            $selectedPeriod = $periods->first(fn (Periode $periode) => in_array($periode->status, ['FINALIZE', 'PUBLISHED'], true))
                ?? $periods->first();
        }

        $resultsReady = $selectedPeriod
            && in_array($selectedPeriod->status, ['FINALIZE', 'PUBLISHED'], true);

        return Inertia::render('Admin/Results/Index', [
            'periods' => $periods,
            'selectedPeriod' => $selectedPeriod,
            'resultsReady' => $resultsReady,
            'results' => $resultsReady ? $aggregator->forPeriod($selectedPeriod) : [],
            'canExport' => $user->effectiveRoleName() === 'super_admin' || $user->hasPermission('export_result'),
        ]);
    }

    public function export(Request $request, ElectionResultAggregator $aggregator): StreamedResponse
    {
        $periodQuery = Periode::query();
        $user = $request->user('web');

        if ($user->effectiveRoleName() !== 'super_admin') {
            $periodQuery->whereHas('panitia', fn ($panitia) => $panitia->where('users.id', $user->id));
        }

        $periode = $periodQuery->findOrFail($request->integer('periode_id'));
        abort_unless(in_array($periode->status, ['FINALIZE', 'PUBLISHED'], true), 403);
        $results = $aggregator->forPeriod($periode);
        $filename = 'hasil-pemira-'.$periode->id.'.csv';

        return response()->streamDownload(function () use ($results): void {
            $output = fopen('php://output', 'w');
            fwrite($output, "\xEF\xBB\xBF");
            fputcsv($output, ['Kategori', 'Nomor Urut', 'Pasangan Calon', 'Jumlah Suara', 'Persentase', 'Status']);

            foreach ($results as $category) {
                $highestVotes = collect($category['candidates'])->max('votes');
                $winnerId = $category['winner']['id'] ?? null;

                foreach ($category['candidates'] as $candidate) {
                    $isLeader = $highestVotes > 0 && $candidate['votes'] === $highestVotes;
                    $status = $category['isTie'] && $isLeader
                        ? 'Seri'
                        : ($winnerId === $candidate['id'] ? 'Perolehan tertinggi' : '');

                    fputcsv($output, [
                        $this->safeCsvText($category['nama']),
                        $candidate['nomorUrut'],
                        $this->safeCsvText($candidate['namaPaslon']),
                        $candidate['votes'],
                        $candidate['percentage'].'%',
                        $status,
                    ]);
                }
            }

            fclose($output);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function safeCsvText(string $value): string
    {
        return preg_match('/^[\t\r ]*[=+\-@]/', $value) === 1 ? "'".$value : $value;
    }
}