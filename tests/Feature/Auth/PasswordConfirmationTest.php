<?php

namespace Tests\Feature\Auth;

use App\Models\Voter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PasswordConfirmationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_confirm_password_screen_can_be_rendered(): void
    {
        $user = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this->actingAs($user, 'voter')->get('/confirm-password');

        $response->assertStatus(200);
    }

    public function test_password_can_be_confirmed(): void
    {
        $user = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this->actingAs($user, 'voter')->post('/confirm-password', [
            'password' => 'password123',
        ]);

        $response->assertRedirect();
        $response->assertSessionHasNoErrors();
    }

    public function test_password_is_not_confirmed_with_invalid_password(): void
    {
        $user = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this->actingAs($user, 'voter')->post('/confirm-password', [
            'password' => 'wrong-password',
        ]);

        $response->assertSessionHasErrors();
    }
}
