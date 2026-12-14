<?php

namespace Database\Seeders;

use App\Models\Candidate;
use App\Models\Fakultas;
use App\Models\Kategori;
use App\Models\Periode;
use App\Models\Prodi;
use App\Models\Role;
use App\Models\User;
use App\Models\Voter;
use App\Models\VoterPeriod;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;

class PemiraDemoSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(RolePermissionSeeder::class);

        // 1. Master Fakultas & Prodi (5 Fakultas, 12 Prodi)
        $academicStructure = [
            'Fakultas Ilmu Komputer' => [
                'Informatika',
                'Sistem Informasi',
                'Desain Komunikasi Visual',
            ],
            'Fakultas Teknik' => [
                'Teknik Industri',
                'Teknik Lingkungan',
                'Teknik Kimia',
            ],
            'Fakultas Ekonomi' => [
                'Manajemen',
                'Akuntansi',
            ],
            'Fakultas Keguruan dan Ilmu Pendidikan' => [
                'Pendidikan Bahasa Inggris',
                'Pendidikan Guru Sekolah Dasar',
            ],
            'Fakultas Agama Islam' => [
                'Pendidikan Guru Madrasah Ibtidaiyah',
                'Pendidikan Islam Anak Usia Dini',
            ],
        ];

        $fakultasMap = [];
        $prodiMap = [];

        foreach ($academicStructure as $namaFakultas => $prodiList) {
            $fakultas = Fakultas::query()->updateOrCreate(
                ['nama_fakultas' => $namaFakultas],
                []
            );
            $fakultasMap[$namaFakultas] = $fakultas;

            foreach ($prodiList as $namaProdi) {
                $prodi = Prodi::query()->updateOrCreate(
                    ['nama_prodi' => $namaProdi],
                    ['fakultas_id' => $fakultas->id]
                );
                $prodiMap[$namaProdi] = $prodi;
            }
        }

        // Kategori Kontestasi
        $kategoriMap = [];
        foreach ([
            ['nama' => 'PRESMA', 'level' => 'univ'],
            ['nama' => 'DPM', 'level' => 'univ'],
            ['nama' => 'BEM_FAKULTAS', 'level' => 'fakultas'],
            ['nama' => 'HIMA_PRODI', 'level' => 'prodi'],
        ] as $item) {
            $kategoriMap[$item['nama']] = Kategori::query()->updateOrCreate(
                ['nama' => $item['nama']],
                ['level' => $item['level']]
            );
        }

        // 2. Periode Pemira Aktif
        $startDate = now()->subHour()->toDateString();
        $endDate = now()->addDays(2)->toDateString();

        $periode = Periode::query()->updateOrCreate(
            ['nama' => 'Pemira UNUSIDA 2026'],
            [
                'status' => 'OPEN',
                'start_date' => $startDate,
                'end_date' => $endDate,
            ]
        );

        // 4. 120 Mahasiswa DPT (voters + voter_periods)
        // Di-seed sebelum users agar akun panitia/bawaslu/saksi tertaut ke voter_id & user_id.
        $voterPasswordHash = Hash::make('pemira2026');
        $votersByEmail = [];

        foreach ($this->dptRows() as [$nim, $nama, $email, $namaProdi]) {
            $prodi = $prodiMap[$namaProdi];

            $voter = Voter::query()->updateOrCreate(
                ['nim' => $nim],
                [
                    'nama' => $nama,
                    'email' => $email,
                    'prodi_id' => $prodi->id,
                    'password' => $voterPasswordHash,
                    'is_active' => true,
                ]
            );

            VoterPeriod::query()->updateOrCreate(
                [
                    'voter_id' => $voter->id,
                    'periode_id' => $periode->id,
                ],
                [
                    'status' => 'ACTIVE',
                ]
            );

            $votersByEmail[$email] = $voter;
        }

        // 3. 16 Akun Penyelenggara & Pengawas (users + periode_panitia)
        $rolesByName = Role::query()
            ->whereIn('name', ['admin_kpu', 'bawaslu', 'saksi'])
            ->get()
            ->keyBy('name');

        $panitiaPasswordHash = Hash::make('password123');
        $panitiaUserIds = [];

        foreach ($this->panitiaRows() as [$roleName, $name, $email]) {
            $role = $rolesByName->get($roleName);
            $voter = $votersByEmail[$email] ?? null;

            if ($voter) {
                User::query()
                    ->where('voter_id', $voter->id)
                    ->where('email', '!=', $email)
                    ->update(['voter_id' => null]);
            }

            $user = User::query()->updateOrCreate(
                ['email' => $email],
                [
                    'voter_id' => $voter?->id,
                    'name' => $name,
                    'password' => $panitiaPasswordHash,
                    'role' => $roleName,
                    'role_id' => $role?->id,
                    'email_verified_at' => now(),
                ]
            );

            if ($voter && (int) $voter->user_id !== (int) $user->id) {
                $voter->user()->associate($user);
                $voter->save();
            }

            $panitiaUserIds[] = $user->id;
        }

        $periode->panitia()->syncWithoutDetaching($panitiaUserIds);

        // 5. Sinkronisasi Master Foto Paslon AI & 38 Pasangan Calon (candidates)
        $this->syncDemoCandidatePhotos();

        foreach ($this->candidateRows() as $row) {
            $kategori = $kategoriMap[$row['kategori']];
            $fakultasId = null;
            $prodiId = null;

            if ($row['kategori'] === 'BEM_FAKULTAS') {
                $fakultasId = $fakultasMap[$row['fakultas']]->id;
            } elseif ($row['kategori'] === 'HIMA_PRODI') {
                $prodi = $prodiMap[$row['prodi']];
                $fakultasId = $prodi->fakultas_id;
                $prodiId = $prodi->id;
            }

            Candidate::query()->updateOrCreate(
                [
                    'periode_id' => $periode->id,
                    'kategori_id' => $kategori->id,
                    'fakultas_id' => $fakultasId,
                    'prodi_id' => $prodiId,
                    'nomor_urut' => $row['nomor_urut'],
                ],
                [
                    'nama_paslon' => $row['nama_paslon'],
                    'foto' => $row['foto'] ?? null,
                    'visi' => $row['visi'],
                    'misi' => $row['misi'],
                ]
            );
        }
    }

    /**
     * Salin master foto paslon AI dari direktori ter-track Git (public/images/demo-candidates)
     * ke storage publik (storage/app/public/candidates) agar tetap tersedia saat fresh deploy.
     */
    private function syncDemoCandidatePhotos(): void
    {
        $sourceDir = public_path('images/demo-candidates');
        $targetDir = storage_path('app/public/candidates');

        if (! File::isDirectory($sourceDir)) {
            return;
        }

        File::ensureDirectoryExists($targetDir);

        foreach (File::files($sourceDir) as $file) {
            $destination = $targetDir.DIRECTORY_SEPARATOR.$file->getFilename();

            if (! File::exists($destination) || File::size($destination) !== $file->getSize()) {
                File::copy($file->getPathname(), $destination);
            }
        }
    }

    /**
     * @return array<int, array{0: string, 1: string, 2: string}>
     */
    private function panitiaRows(): array
    {
        return [
            // Role admin_kpu (5 orang)
            ['admin_kpu', 'Maya Sari', 'maya.2601010@mhs.unusida.ac.id'],
            ['admin_kpu', 'Wati Susilawati', 'wati.2604010@mhs.unusida.ac.id'],
            ['admin_kpu', 'Bagas Maulana', 'bagas.2607010@mhs.unusida.ac.id'],
            ['admin_kpu', 'Vita Marissa', 'vita.2609010@mhs.unusida.ac.id'],
            ['admin_kpu', 'Mustofa Bisri', 'gusmus.2611010@mhs.unusida.ac.id'],

            // Role bawaslu (5 orang)
            ['bawaslu', 'Rini Anggraini', 'rini.2602010@mhs.unusida.ac.id'],
            ['bawaslu', 'Rexy Mainaky', 'rexy.2605010@mhs.unusida.ac.id'],
            ['bawaslu', 'Rehan Naufal', 'rehan.2608010@mhs.unusida.ac.id'],
            ['bawaslu', 'Flandy Limpele', 'flandy.2610010@mhs.unusida.ac.id'],
            ['bawaslu', 'Rey Mbayang', 'rey.2612010@mhs.unusida.ac.id'],

            // Role saksi (6 orang)
            ['saksi', 'Riska Amelia', 'riska.2603010@mhs.unusida.ac.id'],
            ['saksi', 'Marcus Gideon', 'marcus.2606010@mhs.unusida.ac.id'],
            ['saksi', 'Hendra Wijaya', 'hendra.2601009@mhs.unusida.ac.id'],
            ['saksi', 'Yeremia Rambitan', 'yeremia.2607009@mhs.unusida.ac.id'],
            ['saksi', 'Debby Susanto', 'debby.2609009@mhs.unusida.ac.id'],
            ['saksi', 'Quraish Shihab', 'quraish.2611009@mhs.unusida.ac.id'],
        ];
    }

    /**
     * @return array<int, array{0: string, 1: string, 2: string, 3: string}>
     */
    private function dptRows(): array
    {
        return [
            ['2601001', 'Budi Santoso', 'budi.2601001@mhs.unusida.ac.id', 'Informatika'],
            ['2601002', 'Siti Aminah', 'siti.2601002@mhs.unusida.ac.id', 'Informatika'],
            ['2601003', 'Ahmad Fauzi', 'ahmad.2601003@mhs.unusida.ac.id', 'Informatika'],
            ['2601004', 'Dewi Lestari', 'dewi.2601004@mhs.unusida.ac.id', 'Informatika'],
            ['2601005', 'Agus Pratama', 'agus.2601005@mhs.unusida.ac.id', 'Informatika'],
            ['2601006', 'Rina Yuliana', 'rina.2601006@mhs.unusida.ac.id', 'Informatika'],
            ['2601007', 'Joko Susilo', 'joko.2601007@mhs.unusida.ac.id', 'Informatika'],
            ['2601008', 'Fitriani Anwar', 'fitriani.2601008@mhs.unusida.ac.id', 'Informatika'],
            ['2601009', 'Hendra Wijaya', 'hendra.2601009@mhs.unusida.ac.id', 'Informatika'],
            ['2601010', 'Maya Sari', 'maya.2601010@mhs.unusida.ac.id', 'Informatika'],
            ['2602001', 'Rizky Aditya', 'rizky.2602001@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2602002', 'Nurul Huda', 'nurul.2602002@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2602003', 'Dedi Irawan', 'dedi.2602003@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2602004', 'Sri Rahayu', 'sri.2602004@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2602005', 'Arif Rahman', 'arif.2602005@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2602006', 'Eka Putri', 'eka.2602006@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2602007', 'Bayu Saputra', 'bayu.2602007@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2602008', 'Indah Permata', 'indah.2602008@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2602009', 'Doni Kusuma', 'doni.2602009@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2602010', 'Rini Anggraini', 'rini.2602010@mhs.unusida.ac.id', 'Sistem Informasi'],
            ['2603001', 'Gilang Ramadhan', 'gilang.2603001@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2603002', 'Ayu Wulandari', 'ayu.2603002@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2603003', 'Reza Fahlevi', 'reza.2603003@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2603004', 'Dinda Puspita', 'dinda.2603004@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2603005', 'Rio Ferdinan', 'rio.2603005@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2603006', 'Intan Maharani', 'intan.2603006@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2603007', 'Fajar Siddiq', 'fajar.2603007@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2603008', 'Nita Talia', 'nita.2603008@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2603009', 'Kevin Julio', 'kevin.2603009@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2603010', 'Riska Amelia', 'riska.2603010@mhs.unusida.ac.id', 'Desain Komunikasi Visual'],
            ['2604001', 'Dimas Anggara', 'dimas.2604001@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2604002', 'Tari Lestari', 'tari.2604002@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2604003', 'Iqbal Maulana', 'iqbal.2604003@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2604004', 'Siska Pratiwi', 'siska.2604004@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2604005', 'Rahmat Hidayat', 'rahmat.2604005@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2604006', 'Mega Silvia', 'mega.2604006@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2604007', 'Surya Saputra', 'surya.2604007@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2604008', 'Vina Panduwinata', 'vina.2604008@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2604009', 'Aldi Taher', 'aldi.2604009@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2604010', 'Wati Susilawati', 'wati.2604010@mhs.unusida.ac.id', 'Teknik Industri'],
            ['2605001', 'Andika Pratama', 'andika.2605001@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2605002', 'Ratih Purwasih', 'ratih.2605002@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2605003', 'Feri Irawan', 'feri.2605003@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2605004', 'Diana Pungky', 'diana.2605004@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2605005', 'Eko Patrio', 'eko.2605005@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2605006', 'Susi Susanti', 'susi.2605006@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2605007', 'Taufik Hidayat', 'taufik.2605007@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2605008', 'Mia Audina', 'mia.2605008@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2605009', 'Ricky Subagja', 'ricky.2605009@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2605010', 'Rexy Mainaky', 'rexy.2605010@mhs.unusida.ac.id', 'Teknik Lingkungan'],
            ['2606001', 'Alan Budikusuma', 'alan.2606001@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2606002', 'Maria Kristin', 'maria.2606002@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2606003', 'Simon Santoso', 'simon.2606003@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2606004', 'Sony Dwi Kuncoro', 'sony.2606004@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2606005', 'Tontowi Ahmad', 'tontowi.2606005@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2606006', 'Liliyana Natsir', 'liliyana.2606006@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2606007', 'Hendra Setiawan', 'hendras.2606007@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2606008', 'Mohammad Ahsan', 'ahsan.2606008@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2606009', 'Kevin Sanjaya', 'kevins.2606009@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2606010', 'Marcus Gideon', 'marcus.2606010@mhs.unusida.ac.id', 'Teknik Kimia'],
            ['2607001', 'Jonatan Christie', 'jonatan.2607001@mhs.unusida.ac.id', 'Manajemen'],
            ['2607002', 'Anthony Ginting', 'anthony.2607002@mhs.unusida.ac.id', 'Manajemen'],
            ['2607003', 'Gregoria Mariska', 'gregoria.2607003@mhs.unusida.ac.id', 'Manajemen'],
            ['2607004', 'Apriyani Rahayu', 'apriyani.2607004@mhs.unusida.ac.id', 'Manajemen'],
            ['2607005', 'Greysia Polii', 'greysia.2607005@mhs.unusida.ac.id', 'Manajemen'],
            ['2607006', 'Fajar Alfian', 'fajara.2607006@mhs.unusida.ac.id', 'Manajemen'],
            ['2607007', 'Rian Ardianto', 'riana.2607007@mhs.unusida.ac.id', 'Manajemen'],
            ['2607008', 'Pramudya Kusuma', 'pramudya.2607008@mhs.unusida.ac.id', 'Manajemen'],
            ['2607009', 'Yeremia Rambitan', 'yeremia.2607009@mhs.unusida.ac.id', 'Manajemen'],
            ['2607010', 'Bagas Maulana', 'bagas.2607010@mhs.unusida.ac.id', 'Manajemen'],
            ['2608001', 'Muhammad Shohibul', 'shohibul.2608001@mhs.unusida.ac.id', 'Akuntansi'],
            ['2608002', 'Chico Aura', 'chico.2608002@mhs.unusida.ac.id', 'Akuntansi'],
            ['2608003', 'Shesar Hiren', 'shesar.2608003@mhs.unusida.ac.id', 'Akuntansi'],
            ['2608004', 'Putri Kusuma', 'putri.2608004@mhs.unusida.ac.id', 'Akuntansi'],
            ['2608005', 'Komang Ayu', 'komang.2608005@mhs.unusida.ac.id', 'Akuntansi'],
            ['2608006', 'Febriana Dwipuji', 'febriana.2608006@mhs.unusida.ac.id', 'Akuntansi'],
            ['2608007', 'Amalia Cahaya', 'amalia.2608007@mhs.unusida.ac.id', 'Akuntansi'],
            ['2608008', 'Rinov Rivaldy', 'rinov.2608008@mhs.unusida.ac.id', 'Akuntansi'],
            ['2608009', 'Pitha Haningtyas', 'pitha.2608009@mhs.unusida.ac.id', 'Akuntansi'],
            ['2608010', 'Rehan Naufal', 'rehan.2608010@mhs.unusida.ac.id', 'Akuntansi'],
            ['2609001', 'Lisa Ayu', 'lisa.2609001@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2609002', 'Dejan Ferdinansyah', 'dejan.2609002@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2609003', 'Gloria Emanuelle', 'gloria.2609003@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2609004', 'Praveen Jordan', 'praveen.2609004@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2609005', 'Melati Daeva', 'melati.2609005@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2609006', 'Hafiz Faizal', 'hafiz.2609006@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2609007', 'Rian Agung', 'riana.2609007@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2609008', 'Angga Pratama', 'angga.2609008@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2609009', 'Debby Susanto', 'debby.2609009@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2609010', 'Vita Marissa', 'vita.2609010@mhs.unusida.ac.id', 'Pendidikan Bahasa Inggris'],
            ['2610001', 'Nova Widianto', 'nova.2610001@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2610002', 'Lilyana Natsir', 'lilyana.2610002@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2610003', 'Taufik Akbar', 'taufika.2610003@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2610004', 'Candra Wijaya', 'candra.2610004@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2610005', 'Sigit Budiarto', 'sigit.2610005@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2610006', 'Markis Kido', 'markis.2610006@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2610007', 'Tri Kusharjanto', 'trik.2610007@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2610008', 'Minarti Timur', 'minarti.2610008@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2610009', 'Eng Hian', 'enghian.2610009@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2610010', 'Flandy Limpele', 'flandy.2610010@mhs.unusida.ac.id', 'Pendidikan Guru Sekolah Dasar'],
            ['2611001', 'Ahmad Dahlan', 'ahmad.2611001@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2611002', 'Hasyim Asyari', 'hasyim.2611002@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2611003', 'Wahid Hasyim', 'wahid.2611003@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2611004', 'Abdurrahman Wahid', 'gusdur.2611004@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2611005', 'Said Aqil', 'said.2611005@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2611006', "Ma'ruf Amin", 'maruf.2611006@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2611007', 'Maimun Zubair', 'maimun.2611007@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2611008', 'Bahauddin Nursalim', 'gusbaha.2611008@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2611009', 'Quraish Shihab', 'quraish.2611009@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2611010', 'Mustofa Bisri', 'gusmus.2611010@mhs.unusida.ac.id', 'Pendidikan Guru Madrasah Ibtidaiyah'],
            ['2612001', 'Nabila Syakieb', 'nabila.2612001@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
            ['2612002', 'Alyssa Soebandono', 'alyssa.2612002@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
            ['2612003', 'Citra Kirana', 'citra.2612003@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
            ['2612004', 'Irish Bella', 'irish.2612004@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
            ['2612005', 'Shireen Sungkar', 'shireen.2612005@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
            ['2612006', 'Zaskia Adya', 'zaskia.2612006@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
            ['2612007', 'Oki Setiana', 'oki.2612007@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
            ['2612008', 'Ria Ricis', 'ria.2612008@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
            ['2612009', 'Dinda Hauw', 'dinda.2612009@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
            ['2612010', 'Rey Mbayang', 'rey.2612010@mhs.unusida.ac.id', 'Pendidikan Islam Anak Usia Dini'],
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function candidateRows(): array
    {
        return [
            // PRESMA (Universitas - 2 Paslon)
            [
                'kategori' => 'PRESMA',
                'nomor_urut' => 1,
                'nama_paslon' => 'Budi Santoso & Gregoria Mariska',
                'foto' => 'candidates/presma_01.jpg',
                'visi' => 'Mewujudkan BEM UNUSIDA yang kolaboratif, progresif, dan berdaya saing berbasis inovasi digital serta nilai Ahlussunnah wal Jamaah.',
                'misi' => "1. Mengakselerasi transformasi layanan kemahasiswaan berbasis digital yang transparan.\n2. Memperluas kolaborasi lintas fakultas untuk riset, kewirausahaan, dan pengabdian masyarakat.\n3. Mengawal kesejahteraan mahasiswa melalui advokasi akademik dan beasiswa yang responsif.",
            ],
            [
                'kategori' => 'PRESMA',
                'nomor_urut' => 2,
                'nama_paslon' => 'Iqbal Maulana & Abdurrahman Wahid',
                'foto' => 'candidates/presma_02.jpg',
                'visi' => 'Membangun ekosistem kemahasiswaan UNUSIDA yang inklusif, berintegritas, dan berdampak nyata bagi kampus serta masyarakat Sidoarjo.',
                'misi' => "1. Memperkuat sinergi antara BEM Universitas, BEM Fakultas, HIMA, dan UKM.\n2. Menghadirkan inkubator prestasi akademik, seni, dan olahraga di tingkat regional hingga nasional.\n3. Menjadikan ruang aspirasi mahasiswa terbuka, partisipatif, dan akuntabel.",
            ],

            // DPM (Universitas - 2 Paslon)
            [
                'kategori' => 'DPM',
                'nomor_urut' => 1,
                'nama_paslon' => 'Lisa Ayu & Rizky Aditya',
                'foto' => 'candidates/dpm_01.jpg',
                'visi' => 'Mewujudkan Dewan Perwakilan Mahasiswa yang aspiratif, transparan, dan profesional dalam menjalankan fungsi legislasi serta pengawasan.',
                'misi' => "1. Membuka kanal aspirasi digital mahasiswa yang terukur tindak lanjutnya.\n2. Menyusun produk hukum kemahasiswaan yang adaptif terhadap dinamika organisasi.\n3. Mempublikasikan laporan pengawasan anggaran dan kinerja eksekutif secara berkala.",
            ],
            [
                'kategori' => 'DPM',
                'nomor_urut' => 2,
                'nama_paslon' => 'Muhammad Shohibul & Andika Pratama',
                'foto' => 'candidates/dpm_02.jpg',
                'visi' => 'Menjadikan DPM UNUSIDA sebagai parlemen kampus yang berintegritas, kritis, dan solutif bagi seluruh civitas mahasiswa.',
                'misi' => "1. Menyelenggarakan forum dengar pendapat rutin bersama perwakilan setiap fakultas.\n2. Mengawal tata kelola anggaran organisasi mahasiswa agar tepat sasaran dan akuntabel.\n3. Meningkatkan literasi konstitusi dan kepemimpinan legislatif bagi kader mahasiswa.",
            ],

            // BEM Fakultas (10 Paslon - 2 per Fakultas)
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Ilmu Komputer',
                'nomor_urut' => 1,
                'nama_paslon' => 'Siti Aminah & Gilang Ramadhan',
                'foto' => 'candidates/bem_filkom_01.jpg',
                'visi' => 'Menjadikan FILKOM UNUSIDA pusat kreativitas teknologi dan kolaborasi lintas disiplin yang berdampak.',
                'misi' => "1. Menggelar festival teknologi, hackathon, dan pameran karya visual mahasiswa FILKOM.\n2. Membangun jejaring mentoring industri teknologi dan kreatif bagi seluruh prodi.\n3. Memfasilitasi pengembangan portofolio digital mahasiswa sejak semester awal.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Ilmu Komputer',
                'nomor_urut' => 2,
                'nama_paslon' => 'Nurul Huda & Ayu Wulandari',
                'foto' => 'candidates/bem_filkom_02.jpg',
                'visi' => 'Mewujudkan BEM FILKOM yang adaptif, suportif, dan unggul dalam pengembangan talenta digital mahasiswa.',
                'misi' => "1. Menyelenggarakan kelas sertifikasi, UI/UX, dan keamanan siber secara terbuka.\n2. Menguatkan kolaborasi HIMA Informatika, Sistem Informasi, dan DKV dalam proyek bersama.\n3. Meningkatkan advokasi fasilitas laboratorium dan ruang belajar kreatif.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Teknik',
                'nomor_urut' => 1,
                'nama_paslon' => 'Dimas Anggara & Alan Budikusuma',
                'foto' => 'candidates/bem_ft_01.jpg',
                'visi' => 'Membangun Fakultas Teknik yang solid, inovatif, dan siap menjawab tantangan industri berkelanjutan.',
                'misi' => "1. Menginisiasi kunjungan industri dan forum rekayasa terapan lintas prodi teknik.\n2. Mendorong partisipasi mahasiswa FT pada kompetisi karya tulis ilmiah dan PKM.\n3. Mempererat solidaritas dan budaya keselamatan kerja di lingkungan Fakultas Teknik.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Teknik',
                'nomor_urut' => 2,
                'nama_paslon' => 'Ratih Purwasih & Maria Kristin',
                'foto' => 'candidates/bem_ft_02.jpg',
                'visi' => 'Mewujudkan BEM Fakultas Teknik yang responsif, kolaboratif, dan berorientasi pada rekayasa ramah lingkungan.',
                'misi' => "1. Mengembangkan program pengabdian teknologi tepat guna untuk masyarakat sekitar.\n2. Menyediakan pelatihan perangkat lunak keteknikan dan manajemen proyek.\n3. Mengawal aspirasi akademik serta akses praktikum mahasiswa Fakultas Teknik.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Ekonomi',
                'nomor_urut' => 1,
                'nama_paslon' => 'Jonatan Christie & Chico Aura',
                'foto' => 'candidates/bem_fe_01.jpg',
                'visi' => 'Menjadikan Fakultas Ekonomi wadah lahirnya wirausaha muda dan profesional ekonomi yang berdaya saing global.',
                'misi' => "1. Menyelenggarakan bazar kewirausahaan dan inkubasi bisnis mahasiswa FE.\n2. Mengadakan seminar literasi keuangan, pasar modal, dan bisnis digital.\n3. Memperkuat sinergi HIMA Manajemen dan Akuntansi dalam program pengabdian UMKM.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Ekonomi',
                'nomor_urut' => 2,
                'nama_paslon' => 'Anthony Ginting & Shesar Hiren',
                'foto' => 'candidates/bem_fe_02.jpg',
                'visi' => 'Mewujudkan BEM Fakultas Ekonomi yang progresif, akuntabel, dan aktif menjembatani mahasiswa dengan dunia kerja.',
                'misi' => "1. Menghadirkan klinik karier, pelatihan wawancara, dan magang mitra industri.\n2. Menggelar kompetisi business plan dan studi kasus ekonomi tingkat nasional.\n3. Meningkatkan transparansi program kerja dan serapan aspirasi mahasiswa FE.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Keguruan dan Ilmu Pendidikan',
                'nomor_urut' => 1,
                'nama_paslon' => 'Dejan Ferdinansyah & Nova Widianto',
                'foto' => 'candidates/bem_fkip_01.jpg',
                'visi' => 'Mencetak calon pendidik FKIP yang kreatif, humanis, dan adaptif terhadap transformasi pembelajaran modern.',
                'misi' => "1. Menyelenggarakan workshop media ajar interaktif dan microteaching kolaboratif.\n2. Menginisiasi gerakan relawan mengajar di sekolah mitra wilayah Sidoarjo.\n3. Mengembangkan wadah pengembangan literasi dan publikasi ilmiah mahasiswa FKIP.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Keguruan dan Ilmu Pendidikan',
                'nomor_urut' => 2,
                'nama_paslon' => 'Gloria Emanuelle & Lilyana Natsir',
                'foto' => 'candidates/bem_fkip_02.jpg',
                'visi' => 'Mewujudkan BEM FKIP yang inspiratif, inklusif, dan berfokus pada penguatan kompetensi pedagogik mahasiswa.',
                'misi' => "1. Mengadakan forum diskusi inovasi kurikulum dan pendidikan karakter.\n2. Memfasilitasi kompetisi debat pendidikan, seni, dan karya inovasi pembelajaran.\n3. Memperkuat pendampingan akademik bagi mahasiswa baru hingga tahap PPL.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Agama Islam',
                'nomor_urut' => 1,
                'nama_paslon' => 'Ahmad Dahlan & Nabila Syakieb',
                'foto' => 'candidates/bem_fai_01.jpg',
                'visi' => 'Mewujudkan Fakultas Agama Islam yang moderat, berakhlak mulia, dan unggul dalam inovasi pendidikan Islam.',
                'misi' => "1. Menguatkan kajian keislaman rahmatan lil alamin dan literasi digital dakwah.\n2. Menggelar pelatihan pengembangan bahan ajar kreatif untuk madrasah dan PAUD.\n3. Membangun program pengabdian masyarakat berbasis pemberdayaan pendidikan pesantren.",
            ],
            [
                'kategori' => 'BEM_FAKULTAS',
                'fakultas' => 'Fakultas Agama Islam',
                'nomor_urut' => 2,
                'nama_paslon' => 'Hasyim Asyari & Alyssa Soebandono',
                'foto' => 'candidates/bem_fai_02.jpg',
                'visi' => 'Menjadikan BEM FAI garda terdepan kolaborasi mahasiswa Islam yang berkemajuan, peduli sosial, dan berprestasi.',
                'misi' => "1. Menghadirkan mentoring akademik dan karya ilmiah bagi mahasiswa PGMI serta PIAUD.\n2. Menyelenggarakan festival seni Islami dan lomba edukatif tingkat kabupaten.\n3. Memperkuat solidaritas dan advokasi kebutuhan belajar mahasiswa FAI.",
            ],

            // HIMA Prodi (24 Paslon - 2 per Prodi)
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Informatika',
                'nomor_urut' => 1,
                'nama_paslon' => 'Agus Pratama & Rina Yuliana',
                'foto' => 'candidates/hima_01_mf.jpg',
                'visi' => 'Mewujudkan HIMA Informatika yang produktif dalam rekayasa perangkat lunak, riset AI, dan komunitas ngoding terbuka.',
                'misi' => "1. Mengadakan study club pemrograman web, mobile, dan kecerdasan buatan setiap pekan.\n2. Membangun proyek open-source kampus sebagai portofolio bersama mahasiswa.\n3. Mempersiapkan tim delegasi Informatika untuk lomba GEMASTIK dan competitive programming.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Informatika',
                'nomor_urut' => 2,
                'nama_paslon' => 'Joko Susilo & Fitriani Anwar',
                'foto' => 'candidates/hima_02_mf.jpg',
                'visi' => 'Membangun ekosistem HIMA Informatika yang inklusif, kolaboratif, dan siap bersaing di industri teknologi.',
                'misi' => "1. Menyelenggarakan tech talk bersama praktisi dan alumni Informatika.\n2. Membuka klinik bimbingan mata kuliah inti bagi mahasiswa semester awal.\n3. Menginisiasi inkubasi produk digital mahasiswa bersama mitra lokal.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Sistem Informasi',
                'nomor_urut' => 1,
                'nama_paslon' => 'Arif Rahman & Eka Putri',
                'foto' => 'candidates/hima_01_mf.jpg',
                'visi' => 'Menjadikan HIMA Sistem Informasi pusat pengembangan analis sistem dan talenta tata kelola digital yang unggul.',
                'misi' => "1. Menggelar pelatihan analisis data, ERP, dan manajemen proyek TI.\n2. Mendorong kolaborasi riset transformasi digital bagi UMKM Sidoarjo.\n3. Menguatkan komunikasi akademik antara mahasiswa dan dosen prodi Sistem Informasi.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Sistem Informasi',
                'nomor_urut' => 2,
                'nama_paslon' => 'Bayu Saputra & Indah Permata',
                'foto' => 'candidates/hima_02_mf.jpg',
                'visi' => 'Mewujudkan HIMA Sistem Informasi yang inovatif, sinergis, dan responsif terhadap kebutuhan karier mahasiswa.',
                'misi' => "1. Menyelenggarakan kompetisi studi kasus bisnis digital dan UI/UX.\n2. Menyediakan bank materi belajar serta mentoring penyusunan tugas akhir.\n3. Memperluas jejaring magang di bidang product management dan data analytics.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Desain Komunikasi Visual',
                'nomor_urut' => 1,
                'nama_paslon' => 'Rio Ferdinan & Intan Maharani',
                'foto' => 'candidates/hima_01_mf.jpg',
                'visi' => 'Menjadikan HIMA DKV ruang ekspresi kreatif yang melahirkan karya visual berkarakter dan bernilai industri.',
                'misi' => "1. Menggelar pameran karya tahunan ilustrasi, fotografi, dan animasi mahasiswa DKV.\n2. Menyelenggarakan lokakarya branding bersama studio kreatif profesional.\n3. Membangun kolektif kreatif mahasiswa untuk mendukung kebutuhan visual UMKM.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Desain Komunikasi Visual',
                'nomor_urut' => 2,
                'nama_paslon' => 'Fajar Siddiq & Nita Talia',
                'foto' => 'candidates/hima_02_mf.jpg',
                'visi' => 'Mewujudkan HIMA DKV yang solid, apresiatif, dan aktif mendorong daya saing kreator muda UNUSIDA.',
                'misi' => "1. Membentuk forum bedah portofolio dan kritik desain yang konstruktif.\n2. Memfasilitasi keikutsertaan mahasiswa DKV pada festival desain nasional.\n3. Memperjuangkan peningkatan sarana studio dan akses perangkat kreatif.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Teknik Industri',
                'nomor_urut' => 1,
                'nama_paslon' => 'Rahmat Hidayat & Mega Silvia',
                'foto' => 'candidates/hima_01_mf.jpg',
                'visi' => 'Mewujudkan HIMA Teknik Industri yang adaptif terhadap otomasi, efisiensi sistem, dan kepemimpinan manufaktur.',
                'misi' => "1. Mengadakan pelatihan Lean Six Sigma, simulasi sistem, dan ergonomi kerja.\n2. Menyelenggarakan kunjungan pabrik untuk mengenal langsung rantai pasok modern.\n3. Mengembangkan kelompok riset optimasi proses bersama dosen pembimbing.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Teknik Industri',
                'nomor_urut' => 2,
                'nama_paslon' => 'Surya Saputra & Vina Panduwinata',
                'foto' => 'candidates/hima_02_mf.jpg',
                'visi' => 'Membangun HIMA Teknik Industri yang sinergis, profesional, dan berorientasi pada solusi industri nyata.',
                'misi' => "1. Menggelar kompetisi studi kasus supply chain dan produktivitas industri.\n2. Membuka mentoring mata kuliah statistika industri dan penelitian operasional.\n3. Memperkuat jaringan alumni Teknik Industri sebagai mentor karier mahasiswa.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Teknik Lingkungan',
                'nomor_urut' => 1,
                'nama_paslon' => 'Eko Patrio & Susi Susanti',
                'foto' => 'candidates/hima_01_mf.jpg',
                'visi' => 'Menjadikan HIMA Teknik Lingkungan pelopor kampus hijau dan inovasi pengelolaan lingkungan berkelanjutan.',
                'misi' => "1. Menginisiasi gerakan pengelolaan sampah terpilah dan konservasi air di kampus.\n2. Mengadakan pelatihan penyusunan AMDAL, GIS lingkungan, dan uji kualitas air.\n3. Berkolaborasi dengan komunitas lingkungan Sidoarjo dalam aksi tanam mangrove.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Teknik Lingkungan',
                'nomor_urut' => 2,
                'nama_paslon' => 'Taufik Hidayat & Mia Audina',
                'foto' => 'candidates/hima_02_mf.jpg',
                'visi' => 'Mewujudkan HIMA Teknik Lingkungan yang aktif dalam edukasi ekologi, riset sanitasi, dan pengabdian masyarakat.',
                'misi' => "1. Menyelenggarakan seminar nasional pengelolaan limbah industri ramah lingkungan.\n2. Mendorong mahasiswa mengikuti hibah riset lingkungan dan kompetisi inovasi hijau.\n3. Menyediakan forum asistensi praktikum laboratorium lingkungan.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Teknik Kimia',
                'nomor_urut' => 1,
                'nama_paslon' => 'Tontowi Ahmad & Liliyana Natsir',
                'foto' => 'candidates/hima_01_mf.jpg',
                'visi' => 'Mewujudkan HIMA Teknik Kimia yang unggul dalam rekayasa proses, keselamatan laboratorium, dan inovasi produk ramah lingkungan.',
                'misi' => "1. Mengadakan pelatihan simulasi proses kimia dan standar keselamatan kerja (K3).\n2. Memfasilitasi tim lomba perancangan pabrik dan inovasi energi terbarukan.\n3. Memperkuat pendampingan praktikum serta literasi jurnal ilmiah mahasiswa.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Teknik Kimia',
                'nomor_urut' => 2,
                'nama_paslon' => 'Hendra Setiawan & Mohammad Ahsan',
                'foto' => 'candidates/hima_02_mm.jpg',
                'visi' => 'Menjadikan HIMA Teknik Kimia wadah kolaboratif untuk pengembangan kompetensi rekayasa proses yang siap kerja.',
                'misi' => "1. Menginisiasi kuliah tamu bersama praktisi industri petrokimia dan pangan.\n2. Mengembangkan program pengabdian pengolahan limbah organik menjadi produk bernilai.\n3. Menjalin komunikasi terbuka terkait aspirasi fasilitas laboratorium prodi.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Manajemen',
                'nomor_urut' => 1,
                'nama_paslon' => 'Greysia Polii & Fajar Alfian',
                'foto' => 'candidates/hima_01_mf.jpg',
                'visi' => 'Mewujudkan HIMA Manajemen yang dinamis, berjiwa kepemimpinan, dan mencetak praktisi bisnis digital yang tangguh.',
                'misi' => "1. Menyelenggarakan kelas pemasaran digital, manajemen SDM, dan strategi bisnis.\n2. Mengadakan pendampingan usaha rintisan mahasiswa prodi Manajemen.\n3. Menggelar kompetisi marketing plan antar perguruan tinggi.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Manajemen',
                'nomor_urut' => 2,
                'nama_paslon' => 'Rian Ardianto & Pramudya Kusuma',
                'foto' => 'candidates/hima_02_mm.jpg',
                'visi' => 'Membangun HIMA Manajemen yang profesional, inklusif, dan berorientasi pada pengembangan soft skill manajerial.',
                'misi' => "1. Mengadakan simulasi kepemimpinan, negosiasi, dan manajemen event kampus.\n2. Menghubungkan mahasiswa dengan peluang magang di perusahaan mitra Sidoarjo.\n3. Memperkuat solidaritas lintas angkatan melalui forum diskusi bisnis rutin.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Akuntansi',
                'nomor_urut' => 1,
                'nama_paslon' => 'Komang Ayu & Febriana Dwipuji',
                'foto' => 'candidates/hima_01_ff.jpg',
                'visi' => 'Menjadikan HIMA Akuntansi wadah pengembangan akuntan muda yang berintegritas, teliti, dan melek teknologi finansial.',
                'misi' => "1. Mengadakan pelatihan software akuntansi, perpajakan, dan audit berbasis data.\n2. Membuka program relawan pajak dan pendampingan pembukuan UMKM lokal.\n3. Menyiapkan delegasi olimpiade akuntansi tingkat regional dan nasional.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Akuntansi',
                'nomor_urut' => 2,
                'nama_paslon' => 'Amalia Cahaya & Rinov Rivaldy',
                'foto' => 'candidates/hima_02_mf.jpg',
                'visi' => 'Mewujudkan HIMA Akuntansi yang akuntabel, suportif, dan adaptif terhadap perkembangan standar pelaporan keuangan.',
                'misi' => "1. Menyelenggarakan bedah kasus audit dan etika profesi bersama praktisi KAP.\n2. Menyediakan kelas belajar bersama untuk mata kuliah akuntansi keuangan dan biaya.\n3. Memperluas informasi sertifikasi profesi dan karier di bidang keuangan.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Pendidikan Bahasa Inggris',
                'nomor_urut' => 1,
                'nama_paslon' => 'Melati Daeva & Hafiz Faizal',
                'foto' => 'candidates/hima_01_mf.jpg',
                'visi' => 'Mewujudkan HIMA PBI yang komunikatif, berwawasan global, dan inovatif dalam pengajaran bahasa Inggris.',
                'misi' => "1. Mengaktifkan English Speaking Club, debate society, dan persiapan TOEFL/IELTS.\n2. Mengadakan kompetisi speech, storytelling, dan essay tingkat pelajar dan mahasiswa.\n3. Mendorong kolaborasi pengembangan media pembelajaran bahasa Inggris interaktif.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Pendidikan Bahasa Inggris',
                'nomor_urut' => 2,
                'nama_paslon' => 'Rian Agung & Angga Pratama',
                'foto' => 'candidates/hima_02_mm.jpg',
                'visi' => 'Menjadikan HIMA PBI ruang belajar bahasa yang suportif, kreatif, dan siap mencetak pendidik profesional.',
                'misi' => "1. Menyelenggarakan seminar metodologi pengajaran bahasa Inggris abad ke-21.\n2. Menginisiasi program pengabdian kelas bahasa Inggris gratis untuk anak sekolah.\n3. Mempererat kebersamaan mahasiswa PBI lintas angkatan melalui kegiatan budaya.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Pendidikan Guru Sekolah Dasar',
                'nomor_urut' => 1,
                'nama_paslon' => 'Sigit Budiarto & Markis Kido',
                'foto' => 'candidates/hima_01_mm.jpg',
                'visi' => 'Mewujudkan HIMA PGSD yang kreatif, peduli literasi dasar, dan melahirkan guru SD yang inspiratif.',
                'misi' => "1. Menggelar lomba pembuatan alat peraga edukatif dan media ajar SD.\n2. Menjalankan program taman baca dan pendampingan literasi-numerasi di desa binaan.\n3. Memfasilitasi pelatihan kepramukaan, seni tari, dan keterampilan mengajar tematik.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Pendidikan Guru Sekolah Dasar',
                'nomor_urut' => 2,
                'nama_paslon' => 'Tri Kusharjanto & Minarti Timur',
                'foto' => 'candidates/hima_02_mf.jpg',
                'visi' => 'Membangun HIMA PGSD yang humanis, kolaboratif, dan responsif terhadap tantangan pendidikan dasar.',
                'misi' => "1. Mengadakan workshop pembelajaran inklusif dan pengelolaan kelas kreatif.\n2. Membuka forum berbagi pengalaman magang sekolah serta persiapan PPG.\n3. Menguatkan kepedulian sosial mahasiswa PGSD melalui bakti pendidikan.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Pendidikan Guru Madrasah Ibtidaiyah',
                'nomor_urut' => 1,
                'nama_paslon' => "Said Aqil & Ma'ruf Amin",
                'foto' => 'candidates/hima_01_mm.jpg',
                'visi' => 'Mewujudkan HIMA PGMI yang berkarakter Islami, unggul dalam pedagogik madrasah, dan adaptif terhadap teknologi ajar.',
                'misi' => "1. Menyelenggarakan pelatihan penyusunan modul ajar madrasah berbasis digital.\n2. Menginisiasi kolaborasi kegiatan edukatif bersama MI mitra di Sidoarjo.\n3. Mengembangkan kelompok kajian literasi keislaman dan karya tulis ilmiah mahasiswa.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Pendidikan Guru Madrasah Ibtidaiyah',
                'nomor_urut' => 2,
                'nama_paslon' => 'Maimun Zubair & Bahauddin Nursalim',
                'foto' => 'candidates/hima_02_mm.jpg',
                'visi' => 'Menjadikan HIMA PGMI rumah kader pendidik madrasah yang berakhlakul karimah, kreatif, dan berdaya saing.',
                'misi' => "1. Menggelar festival kreatif guru madrasah muda dan lomba microteaching.\n2. Membentuk wadah bimbingan akademik serta pengembangan bakat seni Islami.\n3. Memperkuat pengabdian masyarakat berbasis pendidikan karakter anak.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Pendidikan Islam Anak Usia Dini',
                'nomor_urut' => 1,
                'nama_paslon' => 'Shireen Sungkar & Zaskia Adya',
                'foto' => 'candidates/hima_01_ff.jpg',
                'visi' => 'Mewujudkan HIMA PIAUD yang ramah anak, kreatif, dan unggul dalam inovasi stimulasi tumbuh kembang Islami.',
                'misi' => "1. Mengadakan workshop pembuatan permainan edukatif (APE) berbahan ramah lingkungan.\n2. Menyelenggarakan seminar parenting Islami dan deteksi dini tumbuh kembang anak.\n3. Menggelar aksi mendongeng dan bermain edukatif di lembaga PAUD sekitar kampus.",
            ],
            [
                'kategori' => 'HIMA_PRODI',
                'prodi' => 'Pendidikan Islam Anak Usia Dini',
                'nomor_urut' => 2,
                'nama_paslon' => 'Oki Setiana & Ria Ricis',
                'foto' => 'candidates/hima_02_ff.jpg',
                'visi' => 'Menjadikan HIMA PIAUD wadah pengembangan calon pendidik PAUD yang hangat, inovatif, dan inspiratif.',
                'misi' => "1. Membentuk klub storytelling, seni gerak lagu, dan konten edukasi anak usia dini.\n2. Menyelenggarakan pelatihan pengelolaan lembaga PAUD berbasis nilai Islam moderat.\n3. Memperkuat solidaritas mahasiswa PIAUD melalui mentoring akademik dan kegiatan sosial.",
            ],
        ];
    }
}
