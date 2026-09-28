<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CandidateSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        DB::table('periodes')->updateOrInsert(
            ['id' => 1],
            [
                'nama' => 'Pemira HIMA 2026',
                'status' => 'OPEN',
                'start_date' => '2026-01-01',
                'end_date' => '2026-12-31',
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        DB::table('kategoris')->updateOrInsert(
            ['id' => 1],
            [
                'nama' => 'HIMA_PRODI',
                'level' => 'prodi',
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        DB::table('candidates')->updateOrInsert(
            [
                'periode_id' => 1,
                'kategori_id' => 1,
                'nomor_urut' => 1,
            ],
            [
                'fakultas_id' => null,
                'prodi_id' => null,
                'nama_paslon' => 'Paslon Satu',
                'foto' => 'default.png',
                'visi' => 'Mewujudkan ekosistem mahasiswa yang unggul dalam riset infrastruktur jaringan dan teknologi.',
                'misi' => '1. Mengadakan pelatihan rutin. 2. Membangun ruang riset mandiri.',
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        DB::table('candidates')->updateOrInsert(
            [
                'periode_id' => 1,
                'kategori_id' => 1,
                'nomor_urut' => 2,
            ],
            [
                'fakultas_id' => null,
                'prodi_id' => null,
                'nama_paslon' => 'Paslon Dua',
                'foto' => 'default.png',
                'visi' => 'Meningkatkan kreativitas mahasiswa dalam bidang keilmuan, desain digital, dan kolaborasi tim.',
                'misi' => '1. Menyelenggarakan pameran karya digital. 2. Membentuk kelompok belajar.',
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
    }
}
