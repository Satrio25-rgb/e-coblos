<?php

namespace Database\Seeders;

use App\Models\Periode;
use App\Models\Prodi;
use App\Models\Voter;
use App\Models\VoterPeriod;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            SuperAdminSeeder::class,
            FakultasProdiSeeder::class,
            PemiraDemoSeeder::class,
        ]);

        $periode = Periode::query()->where('nama', 'Pemira UNUSIDA 2026')->firstOrFail();
        $informatika = Prodi::query()->where('nama_prodi', 'Informatika')->first()
            ?? Prodi::query()->where('nama_prodi', 'Teknik Informatika')->firstOrFail();

        $seedVoter = Voter::updateOrCreate(
            ['nim' => '202612345'],
            [
                'password' => Hash::make('password123'),
                'nama' => 'Muhammad Satrio',
                'prodi_id' => $informatika->id,
                'is_active' => true,
            ]
        );
        VoterPeriod::updateOrCreate(
            ['voter_id' => $seedVoter->id, 'periode_id' => $periode->id],
            ['status' => 'ACTIVE']
        );
    }
}
