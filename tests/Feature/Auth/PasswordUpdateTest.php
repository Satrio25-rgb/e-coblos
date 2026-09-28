<?php

namespace Tests\Feature\Auth;

use App\Models\Voter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PasswordUpdateTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_password_can_be_updated(): void
    {
        $user = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this
            ->actingAs($user, 'voter')
            ->from('/profile')
            ->put('/password', [
                'current_password' => 'password123',
                'password' => 'new-password',
                'password_confirmation' => 'new-password',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/profile');

        $this->assertTrue(Hash::check('new-password', $user->refresh()->password));
    }

    public function test_correct_password_must_be_provided_to_update_password(): void
    {
        $user = Voter::query()->where('nim', '202612345')->firstOrFail();

        $response = $this
            ->actingAs($user, 'voter')
            ->from('/profile')
            ->put('/password', [
                'current_password' => 'wrong-password',
                'password' => 'new-password',
                'password_confirmation' => 'new-password',
            ]);

        $response
            ->assertSessionHasErrors('current_password')
            ->assertRedirect('/profile');
    }
}
