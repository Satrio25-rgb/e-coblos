<?php

namespace Tests\Feature;

use App\Models\Voter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_profile_page_is_displayed(): void
    {
        $user = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this
            ->actingAs($user, 'voter')
            ->get('/profile');

        $response->assertOk();
    }

    public function test_profile_information_can_be_updated(): void
    {
        $user = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this
            ->actingAs($user, 'voter')
            ->patch('/profile', [
                'name' => 'Test User',
                'email' => 'test@example.com',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/profile');

        $user->refresh();

        $this->assertSame('Test User', $user->nama);
        $this->assertSame('test@example.com', $user->email);
    }

    public function test_email_verification_status_is_unchanged_when_the_email_address_is_unchanged(): void
    {
        $user = Voter::query()->where('nim', '202612345')->firstOrFail();
        $user->update(['email' => 'existing@example.com']);

        $response = $this
            ->actingAs($user, 'voter')
            ->patch('/profile', [
                'name' => 'Test User',
                'email' => $user->email,
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/profile');

        $this->assertSame($user->email, $user->refresh()->email);
    }

    public function test_voter_cannot_delete_their_account(): void
    {
        $user = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this
            ->actingAs($user, 'voter')
            ->delete('/profile', [
                'password' => 'password123',
            ]);

        $response->assertStatus(405);
        $this->assertAuthenticatedAs($user, 'voter');
        $this->assertNotNull($user->fresh());
    }
}
