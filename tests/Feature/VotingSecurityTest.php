<?php

namespace Tests\Feature;

use App\Models\Candidate;
use App\Models\Kategori;
use App\Models\Periode;
use App\Models\Voter;
use App\Models\VoterPeriod;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class VotingSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_voter_cannot_vote_twice_for_the_same_period_and_category(): void
    {
        $voter = Voter::query()->where('nim', '202612345')->firstOrFail();
        $candidate = Candidate::query()
            ->whereHas('kategori', fn ($query) => $query->where('nama', 'PRESMA'))
            ->firstOrFail();

        $this->actingAs($voter, 'voter')
            ->post(route('pemilihan.vote'), ['selections' => [$candidate->id]])
            ->assertRedirect(route('pemilihan.index'));

        $this->actingAs($voter, 'voter')
            ->from(route('pemilihan.index'))
            ->post(route('pemilihan.vote'), ['selections' => [$candidate->id]])
            ->assertSessionHasErrors('selections');

        $this->assertDatabaseCount('votes', 1);
        $this->assertDatabaseCount('voter_participations', 1);
    }

    public function test_active_voting_isolated_to_the_latest_open_period(): void
    {
        $currentPeriod = Periode::query()->where('status', 'OPEN')->firstOrFail();
        $category = Kategori::query()->where('nama', 'PRESMA')->firstOrFail();
        $newPeriod = Periode::create([
            'nama' => 'Pemira Test 2027',
            'status' => 'OPEN',
            'start_date' => '2027-09-01',
            'end_date' => '2027-09-30',
        ]);
        $newCandidate = Candidate::create([
            'kategori_id' => $category->id,
            'periode_id' => $newPeriod->id,
            'nomor_urut' => 1,
            'nama_paslon' => 'Paslon Test 2027',
            'visi' => 'Visi test',
            'misi' => 'Misi test',
        ]);
        $oldCandidate = Candidate::query()
            ->where('periode_id', $currentPeriod->id)
            ->where('kategori_id', $category->id)
            ->firstOrFail();
        $voter = Voter::query()->where('nim', '202612345')->firstOrFail();
        VoterPeriod::create([
            'voter_id' => $voter->id,
            'periode_id' => $newPeriod->id,
            'status' => 'ACTIVE',
        ]);

        $response = $this->actingAs($voter, 'voter')
            ->post(route('pemilihan.vote'), ['selections' => [$oldCandidate->id]]);

        $response->assertSessionHasErrors('selections');
        $this->assertDatabaseMissing('votes', ['candidate_id' => $oldCandidate->id]);

        $this->actingAs($voter, 'voter')
            ->post(route('pemilihan.vote'), ['selections' => [$newCandidate->id]])
            ->assertRedirect(route('pemilihan.index'));
    }

    public function test_votes_do_not_store_voter_identity(): void
    {
        $this->assertFalse(Schema::hasColumn('votes', 'voter_id'));
        $this->assertFalse(Schema::hasColumn('votes', 'nim'));
    }

    public function test_voter_without_period_dpt_cannot_vote(): void
    {
        $period = Periode::query()->where('status', 'OPEN')->firstOrFail();
        $category = Kategori::query()->where('nama', 'PRESMA')->firstOrFail();
        $candidate = Candidate::query()->where('periode_id', $period->id)->where('kategori_id', $category->id)->firstOrFail();
        $voter = Voter::create([
            'nim' => '209999999',
            'password' => Hash::make('password'),
            'nama' => 'Tanpa DPT',
            'prodi_id' => $candidate->prodi_id ?? \App\Models\Prodi::first()->id,
            'is_active' => true,
        ]);

        $this->actingAs($voter, 'voter')
            ->from(route('pemilihan.index'))
            ->post(route('pemilihan.vote'), ['selections' => [$candidate->id]])
            ->assertSessionHasErrors('selections');
    }
}
