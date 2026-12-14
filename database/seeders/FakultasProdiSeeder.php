<?php

namespace Database\Seeders;

use App\Models\Fakultas;
use App\Models\Prodi;
use Illuminate\Database\Seeder;

class FakultasProdiSeeder extends Seeder
{
    /**
     * Seed master data Fakultas dan Program Studi UNUSIDA.
     */
    public function run(): void
    {
        $masterData = [
            'Fakultas Ilmu Komputer' => [
                'Teknik Informatika',
                'Sistem Informasi',
                'DKV',
            ],
            'Fakultas Teknik' => [
                'Teknik Industri',
                'Teknik Kimia',
                'Teknik Lingkungan',
            ],
            'Fakultas Ekonomi' => [
                'Manajemen',
                'Akuntansi',
            ],
            'Fakultas Keguruan dan Ilmu Pendidikan' => [
                'PGSD',
                'PBI',
            ],
            'Fakultas Agama Islam' => [
                'PGMI',
                'PIAUD',
            ],
        ];

        foreach ($masterData as $namaFakultas => $prodiList) {
            $fakultas = Fakultas::query()->updateOrCreate(
                ['nama_fakultas' => $namaFakultas],
                []
            );

            foreach ($prodiList as $namaProdi) {
                Prodi::query()->updateOrCreate(
                    ['nama_prodi' => $namaProdi],
                    ['fakultas_id' => $fakultas->id]
                );
            }
        }
    }
}
