<?php

namespace Tests\Feature\Auth;

use App\Models\Role;
use App\Models\User;
use App\Models\Voter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_login_screen_can_be_rendered(): void
    {
        $response = $this->get('/login');

        $response->assertStatus(200);
    }

    public function test_super_admin_can_login_with_seeded_credentials(): void
    {
        $superAdmin = User::query()->where('email', 'sa@unusida.ac.id')->firstOrFail();

        $this->assertSame('super_admin', $superAdmin->role);
        $this->assertTrue(Hash::check('password123', $superAdmin->password));
        $this->assertStringStartsWith('$2y$', $superAdmin->password);

        $response = $this->post('/admin/login', [
            'email' => $superAdmin->email,
            'password' => 'password123',
        ]);

        $this->assertAuthenticated('web');
        $response->assertRedirect(route('admin.dashboard'));

        $this->get(route('admin.dashboard'))->assertOk();
    }

    public function test_admin_can_authenticate_using_the_admin_login_screen(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin_kpu',
            'role_id' => Role::query()->where('name', 'admin_kpu')->value('id'),
        ]);

        $response = $this->post('/admin/login', [
            'email' => $admin->email,
            'password' => 'password',
        ]);

        $this->assertAuthenticated('web');
        $response->assertRedirect(route('admin.dashboard'));

        $this->get(route('admin.dashboard'))->assertOk();
    }

    public function test_admin_can_login_and_access_dashboard_even_when_voter_session_was_active(): void
    {
        $voter = Voter::query()->where('nim', '202612345')->firstOrFail();
        $superAdmin = User::query()->where('email', 'sa@unusida.ac.id')->firstOrFail();

        $this->actingAs($voter, 'voter')->get('/admin/login')->assertOk();

        $response = $this->actingAs($voter, 'voter')->post('/admin/login', [
            'email' => $superAdmin->email,
            'password' => 'password123',
        ]);

        $this->assertAuthenticated('web');
        $this->assertGuest('voter');
        $response->assertRedirect(route('admin.dashboard'));

        $this->get(route('admin.dashboard'))->assertOk();
    }

    public function test_authenticated_admin_is_redirected_from_admin_login_to_admin_dashboard(): void
    {
        $admin = User::factory()->create([
            'role' => 'saksi',
            'role_id' => Role::query()->where('name', 'saksi')->value('id'),
        ]);

        $response = $this->actingAs($admin, 'web')->get('/admin/login');

        $response->assertRedirect(route('admin.dashboard'));
    }

    public function test_voter_can_authenticate_using_the_login_screen(): void
    {
        $voter = Voter::query()->where('nim', '202612345')->firstOrFail();

        $this->post('/login', [
            'nim' => $voter->nim,
            'password' => 'password123',
        ]);

        $this->assertAuthenticated('voter');
    }

    public function test_authenticated_voter_is_redirected_from_login_to_voter_dashboard(): void
    {
        /** @var Voter $voter */
        $voter = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this->actingAs($voter, 'voter')->get('/login');

        $response->assertRedirect(route('dashboard'));
    }

    public function test_admin_cannot_access_voter_area(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin_kpu',
            'role_id' => Role::query()->where('name', 'admin_kpu')->value('id'),
        ]);

        $response = $this->actingAs($admin, 'web')->get('/dashboard');

        $response->assertRedirect(route('login'));
        $this->assertGuest('voter');
    }

    public function test_voter_cannot_access_admin_area(): void
    {
        $voter = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this->actingAs($voter, 'voter')->get('/admin/dashboard');

        $response->assertRedirect(route('admin.login'));
        $this->assertGuest('web');
    }

    public function test_permission_is_required_for_admin_candidate_area(): void
    {
        $saksi = User::factory()->create([
            'role' => 'saksi',
            'role_id' => Role::query()->where('name', 'saksi')->value('id'),
        ]);

        $response = $this->actingAs($saksi, 'web')->get('/admin/candidates/create');

        $response->assertForbidden();
    }

    public function test_voter_can_logout(): void
    {
        $voter = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this->actingAs($voter, 'voter')->post('/logout');

        $this->assertGuest('voter');
        $response->assertRedirect('/');
    }
}
