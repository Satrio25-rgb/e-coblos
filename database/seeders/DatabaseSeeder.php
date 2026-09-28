<?php

namespace Database\Seeders;

use App\Models\Candidate;
use App\Models\Fakultas;
use App\Models\Kategori;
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
        $this->call(SecuritySeeder::class);

        $periode = Periode::firstOrCreate(
            ['nama' => 'Pemira UNUSIDA 2026'],
            [
                'status' => 'OPEN',
                'start_date' => '2026-09-01',
                'end_date' => '2026-09-30',
            ]
        );
        $periode->update([
            'status' => 'OPEN',
            'start_date' => '2026-09-01',
            'end_date' => '2026-09-30',
        ]);

        $categories = collect([
            ['nama' => 'PRESMA', 'level' => 'univ'],
            ['nama' => 'DPM', 'level' => 'univ'],
            ['nama' => 'BEM_FAKULTAS', 'level' => 'fakultas'],
            ['nama' => 'HIMA_PRODI', 'level' => 'prodi'],
        ])->mapWithKeys(function (array $data) {
            return [$data['nama'] => Kategori::updateOrCreate(
                ['nama' => $data['nama']],
                ['level' => $data['level']]
            )];
        });

        $teknik = Fakultas::firstOrCreate(['nama_fakultas' => 'Fakultas Teknik']);
        $ekonomi = Fakultas::firstOrCreate(['nama_fakultas' => 'Fakultas Ekonomi']);

        $informatika = Prodi::firstOrCreate([
            'fakultas_id' => $teknik->id,
            'nama_prodi' => 'Teknik Informatika',
        ]);
        $sistemInformasi = Prodi::firstOrCreate([
            'fakultas_id' => $teknik->id,
            'nama_prodi' => 'Sistem Informasi',
        ]);
        $manajemen = Prodi::firstOrCreate([
            'fakultas_id' => $ekonomi->id,
            'nama_prodi' => 'Manajemen',
        ]);

        $candidates = [
            [
                'kategori' => 'PRESMA',
                'nomor_urut' => 1,
                'nama_paslon' => 'Bima Pratama & Salsabila Putri',
                'visi' => 'Mewujudkan UNUSIDA yang kolaboratif, inklusif, dan berprestasi.',
                'misi' => "1. Menguatkan aspirasi mahasiswa.\n2. Mengembangkan program inovasi dan prestasi mahasiswa.",
            ],
            [
                'kategori' => 'PRESMA',
                'nomor_urut' => 2,
                'nama_paslon' => 'Raka Wijaya & Nabila Azzahra',
                'visi' => 'Membangun ekosistem kemahasiswaan yang aktif, transparan, dan berdampak.',
                'misi' => "1. Mendorong transparansi organisasi mahasiswa.\n2. Memperluas kolaborasi lintas fakultas.",
            ],
            [
                'kategori' => 'DPM',
                'nomor_urut' => 1,
                'nama_paslon' => 'Arman Hakim & Citra Lestari',
                'visi' => 'Mewujudkan lembaga perwakilan mahasiswa yang aspiratif dan bertanggung jawab.',
                'misi' => "1. Menyerap aspirasi secara berkala.\n2. Mengawal kebijakan kemahasiswaan secara terbuka.",
            ],
            [
                'kategori' => 'DPM',
                'nomor_urut' => 2,
                'nama_paslon' => 'Daffa Ramadhan & Intan Permata',
                'visi' => 'Membangun perwakilan mahasiswa yang responsif dan berintegritas.',
                'misi' => "1. Membuka kanal aspirasi digital.\n2. Mempublikasikan hasil pengawasan organisasi.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas_id' => $teknik->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Fajar Nugraha & Alya Maharani',
                'visi' => 'Menjadikan Fakultas Teknik pusat inovasi dan kolaborasi mahasiswa.',
                'misi' => "1. Mengadakan forum teknologi.\n2. Menghubungkan mahasiswa dengan mitra industri.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas_id' => $ekonomi->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Galang Saputra & Vania Kirana',
                'visi' => 'Membangun Fakultas Ekonomi yang progresif dan berjiwa kewirausahaan.',
                'misi' => "1. Membina usaha rintisan mahasiswa.\n2. Mengadakan pelatihan karier dan kewirausahaan.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi_id' => $informatika->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Rizky Maulana & Dinda Safitri',
                'visi' => 'Membangun HIMA Informatika yang produktif, terbuka, dan adaptif.',
                'misi' => "1. Membuat kelompok belajar teknologi.\n2. Mengadakan proyek kolaboratif mahasiswa.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi_id' => $sistemInformasi->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Kevin Aditya & Mutiara Sari',
                'visi' => 'Mewujudkan HIMA Sistem Informasi yang unggul dalam kompetensi dan kontribusi.',
                'misi' => "1. Menyelenggarakan mentoring akademik.\n2. Mendorong kontribusi digital untuk kampus.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi_id' => $manajemen->id,
                'nomor_urut' => 1,
                'nama_paslon' => 'Yoga Prakoso & Anisa Rahma',
                'visi' => 'Membangun HIMA Manajemen yang profesional, kreatif, dan berdaya saing.',
                'misi' => "1. Mengembangkan pelatihan manajemen.\n2. Membuka ruang kolaborasi bisnis mahasiswa.",
            ],
        ];

        foreach ($candidates as $candidate) {
            Candidate::updateOrCreate(
                [
                    'periode_id' => $periode->id,
                    'kategori_id' => $categories[$candidate['kategori']]->id,
                    'nomor_urut' => $candidate['nomor_urut'],
                    'fakultas_id' => $candidate['fakultas_id'] ?? null,
                    'prodi_id' => $candidate['prodi_id'] ?? null,
                ],
                [
                    'nama_paslon' => $candidate['nama_paslon'],
                    'foto' => null,
                    'visi' => $candidate['visi'],
                    'misi' => $candidate['misi'],
                ]
            );
        }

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
