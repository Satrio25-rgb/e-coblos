<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        $roles = collect([
            'super_admin' => 'Akses penuh terhadap konfigurasi dan operasi sistem.',
            'admin_kpu' => 'Mengelola operasional kandidat dan pemilihan.',
            'saksi' => 'Memantau proses, partisipasi, dan hasil pemilihan.',
            'bawaslu' => 'Mengawasi proses dan audit pemilihan.',
            'voter' => 'Menggunakan hak suara pada periode yang aktif.',
        ])->mapWithKeys(fn (string $description, string $name) => [
            $name => Role::updateOrCreate(
                ['name' => $name],
                ['description' => $description],
            ),
        ]);

        $permissions = collect([
            'manage_user',
            'manage_candidate',
            'manage_period',
            'manage_voter',
            'reset_password',
            'view_monitoring',
            'view_audit_log',
            'export_result',
            'approve_request',
            'export_audit_report',
        ])->mapWithKeys(fn (string $name) => [
            $name => Permission::updateOrCreate(
                ['name' => $name],
                ['description' => 'Permission: '.$name],
            ),
        ]);

        $mapping = [
            'super_admin' => $permissions->keys()->all(),
            'admin_kpu' => [
                'manage_candidate',
                'view_monitoring',
                'export_result',
            ],
            'saksi' => ['view_monitoring', 'export_result'],
            'bawaslu' => ['view_monitoring', 'view_audit_log', 'approve_request', 'export_audit_report'],
            'voter' => [],
        ];

        foreach ($mapping as $roleName => $permissionNames) {
            $roles[$roleName]->permissions()->sync(
                collect($permissionNames)
                    ->map(fn (string $permissionName) => $permissions[$permissionName]->getKey())
                    ->all(),
            );
        }

        // Keep users.role_id synchronized with users.role.
        foreach ($roles as $roleName => $role) {
            \App\Models\User::query()
                ->where('role', $roleName)
                ->update(['role_id' => $role->getKey()]);
        }
    }
}
