<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Candidate;
use App\Models\Kategori;
use App\Models\Periode;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Models\Vote;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class AuditLogTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_candidate_crud_is_audited(): void
    {
        $admin = User::factory()->create(['role' => 'admin_kpu']);
        $this->actingAs($admin, 'web');
        $candidate = Candidate::create($this->candidateAttributes());
        $candidate->update(['nama_paslon' => 'Paslon Audit Updated']);
        $candidate->delete();

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'CREATE_CANDIDATE',
            'module' => 'Candidate',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'UPDATE_CANDIDATE',
            'module' => 'Candidate',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'DELETE_CANDIDATE',
            'module' => 'Candidate',
        ]);
    }

    public function test_user_role_change_and_password_are_audited_without_password(): void
    {
        $admin = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($admin, 'web');
        $subject = User::factory()->create(['role' => 'voter']);
        AuditLog::query()->delete();

        $subject->update(['role' => 'admin_kpu']);
        $subject->update(['password' => 'new-secret']);

        $roleLog = AuditLog::query()->where('action', 'CHANGE_USER_ROLE')->latest('id')->firstOrFail();
        $passwordLog = AuditLog::query()->where('action', 'RESET_USER_PASSWORD')->latest('id')->firstOrFail();
        $this->assertSame('voter', $roleLog->old_values['role']);
        $this->assertSame('admin_kpu', $roleLog->new_values['role']);
        $this->assertArrayNotHasKey('password', $passwordLog->new_values ?? []);
    }

    public function test_role_permission_change_is_audited(): void
    {
        $admin = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($admin, 'web');
        $role = Role::query()->where('name', 'saksi')->firstOrFail();
        $permission = Permission::query()->where('name', 'manage_candidate')->firstOrFail();
        $role->revokePermission($permission);
        AuditLog::query()->where('action', 'REVOKE_PERMISSION')->delete();

        $role->grantPermission($permission);

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'GRANT_PERMISSION',
            'module' => 'RolePermission',
        ]);
    }

    public function test_vote_creation_is_not_audited_as_voter_identity(): void
    {
        $admin = User::factory()->create(['role' => 'super_admin']);
        $this->actingAs($admin, 'web');
        $candidate = Candidate::query()->firstOrFail();
        AuditLog::query()->delete();

        Vote::create([
            'candidate_id' => $candidate->id,
            'periode_id' => $candidate->periode_id,
            'kategori_id' => $candidate->kategori_id,
        ]);

        $this->assertDatabaseMissing('audit_logs', ['module' => 'Vote']);
        $this->assertDatabaseMissing('audit_logs', ['module' => 'VoterParticipation']);
    }

    private function candidateAttributes(): array
    {
        return [
            'kategori_id' => Kategori::query()->firstOrFail()->id,
            'periode_id' => Periode::query()->firstOrFail()->id,
            'nomor_urut' => 999,
            'nama_paslon' => 'Paslon Audit',
            'visi' => 'Visi audit',
            'misi' => 'Misi audit',
        ];
    }
}