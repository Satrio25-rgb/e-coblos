<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SecuritySeeder extends Seeder
{
    public function run(): void
    {
        $roles = collect([
            'super_admin' => 'Akses penuh terhadap konfigurasi dan operasi sistem.',
            'admin_kpu' => 'Mengelola operasional kandidat dan pemilihan.',
            'saksi' => 'Memantau proses, partisipasi, dan hasil pemilihan.',
            'bawaslu' => 'Mengawasi proses dan audit pemilihan.',
            'voter' => 'Menggunakan hak suara pada periode yang aktif.',
        ])->mapWithKeys(function (string $description, string $name): array {
            return [$name => Role::firstOrCreate(
                ['name' => $name],
                ['description' => $description]
            )];
        });

        $permissions = collect([
            'manage_period',
            'manage_candidate',
            'manage_voter',
            'manage_user',
            'reset_password',
            'view_monitoring',
            'export_result',
            'approve_request',
            'view_audit_log',
            'export_audit_report',
        ])->mapWithKeys(function (string $name): array {
            return [$name => Permission::firstOrCreate(
                ['name' => $name],
                ['description' => 'Permission: '.$name]
            )];
        });

        $mapping = [
            'super_admin' => $permissions->keys()->all(),
            'admin_kpu' => ['manage_candidate', 'view_monitoring', 'export_result'],
            'saksi' => ['view_monitoring', 'export_result'],
            'bawaslu' => ['view_monitoring', 'view_audit_log', 'export_audit_report'],
            'voter' => [],
        ];

        foreach ($mapping as $roleName => $permissionNames) {
            foreach ($permissionNames as $permissionName) {
                DB::table('role_permissions')->insertOrIgnore([
                    'role_id' => $roles[$roleName]->id,
                    'permission_id' => $permissions[$permissionName]->id,
                    'created_at' => now(),
                ]);
            }
        }

        foreach ($roles as $roleName => $role) {
            DB::table('users')
                ->where('role', $roleName)
                ->whereNull('role_id')
                ->update(['role_id' => $role->id]);
        }
    }
}
