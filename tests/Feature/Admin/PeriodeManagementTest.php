<?php

namespace Tests\Feature\Admin;

use App\Models\Candidate;
use App\Models\Kategori;
use App\Models\Periode;
use App\Models\Role;
use App\Models\User;
use App\Models\Voter;
use App\Models\VoterPeriod;
use Inertia\Testing\AssertableInertia as Assert;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PeriodeManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_super_admin_can_create_period_and_assign_eligible_panitia(): void
    {
        $superAdmin = $this->makeUser('super_admin');
        $adminKpu = $this->makeUser('admin_kpu');

        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.periods.store'), [
                'nama' => 'Pemira Uji 2027',
                'start_date' => '2027-09-01',
                'end_date' => '2027-09-30',
            ])
            ->assertRedirect(route('admin.periods.index'));

        $periode = Periode::query()->where('nama', 'Pemira Uji 2027')->firstOrFail();
        $this->assertSame('DRAFT', $periode->status);

        $this->actingAs($superAdmin, 'web')
            ->put(route('admin.periods.panitia', $periode), ['user_ids' => [$adminKpu->id]])
            ->assertRedirect(route('admin.periods.index'));

        $this->assertDatabaseHas('periode_panitia', [
            'periode_id' => $periode->id,
            'user_id' => $adminKpu->id,
        ]);
    }

    public function test_period_lifecycle_is_linear_and_only_one_period_can_be_open(): void
    {
        $superAdmin = $this->makeUser('super_admin');
        $adminKpu = $this->makeUser('admin_kpu');
        $periode = Periode::create([
            'nama' => 'Pemira Lifecycle Test',
            'status' => 'DRAFT',
            'start_date' => '2027-09-01',
            'end_date' => '2027-09-30',
        ]);
        $periode->panitia()->attach($adminKpu);
        Candidate::create([
            'kategori_id' => Kategori::query()->where('nama', 'PRESMA')->value('id'),
            'periode_id' => $periode->id,
            'nomor_urut' => 1,
            'nama_paslon' => 'Paslon Lifecycle',
            'visi' => 'Visi',
            'misi' => 'Misi',
        ]);

        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.periods.transition', $periode), ['status' => 'FINALIZE'])
            ->assertSessionHasErrors('status');
        $this->assertSame('DRAFT', $periode->fresh()->status);

        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.periods.transition', $periode), ['status' => 'OPEN'])
            ->assertSessionHasErrors('status');
        $this->assertSame('DRAFT', $periode->fresh()->status);

        DB::table('periodes')->where('status', 'OPEN')->update(['status' => 'CLOSE']);

        $this->actingAs($superAdmin, 'web')
            ->post(route('admin.periods.transition', $periode), ['status' => 'OPEN'])
            ->assertRedirect(route('admin.periods.index'));
        $this->assertDatabaseHas('period_locks', [
            'periode_id' => $periode->id,
            'lock_candidate' => true,
            'lock_voting' => false,
        ]);

        foreach (['CLOSE', 'FINALIZE', 'PUBLISHED'] as $status) {
            $this->actingAs($superAdmin, 'web')
                ->post(route('admin.periods.transition', $periode), ['status' => $status])
                ->assertRedirect(route('admin.periods.index'));
        }

        $this->assertSame('PUBLISHED', $periode->fresh()->status);
        $this->assertDatabaseHas('period_locks', [
            'periode_id' => $periode->id,
            'lock_candidate' => true,
            'lock_voting' => true,
            'lock_result' => true,
        ]);
    }

    public function test_period_management_is_restricted_to_super_admin(): void
    {
        $adminKpu = $this->makeUser('admin_kpu');

        $this->actingAs($adminKpu, 'web')
            ->get(route('admin.periods.index'))
            ->assertForbidden();
    }

    public function test_super_admin_can_view_periods_and_eligible_panitia(): void
    {
        $superAdmin = $this->makeUser('super_admin');
        $adminKpu = $this->makeUser('admin_kpu');
        $this->makePeriod('Visible Period');

        $expectedPanitiaCount = User::query()
            ->whereHas('role', fn ($query) => $query->whereIn('name', ['admin_kpu', 'saksi', 'bawaslu']))
            ->count();

        $this->actingAs($superAdmin, 'web')
            ->get(route('admin.periods.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Periods/Index')
                ->has('periods', 2)
                ->has('eligiblePanitia', $expectedPanitiaCount)
                ->where('eligiblePanitia', function ($eligible) use ($adminKpu, $superAdmin) {
                    $ids = collect($eligible)->pluck('id');

                    return $ids->contains($adminKpu->id) && ! $ids->contains($superAdmin->id);
                }));
    }

    public function test_admin_kpu_can_only_create_candidates_in_assigned_draft_periods(): void
    {
        $adminKpu = $this->makeUser('admin_kpu');
        $assignedPeriod = $this->makePeriod('Assigned Period');
        $unassignedPeriod = $this->makePeriod('Unassigned Period');
        $assignedPeriod->panitia()->attach($adminKpu);
        $categoryId = Kategori::query()->where('nama', 'PRESMA')->value('id');

        $payload = [
            'kategori_id' => $categoryId,
            'nomor_urut' => 1,
            'nama_paslon' => 'Paslon Assigned',
            'visi' => 'Visi',
            'misi' => 'Misi',
        ];

        $this->actingAs($adminKpu, 'web')
            ->post(route('admin.candidates.store'), [...$payload, 'periode_id' => $assignedPeriod->id])
            ->assertRedirect(route('admin.candidates.index'));

        $this->actingAs($adminKpu, 'web')
            ->post(route('admin.candidates.store'), [...$payload, 'periode_id' => $unassignedPeriod->id])
            ->assertForbidden();
    }

    public function test_candidate_list_is_scoped_to_period_assignments(): void
    {
        $adminKpu = $this->makeUser('admin_kpu');
        $assignedPeriod = $this->makePeriod('Assigned Candidate Period');
        $unassignedPeriod = $this->makePeriod('Private Candidate Period');
        $assignedPeriod->panitia()->attach($adminKpu);
        $categoryId = Kategori::query()->where('nama', 'PRESMA')->value('id');

        foreach ([[$assignedPeriod, 'Visible Paslon'], [$unassignedPeriod, 'Hidden Paslon']] as [$periode, $name]) {
            Candidate::create([
                'kategori_id' => $categoryId,
                'periode_id' => $periode->id,
                'nomor_urut' => 1,
                'nama_paslon' => $name,
                'visi' => 'Visi',
                'misi' => 'Misi',
            ]);
        }

        $this->actingAs($adminKpu, 'web')
            ->get(route('admin.candidates.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Candidates/Index')
                ->has('candidates', 1)
                ->where('candidates.0.nama_paslon', 'Visible Paslon'));
    }

    public function test_operator_dashboard_counts_only_assigned_period_data(): void
    {
        $adminKpu = $this->makeUser('admin_kpu');
        $assignedPeriod = $this->makePeriod('Assigned Dashboard Period');
        $unassignedPeriod = $this->makePeriod('Private Dashboard Period');
        $assignedPeriod->panitia()->attach($adminKpu);
        $categoryId = Kategori::query()->where('nama', 'PRESMA')->value('id');
        $assignedCandidate = Candidate::create([
            'kategori_id' => $categoryId,
            'periode_id' => $assignedPeriod->id,
            'nomor_urut' => 1,
            'nama_paslon' => 'Assigned Dashboard Paslon',
            'visi' => 'Visi',
            'misi' => 'Misi',
        ]);
        Candidate::create([
            'kategori_id' => $categoryId,
            'periode_id' => $unassignedPeriod->id,
            'nomor_urut' => 1,
            'nama_paslon' => 'Private Dashboard Paslon',
            'visi' => 'Visi',
            'misi' => 'Misi',
        ]);
        $voter = Voter::query()->where('nim', '202612345')->firstOrFail();
        VoterPeriod::create([
            'voter_id' => $voter->id,
            'periode_id' => $assignedPeriod->id,
            'status' => 'ACTIVE',
        ]);

        $this->actingAs($adminKpu, 'web')
            ->get(route('admin.dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Dashboard')
                ->where('statistics.totalVoters', 1)
                ->where('statistics.votedVoters', 0)
                ->where('statistics.totalCandidates', 1)
                ->where('statistics.totalVotes', 0));
    }

    public function test_panitia_roles_receive_aligned_navigation_permissions_and_routes(): void
    {
        $adminKpu = $this->makeUser('admin_kpu');
        $saksi = $this->makeUser('saksi');
        $bawaslu = $this->makeUser('bawaslu');

        $this->assertFalse(in_array('manage_period', $adminKpu->permissionNames(), true));
        $this->assertFalse(in_array('manage_voter', $adminKpu->permissionNames(), true));
        $this->assertTrue(in_array('manage_candidate', $adminKpu->permissionNames(), true));

        $periode = $this->makePeriod('Panitia Access Period');
        $periode->panitia()->attach([$adminKpu->id, $saksi->id, $bawaslu->id]);

        $this->assertTrue(in_array('manage_voter', $adminKpu->fresh()->permissionNames(), true));

        $this->actingAs($adminKpu, 'web')
            ->get(route('admin.dpt.index'))
            ->assertOk();

        $this->actingAs($saksi, 'web')
            ->get(route('admin.monitoring.index'))
            ->assertOk();

        $this->actingAs($bawaslu, 'web')
            ->get(route('admin.audit-logs.index'))
            ->assertOk();
    }

    public function test_super_admin_role_changes_keep_rbac_role_id_in_sync(): void
    {
        $superAdmin = $this->makeUser('super_admin');
        $voter = Voter::create([
            'nim' => '209876543',
            'nama' => 'Panitia Bawaslu',
            'email' => 'bawaslu@example.test',
            'prodi_id' => \App\Models\Prodi::query()->value('id'),
            'password' => 'password',
            'is_active' => true,
        ]);

        $this->actingAs($superAdmin, 'web')
            ->patch(route('admin.users.role', $voter), ['role' => 'bawaslu'])
            ->assertRedirect(route('admin.users.index'));

        $this->assertSame(
            Role::query()->where('name', 'bawaslu')->value('id'),
            $voter->fresh()->adminAccount->role_id
        );
    }

    private function makeUser(string $roleName): User
    {
        return User::factory()->create([
            'role' => $roleName,
            'role_id' => Role::query()->where('name', $roleName)->value('id'),
        ]);
    }

    private function makePeriod(string $name): Periode
    {
        return Periode::create([
            'nama' => $name,
            'status' => 'DRAFT',
            'start_date' => '2027-09-01',
            'end_date' => '2027-09-30',
        ]);
    }
}
