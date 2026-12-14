<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(RolePermissionSeeder::class);

        $role = Role::query()->updateOrCreate(
            ['name' => 'super_admin'],
            ['description' => 'Akses penuh terhadap konfigurasi dan operasi sistem.'],
        );

        $user = User::updateOrCreate(
            ['email' => 'sa@unusida.ac.id'],
            [
                'name' => 'Super Admin',
                'password' => Hash::make('password123'),
                'role' => 'super_admin',
                'role_id' => $role->getKey(),
                'email_verified_at' => now(),
            ],
        );

        $user->update([
            'name' => 'Super Admin',
            'password' => Hash::make('password123'),
            'role' => 'super_admin',
            'role_id' => $role->getKey(),
            'email_verified_at' => $user->email_verified_at ?? now(),
        ]);
    }
}
