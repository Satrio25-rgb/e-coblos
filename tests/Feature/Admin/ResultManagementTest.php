<?php

namespace Tests\Feature\Admin;

use App\Models\Candidate;
use App\Models\Kategori;
use App\Models\Periode;
use App\Models\Role;
use App\Models\User;
use App\Models\Vote;
use App\Models\Voter;
use App\Models\VoterParticipation;
use App\Models\VoterPeriod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ResultManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_admin_results_are_hidden_until_finalize_and_aggregated_by_candidate(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('Result Lifecycle Test', 'CLOSE');
        [$firstCandidate, $secondCandidate] = $this->makeCandidates($periode);
        $this->recordVotes($periode, $firstCandidate, 3);
        $this->recordVotes($periode, $secondCandidate, 1);

        $this->actingAs($admin, 'web')
            ->get(route('admin.results.index', ['periode_id' => $periode->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Results/Index')
                ->where('resultsReady', false)
                ->has('results', 0));

        $periode->update(['status' => 'FINALIZE']);

        $this->actingAs($admin, 'web')
            ->get(route('admin.results.index', ['periode_id' => $periode->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('resultsReady', true)
                ->has('results', 1)
                ->where('results.0.totalVotes', 4)
                ->where('results.0.winner.id', $firstCandidate->id)
                ->where('results.0.candidates.0.votes', 3)
                ->where('results.0.candidates.0.percentage', 75)
                ->missing('results.0.candidates.0.voterId'));
    }

    public function test_dashboard_is_period_scoped_and_withholds_vote_totals_before_finalize(): void
    {
        $admin = $this->makeUser('admin_kpu');
        $periode = $this->makePeriod('Dashboard Lifecycle Test', 'OPEN');
        $periode->panitia()->attach($admin);
        [$candidate] = $this->makeCandidates($periode);
        $this->recordVotes($periode, $candidate, 2);
        $voter = Voter::query()->where('nim', '202612345')->firstOrFail();
        VoterPeriod::create([
            'voter_id' => $voter->id,
            'periode_id' => $periode->id,
            'status' => 'ACTIVE',
        ]);
        VoterParticipation::create([
            'voter_id' => $voter->id,
            'periode_id' => $periode->id,
            'kategori_id' => $candidate->kategori_id,
            'waktu_memilih' => now(),
        ]);

        $this->actingAs($admin, 'web')
            ->get(route('admin.dashboard', ['periode_id' => $periode->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('selectedPeriod.id', $periode->id)
                ->where('statistics.totalVoters', 1)
                ->where('statistics.votedVoters', 1)
                ->where('statistics.turnoutRate', 100)
                ->where('statistics.resultsReady', false)
                ->where('statistics.totalVotes', 0)
                ->has('results', 0));

        $periode->update(['status' => 'FINALIZE']);

        $this->actingAs($admin, 'web')
            ->get(route('admin.dashboard', ['periode_id' => $periode->id]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('statistics.resultsReady', true)
                ->where('statistics.totalVotes', 2)
                ->where('results.0.candidates.0.votes', 2));
    }

    public function test_operator_can_only_monitor_assigned_periods(): void
    {
        $admin = $this->makeUser('admin_kpu');
        $assigned = $this->makePeriod('Assigned Results', 'FINALIZE');
        $unassigned = $this->makePeriod('Private Results', 'FINALIZE');
        $assigned->panitia()->attach($admin);
        [$assignedCandidate] = $this->makeCandidates($assigned);
        [$unassignedCandidate] = $this->makeCandidates($unassigned);
        $this->recordVotes($assigned, $assignedCandidate, 2);
        $this->recordVotes($unassigned, $unassignedCandidate, 9);

        $this->actingAs($admin, 'web')
            ->get(route('admin.results.index', ['periode_id' => $unassigned->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('periods', 1)
                ->where('selectedPeriod.id', $assigned->id)
                ->where('results.0.totalVotes', 2));

        $this->actingAs($admin, 'web')
            ->get(route('admin.dashboard', ['periode_id' => $unassigned->id]))
            ->assertInertia(fn (Assert $page) => $page
                ->has('periods', 1)
                ->where('selectedPeriod.id', $assigned->id));
    }

    public function test_public_results_only_include_published_periods(): void
    {
        $finalized = $this->makePeriod('Not Published Results', 'FINALIZE');
        $published = $this->makePeriod('Published Results', 'PUBLISHED');
        [$finalCandidate] = $this->makeCandidates($finalized);
        [$publishedCandidate] = $this->makeCandidates($published);
        $this->recordVotes($finalized, $finalCandidate, 5);
        $this->recordVotes($published, $publishedCandidate, 2);

        $this->get(route('public.results.index', ['periode_id' => $finalized->id]))
            ->assertNotFound();

        $this->get(route('public.results.index', ['periode_id' => $published->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Public/Results')
                ->has('periods', 1)
                ->where('selectedPeriod.id', $published->id)
                ->where('results.0.totalVotes', 2)
                ->missing('results.0.candidates.0.voterId'));

        $this->get(route('home'))
            ->assertInertia(fn (Assert $page) => $page->where('hasPublishedResults', true));
    }

    public function test_finalized_results_can_be_exported_without_voter_identity(): void
    {
        $admin = $this->makeUser('super_admin');
        $periode = $this->makePeriod('CSV Result Test', 'FINALIZE');
        [$candidate] = $this->makeCandidates($periode);
        $candidate->update(['nama_paslon' => '=HYPERLINK("https://example.test")']);
        $this->recordVotes($periode, $candidate, 2);

        $response = $this->actingAs($admin, 'web')
            ->get(route('admin.results.export', ['periode_id' => $periode->id]))
            ->assertDownload('hasil-pemira-'.$periode->id.'.csv');

        $this->assertStringContainsString('Pasangan Calon', $response->streamedContent());
    $this->assertStringContainsString("'=HYPERLINK", $response->streamedContent());
        $this->assertStringContainsString('Paslon Dua '.$periode->id.'",0,0%,', $response->streamedContent());
    }

    public function test_result_export_requires_export_permission_and_finalized_lifecycle(): void
    {
        $bawaslu = $this->makeUser('bawaslu');
        $periode = $this->makePeriod('Restricted Export Test', 'CLOSE');
        $periode->panitia()->attach($bawaslu);

        $this->actingAs($bawaslu, 'web')
            ->get(route('admin.results.export', ['periode_id' => $periode->id]))
            ->assertForbidden();

        $adminKpu = $this->makeUser('admin_kpu');
        $periode->panitia()->attach($adminKpu);

        $this->actingAs($adminKpu, 'web')
            ->get(route('admin.results.export', ['periode_id' => $periode->id]))
            ->assertForbidden();
    }

    private function makeUser(string $roleName): User
    {
        return User::factory()->create([
            'role' => $roleName,
            'role_id' => Role::query()->where('name', $roleName)->value('id'),
        ]);
    }

    private function makePeriod(string $name, string $status): Periode
    {
        return Periode::create([
            'nama' => $name,
            'status' => $status,
            'start_date' => '2027-09-01',
            'end_date' => '2027-09-30',
        ]);
    }

    private function makeCandidates(Periode $periode): array
    {
        $category = Kategori::query()->where('nama', 'PRESMA')->firstOrFail();
        $first = Candidate::create([
            'kategori_id' => $category->id,
            'periode_id' => $periode->id,
            'nomor_urut' => 1,
            'nama_paslon' => 'Paslon Satu '.$periode->id,
            'visi' => 'Visi',
            'misi' => 'Misi',
        ]);
        $second = Candidate::create([
            'kategori_id' => $category->id,
            'periode_id' => $periode->id,
            'nomor_urut' => 2,
            'nama_paslon' => 'Paslon Dua '.$periode->id,
            'visi' => 'Visi',
            'misi' => 'Misi',
        ]);

        return [$first, $second];
    }

    private function recordVotes(Periode $periode, Candidate $candidate, int $count): void
    {
        for ($index = 0; $index < $count; $index++) {
            Vote::create([
                'candidate_id' => $candidate->id,
                'periode_id' => $periode->id,
                'kategori_id' => $candidate->kategori_id,
            ]);
        }
    }
}