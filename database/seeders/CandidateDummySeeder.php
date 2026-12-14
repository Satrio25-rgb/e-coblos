<?php

namespace Database\Seeders;

use App\Models\Candidate;
use App\Models\Fakultas;
use App\Models\Kategori;
use App\Models\Periode;
use App\Models\Prodi;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CandidateDummySeeder extends Seeder
{
    public function run(): void
    {
        $this->ensureStorageLink();

        // 1. Pastikan seluruh Kategori Pemira ada
        $categories = collect([
            ['nama' => 'PRESMA', 'level' => 'univ'],
            ['nama' => 'DPM', 'level' => 'univ'],
            ['nama' => 'BEM_FAKULTAS', 'level' => 'fakultas'],
            ['nama' => 'HIMA_PRODI', 'level' => 'prodi'],
        ])->mapWithKeys(function (array $item) {
            return [
                $item['nama'] => Kategori::query()->updateOrCreate(
                    ['nama' => $item['nama']],
                    ['level' => $item['level']]
                ),
            ];
        });

        // 2. Pastikan seluruh Fakultas dan Program Studi UNUSIDA tersedia
        $masterAcademic = [
            'Fakultas Keguruan dan Ilmu Pendidikan' => [
                'PGSD',
                'Pendidikan Bahasa Inggris',
            ],
            'Fakultas Teknik' => [
                'Teknik Industri',
                'Teknik Lingkungan',
                'Teknik Kimia',
            ],
            'Fakultas Ilmu Komputer' => [
                'Teknik Informatika',
                'Sistem Informasi',
                'Desain Komunikasi Visual',
            ],
            'Fakultas Ekonomi' => [
                'Manajemen',
                'Akuntansi',
            ],
            'Fakultas Agama Islam' => [
                'PGMI',
                'PIAUD',
            ],
        ];

        foreach ($masterAcademic as $namaFakultas => $prodiNames) {
            $fakultas = Fakultas::resolveByName($namaFakultas)
                ?? Fakultas::query()->firstOrCreate(['nama_fakultas' => $namaFakultas]);

            foreach ($prodiNames as $namaProdi) {
                $existingProdi = Prodi::resolveByName($namaProdi, $fakultas->nama_fakultas);

                if ($existingProdi) {
                    $existingProdi->update(['fakultas_id' => $fakultas->id]);
                } else {
                    Prodi::query()->create([
                        'fakultas_id' => $fakultas->id,
                        'nama_prodi' => $namaProdi,
                    ]);
                }
            }
        }

        // 3. Ambil periode Pemira DRAFT/aktif saat ini (atau buat periode DRAFT baru jika belum ada)
        $periode = Periode::query()
            ->where('status', 'DRAFT')
            ->latest('id')
            ->first()
            ?? Periode::query()
                ->where('status', 'OPEN')
                ->latest('id')
                ->first()
            ?? Periode::query()->create([
                'nama' => 'Pemira UNUSIDA 2026',
                'status' => 'DRAFT',
                'start_date' => now()->toDateString(),
                'end_date' => now()->addMonth()->toDateString(),
            ]);

        // 4. Seed Kandidat Tingkat Universitas (PRESMA & DPM)
        $univTemplates = $this->universityTemplates();
        foreach (['PRESMA', 'DPM'] as $kodeKategori) {
            $kategori = $categories[$kodeKategori];
            foreach ([1, 2] as $nomorUrut) {
                $tpl = $univTemplates[$kodeKategori][$nomorUrut];
                $scopeLabel = $kodeKategori === 'PRESMA' ? 'PRESMA UNUSIDA' : 'DPM UNUSIDA';
                $fotoPath = $this->generateCandidateImage(
                    slug: "p{$periode->id}-". strtolower($kodeKategori) . "-{$nomorUrut}",
                    nomorUrut: $nomorUrut,
                    categoryLabel: $scopeLabel,
                    namaPaslon: $tpl['nama_paslon'],
                    themeKey: $kodeKategori === 'PRESMA' ? 'unusida_green' : 'unusida_gold'
                );

                Candidate::query()->updateOrCreate(
                    [
                        'periode_id' => $periode->id,
                        'kategori_id' => $kategori->id,
                        'fakultas_id' => null,
                        'prodi_id' => null,
                        'nomor_urut' => $nomorUrut,
                    ],
                    [
                        'nama_paslon' => $tpl['nama_paslon'],
                        'visi' => $tpl['visi'],
                        'misi' => $tpl['misi'],
                        'foto' => $fotoPath,
                    ]
                );
            }
        }

        // 5. Seed Kandidat Tingkat Fakultas (BEM_FAKULTAS) untuk seluruh Fakultas di database
        $bemKategori = $categories['BEM_FAKULTAS'];
        $fakultasList = Fakultas::query()->orderBy('id')->get();

        foreach ($fakultasList as $fakultas) {
            foreach ([1, 2] as $nomorUrut) {
                $tpl = $this->facultyTemplate($fakultas->nama_fakultas, $nomorUrut);
                $fotoPath = $this->generateCandidateImage(
                    slug: "p{$periode->id}-bem-" . Str::slug($fakultas->nama_fakultas) . "-{$nomorUrut}",
                    nomorUrut: $nomorUrut,
                    categoryLabel: 'BEM ' . strtoupper($this->shortFacultyName($fakultas->nama_fakultas)),
                    namaPaslon: $tpl['nama_paslon'],
                    themeKey: $this->facultyTheme($fakultas->nama_fakultas, $nomorUrut)
                );

                Candidate::query()->updateOrCreate(
                    [
                        'periode_id' => $periode->id,
                        'kategori_id' => $bemKategori->id,
                        'fakultas_id' => $fakultas->id,
                        'prodi_id' => null,
                        'nomor_urut' => $nomorUrut,
                    ],
                    [
                        'nama_paslon' => $tpl['nama_paslon'],
                        'visi' => $tpl['visi'],
                        'misi' => $tpl['misi'],
                        'foto' => $fotoPath,
                    ]
                );
            }
        }

        // 6. Seed Kandidat Tingkat Program Studi (HIMA_PRODI) untuk seluruh Prodi di database
        $himaKategori = $categories['HIMA_PRODI'];
        $prodiList = Prodi::query()->with('fakultas')->orderBy('fakultas_id')->orderBy('id')->get();

        foreach ($prodiList as $prodi) {
            foreach ([1, 2] as $nomorUrut) {
                $tpl = $this->prodiTemplate($prodi->nama_prodi, $prodi->fakultas?->nama_fakultas ?? '', $nomorUrut);
                $fotoPath = $this->generateCandidateImage(
                    slug: "p{$periode->id}-hima-" . Str::slug($prodi->nama_prodi) . "-{$nomorUrut}",
                    nomorUrut: $nomorUrut,
                    categoryLabel: 'HIMA ' . strtoupper($prodi->nama_prodi),
                    namaPaslon: $tpl['nama_paslon'],
                    themeKey: $this->facultyTheme($prodi->fakultas?->nama_fakultas ?? '', $nomorUrut)
                );

                Candidate::query()->updateOrCreate(
                    [
                        'periode_id' => $periode->id,
                        'kategori_id' => $himaKategori->id,
                        'fakultas_id' => $prodi->fakultas_id,
                        'prodi_id' => $prodi->id,
                        'nomor_urut' => $nomorUrut,
                    ],
                    [
                        'nama_paslon' => $tpl['nama_paslon'],
                        'visi' => $tpl['visi'],
                        'misi' => $tpl['misi'],
                        'foto' => $fotoPath,
                    ]
                );
            }
        }

        // 7. Pastikan kandidat lama di periode lain yang belum punya foto atau fakultas_id (HIMA) juga rapi
        $otherCandidates = Candidate::query()
            ->with(['kategori', 'fakultas', 'prodi.fakultas'])
            ->where('periode_id', '!=', $periode->id)
            ->get();

        foreach ($otherCandidates as $cand) {
            $updates = [];

            if ($cand->kategori?->nama === 'HIMA_PRODI' && ! $cand->fakultas_id && $cand->prodi) {
                $updates['fakultas_id'] = $cand->prodi->fakultas_id;
            }

            if (! $cand->foto || ! Storage::disk('public')->exists($cand->foto)) {
                $scopeName = match ($cand->kategori?->nama) {
                    'BEM_FAKULTAS' => 'BEM ' . strtoupper($this->shortFacultyName($cand->fakultas?->nama_fakultas ?? 'Fakultas')),
                    'HIMA_PRODI' => 'HIMA ' . strtoupper($cand->prodi?->nama_prodi ?? 'Prodi'),
                    default => ($cand->kategori?->nama ?? 'PEMIRA') . ' UNUSIDA',
                };

                $updates['foto'] = $this->generateCandidateImage(
                    slug: "p{$cand->periode_id}-cand-{$cand->id}-{$cand->nomor_urut}",
                    nomorUrut: (int) $cand->nomor_urut,
                    categoryLabel: $scopeName,
                    namaPaslon: $cand->nama_paslon,
                    themeKey: $this->facultyTheme(
                        $cand->fakultas?->nama_fakultas ?? $cand->prodi?->fakultas?->nama_fakultas ?? '',
                        (int) $cand->nomor_urut
                    )
                );
            }

            if ($updates !== []) {
                $cand->update($updates);
            }
        }
    }

    private function ensureStorageLink(): void
    {
        if (! file_exists(public_path('storage'))) {
            try {
                Artisan::call('storage:link');
            } catch (\Throwable) {
                // Ignore if symlink cannot be created in restricted environment
            }
        }
    }

    private function generateCandidateImage(
        string $slug,
        int $nomorUrut,
        string $categoryLabel,
        string $namaPaslon,
        string $themeKey
    ): string {
        $relativePath = "candidates/dummy-{$slug}.png";

        $palettes = [
            'unusida_green' => ['bg1' => [0, 107, 45], 'bg2' => [0, 74, 31], 'accent' => [245, 183, 0]],
            'unusida_gold' => ['bg1' => [146, 64, 14], 'bg2' => [120, 53, 15], 'accent' => [245, 183, 0]],
            'teknik_blue' => ['bg1' => [30, 58, 138], 'bg2' => [23, 37, 84], 'accent' => [56, 189, 248]],
            'fkip_purple' => ['bg1' => [91, 33, 182], 'bg2' => [67, 20, 136], 'accent' => [245, 183, 0]],
            'fikom_teal' => ['bg1' => [15, 118, 110], 'bg2' => [19, 78, 74], 'accent' => [45, 212, 191]],
            'ekonomi_amber' => ['bg1' => [180, 83, 9], 'bg2' => [124, 45, 18], 'accent' => [253, 224, 71]],
            'fai_emerald' => ['bg1' => [6, 95, 70], 'bg2' => [6, 78, 59], 'accent' => [245, 183, 0]],
        ];

        $palette = $palettes[$themeKey] ?? $palettes['unusida_green'];

        $width = 600;
        $height = 600;
        $img = imagecreatetruecolor($width, $height);
        imageantialias($img, true);

        // Vertical gradient background
        for ($y = 0; $y < $height; $y++) {
            $ratio = $y / $height;
            $r = (int) round($palette['bg1'][0] * (1 - $ratio) + $palette['bg2'][0] * $ratio);
            $g = (int) round($palette['bg1'][1] * (1 - $ratio) + $palette['bg2'][1] * $ratio);
            $b = (int) round($palette['bg1'][2] * (1 - $ratio) + $palette['bg2'][2] * $ratio);
            $lineColor = imagecolorallocate($img, $r, $g, $b);
            imageline($img, 0, $y, $width, $y, $lineColor);
        }

        $white = imagecolorallocate($img, 255, 255, 255);
        $softWhite = imagecolorallocate($img, 226, 232, 240);
        $darkSlate = imagecolorallocate($img, 15, 23, 42);
        $accent = imagecolorallocate($img, $palette['accent'][0], $palette['accent'][1], $palette['accent'][2]);
        $cardBg = imagecolorallocate($img, 255, 255, 255);
        $avatarBg = imagecolorallocate(
            $img,
            min(255, $palette['bg1'][0] + 35),
            min(255, $palette['bg1'][1] + 35),
            min(255, $palette['bg1'][2] + 35)
        );

        // Decorative background circle glow
        imagefilledellipse($img, 300, 290, 420, 420, $avatarBg);

        // Top gold/accent bar
        imagefilledrectangle($img, 0, 0, $width, 12, $accent);

        // Nomor Urut badge (top-left)
        imagefilledellipse($img, 85, 85, 110, 110, $accent);
        imagefilledellipse($img, 85, 85, 96, 96, $darkSlate);

        // Couple silhouette / avatars (Ketua & Wakil)
        // Left figure (Ketua)
        imagefilledellipse($img, 230, 245, 95, 95, $white); // Head
        imagefilledellipse($img, 230, 405, 190, 190, $white); // Shoulders
        // Suit tie accent for Ketua
        imagefilledpolygon($img, [230, 325, 218, 385, 230, 405, 242, 385], 4, $accent);

        // Right figure (Wakil)
        imagefilledellipse($img, 375, 255, 88, 88, $softWhite); // Head
        imagefilledellipse($img, 375, 410, 180, 180, $softWhite); // Shoulders
        // Scarf/collar accent for Wakil
        imagefilledpolygon($img, [375, 335, 360, 380, 375, 395, 390, 380], 4, $accent);

        // Bottom nameplate banner
        imagefilledrectangle($img, 30, 440, 570, 565, $cardBg);
        imagefilledrectangle($img, 30, 440, 570, 450, $accent);

        $fontBold = $this->resolveTtfFont(true);
        $fontRegular = $this->resolveTtfFont(false);

        $nomorText = str_pad((string) $nomorUrut, 2, '0', STR_PAD_LEFT);
        $shortCategory = Str::limit($categoryLabel, 34, '');
        $parts = array_map('trim', explode('&', $namaPaslon));
        $ketuaText = $parts[0] ?? $namaPaslon;
        $wakilText = isset($parts[1]) ? '& ' . $parts[1] : '';

        if ($fontBold && $fontRegular) {
            // Nomor urut in badge
            $this->drawCenteredTtf($img, 28, $fontBold, $accent, $nomorText, 85, 97);

            // Category header pill on top right
            $this->drawCenteredTtf($img, 14, $fontBold, $white, 'PEMIRA UNUSIDA', 355, 68);
            $this->drawCenteredTtf($img, 15, $fontBold, $accent, $shortCategory, 355, 96);

            // Paslon names in bottom card
            $this->drawCenteredTtf($img, 18, $fontBold, $darkSlate, Str::limit($ketuaText, 30, ''), 300, 492);
            if ($wakilText !== '') {
                $this->drawCenteredTtf($img, 16, $fontRegular, $darkSlate, Str::limit($wakilText, 32, ''), 300, 525);
            }
            $this->drawCenteredTtf($img, 11, $fontBold, imagecolorallocate($img, 100, 116, 139), "PASANGAN CALON NOMOR URUT {$nomorText}", 300, 552);
        } else {
            imagestring($img, 5, 75, 77, $nomorText, $accent);
            imagestring($img, 5, 180, 70, $shortCategory, $white);
            imagestring($img, 5, 60, 475, Str::limit($namaPaslon, 42, ''), $darkSlate);
            imagestring($img, 4, 60, 515, "PASLON NOMOR URUT {$nomorText}", $darkSlate);
        }

        ob_start();
        imagepng($img);
        $pngBinary = (string) ob_get_clean();
        imagedestroy($img);

        Storage::disk('public')->put($relativePath, $pngBinary);

        return $relativePath;
    }

    private function drawCenteredTtf($img, float $fontSize, string $fontFile, int $color, string $text, int $centerX, int $baselineY): void
    {
        $bbox = imagettfbbox($fontSize, 0, $fontFile, $text);
        $textWidth = abs($bbox[4] - $bbox[0]);
        $x = (int) round($centerX - ($textWidth / 2));
        imagettftext($img, $fontSize, 0, $x, $baselineY, $color, $fontFile, $text);
    }

    private function resolveTtfFont(bool $bold = false): ?string
    {
        $candidates = $bold
            ? [
                'C:/Windows/Fonts/segoeuib.ttf',
                'C:/Windows/Fonts/arialbd.ttf',
                'C:/Windows/Fonts/calibrib.ttf',
                '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
            ]
            : [
                'C:/Windows/Fonts/segoeui.ttf',
                'C:/Windows/Fonts/arial.ttf',
                'C:/Windows/Fonts/calibri.ttf',
                '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
            ];

        foreach ($candidates as $path) {
            if (is_file($path)) {
                return $path;
            }
        }

        return null;
    }

    private function shortFacultyName(string $namaFakultas): string
    {
        $lower = mb_strtolower($namaFakultas, 'UTF-8');

        return match (true) {
            str_contains($lower, 'keguruan') => 'FKIP',
            str_contains($lower, 'ilmu komputer') => 'FIKOM',
            str_contains($lower, 'teknik') => 'Fakultas Teknik',
            str_contains($lower, 'ekonomi') => 'Fakultas Ekonomi',
            str_contains($lower, 'agama islam') => 'FAI',
            default => $namaFakultas,
        };
    }

    private function facultyTheme(string $namaFakultas, int $nomorUrut): string
    {
        $lower = mb_strtolower($namaFakultas, 'UTF-8');

        return match (true) {
            str_contains($lower, 'teknik') => 'teknik_blue',
            str_contains($lower, 'keguruan') => 'fkip_purple',
            str_contains($lower, 'ilmu komputer') => 'fikom_teal',
            str_contains($lower, 'ekonomi') => 'ekonomi_amber',
            str_contains($lower, 'agama islam') => 'fai_emerald',
            default => $nomorUrut === 1 ? 'unusida_green' : 'unusida_gold',
        };
    }

    private function universityTemplates(): array
    {
        return [
            'PRESMA' => [
                1 => [
                    'nama_paslon' => 'Muhammad Rizky Pratama & Siti Nabila Azzahra',
                    'visi' => 'Terwujudnya BEM UNUSIDA sebagai poros pergerakan mahasiswa yang inklusif, inovatif, dan berdaya saing nasional berlandaskan nilai Aswaja.',
                    'misi' => "1. Menguatkan sinergi antar-organisasi kemahasiswaan lintas fakultas dan program studi secara kolaboratif.\n2. Menghadirkan advokasi kesejahteraan mahasiswa yang responsif, transparan, dan berbasis data.\n3. Mengakselerasi prestasi akademik, riset, dan pengabdian masyarakat mahasiswa UNUSIDA di tingkat nasional.",
                ],
                2 => [
                    'nama_paslon' => 'Bagas Adi Nugroho & Farah Aulia Putri',
                    'visi' => 'Mewujudkan ekosistem kemahasiswaan UNUSIDA yang progresif, berintegritas, dan berdampak nyata bagi kampus serta masyarakat.',
                    'misi' => "1. Membangun digitalisasi layanan aspirasi dan transparansi anggaran organisasi kemahasiswaan.\n2. Mengembangkan inkubator kepemimpinan, kewirausahaan, dan karier mahasiswa sejak dini.\n3. Memperluas jejaring kemitraan strategis dengan dunia industri, alumni, dan instansi pemerintah.",
                ],
            ],
            'DPM' => [
                1 => [
                    'nama_paslon' => 'Ahmad Fauzan Hakim & Nadia Citra Lestari',
                    'visi' => 'Mewujudkan DPM UNUSIDA sebagai lembaga legislatif mahasiswa yang aspiratif, akuntabel, dan tegas dalam mengawal konstitusi KM UNUSIDA.',
                    'misi' => "1. Menyelenggarakan penjaringan aspirasi mahasiswa secara berkala melalui forum terbuka di setiap fakultas.\n2. Memperkuat fungsi legislasi dan pembaruan produk hukum kemahasiswaan yang adaptif.\n3. Melaksanakan pengawasan program kerja dan audit transparansi kegiatan eksekutif mahasiswa secara objektif.",
                ],
                2 => [
                    'nama_paslon' => 'Dimas Wahyu Ramadhan & Intan Permata Sari',
                    'visi' => 'Terwujudnya parlemen mahasiswa UNUSIDA yang modern, transparan, dan dekat dengan seluruh elemen mahasiswa.',
                    'misi' => "1. Membuka kanal aspirasi digital terpadu yang mudah diakses oleh seluruh mahasiswa UNUSIDA.\n2. Meningkatkan kualitas koordinasi legislatif bersama BEM Fakultas dan HIMA Program Studi.\n3. Mempublikasikan laporan hasil pengawasan organisasi kemahasiswaan secara berkala dan terbuka.",
                ],
            ],
        ];
    }

    private function facultyTemplate(string $namaFakultas, int $nomorUrut): array
    {
        $lower = mb_strtolower($namaFakultas, 'UTF-8');

        if (str_contains($lower, 'keguruan')) {
            return $nomorUrut === 1
                ? [
                    'nama_paslon' => 'Lutfi Hakim Saputra & Annisa Fitriani',
                    'visi' => 'Mewujudkan BEM FKIP UNUSIDA yang unggul dalam membentuk calon pendidik profesional, kreatif, dan berkarakter.',
                    'misi' => "1. Menyelenggarakan pelatihan microteaching, inovasi media pembelajaran, dan literasi pedagogik.\n2. Menggerakkan program pengabdian pendidikan dan pojok baca di sekolah mitra sekitar Sidoarjo.\n3. Memperkuat kolaborasi HIMA PGSD dan Pendidikan Bahasa Inggris dalam ajang kompetisi kependidikan nasional.",
                ]
                : [
                    'nama_paslon' => 'Rezaul Karim & Dewi Sekar Arum',
                    'visi' => 'Terwujudnya BEM FKIP UNUSIDA sebagai rumah kolaborasi mahasiswa keguruan yang adaptif terhadap transformasi pendidikan masa depan.',
                    'misi' => "1. Mengadakan seminar nasional pendidikan dan workshop kurikulum merdeka bagi mahasiswa FKIP.\n2. Memfasilitasi pengembangan bakat seni, bahasa, dan penulisan karya ilmiah kependidikan.\n3. Meningkatkan peran advokasi akademik dan kesiapan karier mengajar bagi mahasiswa FKIP.",
                ];
        }

        if (str_contains($lower, 'teknik')) {
            return $nomorUrut === 1
                ? [
                    'nama_paslon' => 'Fajar Satria Nugraha & Alya Putri Maharani',
                    'visi' => 'Menjadikan BEM Fakultas Teknik UNUSIDA sebagai pelopor inovasi rekayasa teknologi berkelanjutan dan solidaritas keteknikan.',
                    'misi' => "1. Mengadakan pelatihan kompetensi teknik, sertifikasi K3, dan kunjungan industri manufaktur secara berkala.\n2. Mendorong kolaborasi riset terapan lintas jurusan Teknik Industri, Lingkungan, dan Kimia.\n3. Memperkuat solidaritas mahasiswa teknik melalui forum diskusi keprofesian dan pengabdian teknologi tepat guna.",
                ]
                : [
                    'nama_paslon' => 'Hendra Kusuma Wardhana & Tiara Ayuningtyas',
                    'visi' => 'Terwujudnya Fakultas Teknik UNUSIDA yang unggul dalam riset industri hijau, kolaboratif, dan siap kerja.',
                    'misi' => "1. Membentuk komunitas inovasi teknologi tepat guna dan kompetisi rancang bangun keteknikan.\n2. Menjalin kemitraan magang dan kuliah tamu bersama praktisi industri di Jawa Timur.\n3. Menyediakan wadah aspirasi akademik serta peningkatan fasilitas penunjang praktikum mahasiswa.",
                ];
        }

        if (str_contains($lower, 'ilmu komputer')) {
            return $nomorUrut === 1
                ? [
                    'nama_paslon' => 'Naufal Ardiansyah & Tasya Kamila Putri',
                    'visi' => 'Mewujudkan BEM FIKOM UNUSIDA sebagai pusat talenta teknologi digital dan industri kreatif yang inovatif serta berdaya saing.',
                    'misi' => "1. Menyelenggarakan bootcamp pemrograman, UI/UX, keamanan siber, dan pameran karya kreatif digital.\n2. Memfasilitasi pembentukan tim kompetisi Gemastik, hackathon, dan lomba desain tingkat nasional.\n3. Membangun ekosistem kolaborasi proyek teknologi antara mahasiswa TI, SI, dan DKV.",
                ]
                : [
                    'nama_paslon' => 'Gilang Pradana Putra & Syifa Khairunnisa',
                    'visi' => 'Terwujudnya mahasiswa Fakultas Ilmu Komputer UNUSIDA yang adaptif, solutif, dan unggul dalam transformasi teknologi.',
                    'misi' => "1. Mengembangkan komunitas riset teknologi informasi, kecerdasan buatan, dan multimedia kreatif.\n2. Menghadirkan career talk dan jejaring alumni profesional di bidang IT serta kreatif.\n3. Mengoptimalkan publikasi karya inovatif mahasiswa FIKOM melalui portal showcase digital.",
                ];
        }

        if (str_contains($lower, 'ekonomi')) {
            return $nomorUrut === 1
                ? [
                    'nama_paslon' => 'Galang Pratama Saputra & Vania Kirana Larasati',
                    'visi' => 'Membangun BEM Fakultas Ekonomi UNUSIDA yang progresif, berjiwa wirausaha muda, dan unggul dalam literasi bisnis modern.',
                    'misi' => "1. Membina inkubasi bisnis mahasiswa dan bazar UMKM kreatif di lingkungan kampus.\n2. Mengadakan sekolah pasar modal, pelatihan perpajakan, dan kompetisi business plan nasional.\n3. Memperkuat sinergi HIMA Manajemen dan Akuntansi dalam riset ekonomi kreatif daerah.",
                ]
                : [
                    'nama_paslon' => 'Aldiansyah Mahendra & Rania Puspita Dewi',
                    'visi' => 'Terwujudnya BEM Fakultas Ekonomi UNUSIDA yang profesional, berintegritas, dan mencetak ekonom muda berdaya saing.',
                    'misi' => "1. Menyelenggarakan pelatihan analisis laporan keuangan, pemasaran digital, dan kepemimpinan bisnis.\n2. Memperluas jejaring kemitraan dengan dunia perbankan, koperasi, dan asosiasi pengusaha muda.\n3. Mengawal advokasi akademik dan pengembangan soft-skill karier mahasiswa Fakultas Ekonomi.",
                ];
        }

        if (str_contains($lower, 'agama islam')) {
            return $nomorUrut === 1
                ? [
                    'nama_paslon' => 'Muhammad Zaki Mubarak & Wardah Nabilah Husna',
                    'visi' => 'Mewujudkan BEM Fakultas Agama Islam UNUSIDA yang moderat, cendekia, dan unggul dalam pengembangan pendidikan Islam Aswaja.',
                    'misi' => "1. Menghidupkan kajian keislaman, literasi kitab turats, dan penguatan moderasi beragama di kampus.\n2. Mengembangkan kompetensi pendidik madrasah dan PAUD Islam yang kreatif serta melek teknologi.\n3. Menyelenggarakan kegiatan dakwah sosial dan bina desa santri di masyarakat.",
                ]
                : [
                    'nama_paslon' => 'Syahrul Gunawan Alfarizi & Halimah Tuzahra',
                    'visi' => 'Terwujudnya BEM FAI UNUSIDA yang inspiratif, berakhlakul karimah, dan berdaya saing dalam inovasi pendidikan Islam.',
                    'misi' => "1. Memfasilitasi pelatihan metodologi pembelajaran kreatif bagi mahasiswa PGMI dan PIAUD.\n2. Mengadakan festival seni Islami, musabaqah ilmiah, dan penulisan jurnal keislaman.\n3. Memperkuat ukhuwah dan kolaborasi mahasiswa FAI dengan jaringan lembaga pendidikan Ma'arif NU.",
                ];
        }

        return [
            'nama_paslon' => $nomorUrut === 1 ? 'Rian Saputra & Nisa Amelia' : 'Bayu Setiawan & Karin Maharani',
            'visi' => "Mewujudkan BEM {$namaFakultas} yang kolaboratif, aspiratif, dan berprestasi.",
            'misi' => "1. Menampung dan memperjuangkan aspirasi mahasiswa {$namaFakultas}.\n2. Mengadakan program peningkatan kompetensi akademik dan minat bakat.\n3. Memperluas kolaborasi lintas himpunan mahasiswa di lingkungan {$namaFakultas}.",
        ];
    }

    private function prodiTemplate(string $namaProdi, string $namaFakultas, int $nomorUrut): array
    {
        $clean = mb_strtolower(Prodi::cleanName($namaProdi), 'UTF-8');

        $templates = [
            'pgsd' => [
                1 => [
                    'nama_paslon' => 'Rafi Ahmad Fauzi & Aisyah Nur Rahmawati',
                    'visi' => 'Mewujudkan HIMA PGSD UNUSIDA yang kreatif, berkarakter pendidik teladan, dan unggul dalam inovasi pembelajaran sekolah dasar.',
                    'misi' => "1. Mengadakan workshop pembuatan media ajar interaktif dan alat peraga edukatif SD.\n2. Menyelenggarakan olimpiade dan festival literasi-numerasi tingkat sekolah dasar.\n3. Memfasilitasi kelompok belajar mengajar dan pendampingan publikasi ilmiah mahasiswa PGSD.",
                ],
                2 => [
                    'nama_paslon' => 'Damar Prasetyo & Nanda Oktavia Putri',
                    'visi' => 'Terwujudnya HIMA PGSD yang solid, adaptif terhadap teknologi pendidikan, dan aktif dalam pengabdian masyarakat.',
                    'misi' => "1. Mengembangkan pelatihan kompetensi guru SD berbasis digital dan penguatan profil pelajar Pancasila.\n2. Menghadirkan kegiatan bakti pendidikan dan gerakan mengajar di desa binaan.\n3. Memperkuat solidaritas antar-angkatan melalui forum diskusi dan apresiasi karya mahasiswa PGSD.",
                ],
            ],
            'pbi' => [
                1 => [
                    'nama_paslon' => 'Kevin Alvaro Pratama & Clarissa Amanda Putri',
                    'visi' => 'Mewujudkan HIMA Pendidikan Bahasa Inggris yang komunikatif, berwawasan global, dan unggul dalam kompetensi English Teaching.',
                    'misi' => "1. Mengaktifkan program English Speaking Club, debate coaching, dan TOEFL/IELTS preparation.\n2. Menyelenggarakan kompetisi English Olympiad dan storytelling tingkat pelajar se-Jawa Timur.\n3. Meningkatkan keterampilan penulisan akademik dan media pembelajaran Bahasa Inggris digital.",
                ],
                2 => [
                    'nama_paslon' => 'Farhan Maulana Siddiq & Sabrina Aulia Zahra',
                    'visi' => 'Terwujudnya HIMA Pendidikan Bahasa Inggris yang inklusif, kreatif, dan berprestasi di tingkat nasional.',
                    'misi' => "1. Mengadakan workshop metode pengajaran Bahasa Inggris kreatif dan fun learning.\n2. Memfasilitasi pementasan literasi sastra Inggris, podcast edukasi, dan pertukaran budaya.\n3. Membangun jejaring kolaborasi dengan komunitas pendidik bahasa dan lembaga kursus profesional.",
                ],
            ],
            'pendidikan bahasa inggris' => [
                1 => [
                    'nama_paslon' => 'Kevin Alvaro Pratama & Clarissa Amanda Putri',
                    'visi' => 'Mewujudkan HIMA Pendidikan Bahasa Inggris yang komunikatif, berwawasan global, dan unggul dalam kompetensi English Teaching.',
                    'misi' => "1. Mengaktifkan program English Speaking Club, debate coaching, dan TOEFL/IELTS preparation.\n2. Menyelenggarakan kompetisi English Olympiad dan storytelling tingkat pelajar se-Jawa Timur.\n3. Meningkatkan keterampilan penulisan akademik dan media pembelajaran Bahasa Inggris digital.",
                ],
                2 => [
                    'nama_paslon' => 'Farhan Maulana Siddiq & Sabrina Aulia Zahra',
                    'visi' => 'Terwujudnya HIMA Pendidikan Bahasa Inggris yang inklusif, kreatif, dan berprestasi di tingkat nasional.',
                    'misi' => "1. Mengadakan workshop metode pengajaran Bahasa Inggris kreatif dan fun learning.\n2. Memfasilitasi pementasan literasi sastra Inggris, podcast edukasi, dan pertukaran budaya.\n3. Membangun jejaring kolaborasi dengan komunitas pendidik bahasa dan lembaga kursus profesional.",
                ],
            ],
            'teknik industri' => [
                1 => [
                    'nama_paslon' => 'Rangga Aditya Permana & Berliana Salsabila',
                    'visi' => 'Mewujudkan HIMA Teknik Industri UNUSIDA yang profesional, solutif, dan unggul dalam optimasi sistem industri modern.',
                    'misi' => "1. Menyelenggarakan pelatihan Lean Manufacturing, Supply Chain Management, dan simulasi sistem industri.\n2. Mengadakan kunjungan pabrik dan diskusi studi kasus bersama praktisi industri manufaktur.\n3. Memfasilitasi tim mahasiswa dalam kompetisi rancang sistem kerja dan ergonomi tingkat nasional.",
                ],
                2 => [
                    'nama_paslon' => 'Yudha Prawira Kusuma & Melati Kusuma Dewi',
                    'visi' => 'Terwujudnya HIMA Teknik Industri yang solid, inovatif, dan siap menghadapi tantangan Industri 4.0.',
                    'misi' => "1. Mengadakan klinik mata kuliah keahlian teknik industri dan pelatihan software statistik industri.\n2. Membangun jejaring alumni Teknik Industri untuk mentoring magang dan persiapan karier.\n3. Menggerakkan kegiatan pengabdian pendampingan efisiensi produksi bagi UMKM lokal.",
                ],
            ],
            'teknik lingkungan' => [
                1 => [
                    'nama_paslon' => 'Arjuna Wijaya Putra & Lestari Ningsih',
                    'visi' => 'Mewujudkan HIMA Teknik Lingkungan UNUSIDA sebagai pelopor rekayasa lingkungan berkelanjutan dan kampus hijau.',
                    'misi' => "1. Mengadakan pelatihan pengelolaan limbah, AMDAL dasar, dan pemetaan GIS lingkungan.\n2. Menginisiasi gerakan Eco-Campus, bank sampah mahasiswa, dan edukasi sanitasi masyarakat.\n3. Mendorong riset kolaboratif mahasiswa terkait teknologi pengolahan air bersih dan energi ramah lingkungan.",
                ],
                2 => [
                    'nama_paslon' => 'Iqbal Ramadhan Putra & Shafira Maharani',
                    'visi' => 'Terwujudnya HIMA Teknik Lingkungan yang aktif, berdaya guna, dan berprestasi dalam inovasi teknologi hijau.',
                    'misi' => "1. Menyelenggarakan seminar lingkungan hidup dan pelatihan audit lingkungan industri.\n2. Memperluas kolaborasi aksi konservasi pesisir dan sungai di wilayah Sidoarjo.\n3. Memfasilitasi kelompok studi akademik dan persiapan kerja di bidang HSE/lingkungan.",
                ],
            ],
            'teknik kimia' => [
                1 => [
                    'nama_paslon' => 'Reza Pahlevi Akbar & Amira Khairunnisa',
                    'visi' => 'Mewujudkan HIMA Teknik Kimia UNUSIDA yang unggul dalam riset rekayasa proses kimia dan inovasi bioproduk.',
                    'misi' => "1. Mengadakan pelatihan simulasi proses kimia (Aspen HYSYS) dan keselamatan kerja laboratorium.\n2. Mendorong pengembangan produk tepat guna berbasis pengolahan bahan alam dan energi terbarukan.\n3. Memperkuat persiapan mahasiswa dalam kompetisi rancang pabrik kimia dan penulisan karya ilmiah.",
                ],
                2 => [
                    'nama_paslon' => 'Taufik Hidayatullah & Nadia Vega Safitri',
                    'visi' => 'Terwujudnya HIMA Teknik Kimia yang kolaboratif, berorientasi industri, dan berprestasi tinggi.',
                    'misi' => "1. Menyelenggarakan industrial visit ke industri petrokimia, pangan, dan pengolahan energi.\n2. Membentuk kelompok belajar mata kuliah inti teknik reaksi kimia dan operasi teknik kimia.\n3. Mengadakan pameran produk hasil praktikum dan riset terapan mahasiswa Teknik Kimia.",
                ],
            ],
            'teknik informatika' => [
                1 => [
                    'nama_paslon' => 'Rizky Maulana Ibrahim & Dinda Ayu Safitri',
                    'visi' => 'Membangun HIMA Teknik Informatika yang produktif, terbuka, dan unggul dalam rekayasa perangkat lunak serta kecerdasan buatan.',
                    'misi' => "1. Mengadakan study club rutin Web Development, Mobile Apps, Cloud Computing, dan AI.\n2. Memfasilitasi kontribusi open-source dan proyek kolaboratif mahasiswa untuk solusi digital kampus.\n3. Menyiapkan delegasi mahasiswa Teknik Informatika dalam ajang hackathon dan kompetisi coding nasional.",
                ],
                2 => [
                    'nama_paslon' => 'Ilham Bintang Pamungkas & Aurelia Natasya',
                    'visi' => 'Terwujudnya HIMA Teknik Informatika sebagai komunitas developer muda yang inovatif, solid, dan siap bersaing di industri teknologi.',
                    'misi' => "1. Menyelenggarakan tech-talk, code review session, dan persiapan portofolio karier software engineer.\n2. Mengembangkan laboratorium komunitas keamanan siber dan jaringan komputer mahasiswa.\n3. Mempererat solidaritas antar-angkatan melalui mentoring pemrograman dasar bagi mahasiswa baru.",
                ],
            ],
            'sistem informasi' => [
                1 => [
                    'nama_paslon' => 'Kevin Aditya Nugraha & Mutiara Indah Sari',
                    'visi' => 'Mewujudkan HIMA Sistem Informasi yang unggul dalam analisis sistem bisnis, tata kelola IT, dan inovasi produk digital.',
                    'misi' => "1. Mengadakan pelatihan Business Intelligence, ERP, analisis data, dan manajemen proyek IT.\n2. Menyelenggarakan kompetisi UI/UX Design dan IT Business Case bagi mahasiswa.\n3. Mendorong pengabdian masyarakat melalui digitalisasi sistem informasi UMKM di Sidoarjo.",
                ],
                2 => [
                    'nama_paslon' => 'Daffa Arya Pratama & Kezia Putri Maharani',
                    'visi' => 'Terwujudnya HIMA Sistem Informasi yang adaptif, kolaboratif, dan menjembatani solusi teknologi dengan kebutuhan organisasi.',
                    'misi' => "1. Membentuk kelompok studi System Analyst, Database Design, dan audit sistem informasi.\n2. Menghadirkan praktisi IT Consultant dan Product Manager dalam forum berbagi karier.\n3. Mengoptimalkan tata kelola informasi dan publikasi prestasi mahasiswa Sistem Informasi.",
                ],
            ],
            'dkv' => [
                1 => [
                    'nama_paslon' => 'Baskara Putra Wijaya & Senja Larasati',
                    'visi' => 'Mewujudkan HIMA Desain Komunikasi Visual sebagai ruang kreasi visual yang ekspresif, inovatif, dan berdaya saing di industri kreatif.',
                    'misi' => "1. Menyelenggarakan pameran karya tahunan (Art & Design Exhibition), workshop ilustrasi, dan fotografi.\n2. Mengadakan kelas peningkatan skill branding, motion graphic, videografi, dan tipografi.\n3. Membangun kolaborasi proyek kreatif dengan pelaku industri kreatif dan komunitas seni lokal.",
                ],
                2 => [
                    'nama_paslon' => 'Arka Pradipta & Freya Nadhira Putri',
                    'visi' => 'Terwujudnya HIMA DKV UNUSIDA yang kolaboratif, berkarakter budaya lokal, dan menghasilkan kreator visual profesional.',
                    'misi' => "1. Memfasilitasi kurasi portofolio digital mahasiswa DKV agar siap menembus industri agensi kreatif.\n2. Mengadakan diskusi bedah karya, festival film pendek, dan kompetisi poster nasional.\n3. Menciptakan ekosistem studio komunitas yang suportif bagi eksplorasi media visual mahasiswa.",
                ],
            ],
            'desain komunikasi visual' => [
                1 => [
                    'nama_paslon' => 'Baskara Putra Wijaya & Senja Larasati',
                    'visi' => 'Mewujudkan HIMA Desain Komunikasi Visual sebagai ruang kreasi visual yang ekspresif, inovatif, dan berdaya saing di industri kreatif.',
                    'misi' => "1. Menyelenggarakan pameran karya tahunan (Art & Design Exhibition), workshop ilustrasi, dan fotografi.\n2. Mengadakan kelas peningkatan skill branding, motion graphic, videografi, dan tipografi.\n3. Membangun kolaborasi proyek kreatif dengan pelaku industri kreatif dan komunitas seni lokal.",
                ],
                2 => [
                    'nama_paslon' => 'Arka Pradipta & Freya Nadhira Putri',
                    'visi' => 'Terwujudnya HIMA DKV UNUSIDA yang kolaboratif, berkarakter budaya lokal, dan menghasilkan kreator visual profesional.',
                    'misi' => "1. Memfasilitasi kurasi portofolio digital mahasiswa DKV agar siap menembus industri agensi kreatif.\n2. Mengadakan diskusi bedah karya, festival film pendek, dan kompetisi poster nasional.\n3. Menciptakan ekosistem studio komunitas yang suportif bagi eksplorasi media visual mahasiswa.",
                ],
            ],
            'manajemen' => [
                1 => [
                    'nama_paslon' => 'Yoga Prakoso Wibowo & Anisa Rahma Putri',
                    'visi' => 'Membangun HIMA Manajemen yang profesional, kreatif, dan mencetak pemimpin bisnis serta wirausaha muda berdaya saing.',
                    'misi' => "1. Mengadakan pelatihan manajemen pemasaran digital, SDM, operasional, dan manajemen keuangan.\n2. Menyelenggarakan kompetisi Business Plan dan bazar kewirausahaan mahasiswa Manajemen.\n3. Memperluas jejaring kunjungan perusahaan dan mentoring karier bersama praktisi manajemen.",
                ],
                2 => [
                    'nama_paslon' => 'Rayhan Alamsyah & Bella Saphira Putri',
                    'visi' => 'Terwujudnya HIMA Manajemen UNUSIDA yang dinamis, inovatif, dan unggul dalam pengembangan kompetensi manajerial.',
                    'misi' => "1. Membentuk kelompok studi pasar modal, kepemimpinan strategis, dan riset bisnis.\n2. Mengadakan pendampingan manajemen usaha dan branding bagi pelaku UMKM binaan.\n3. Meningkatkan solidaritas dan prestasi akademik mahasiswa Manajemen di tingkat nasional.",
                ],
            ],
            'akuntansi' => [
                1 => [
                    'nama_paslon' => 'Fikri Haikal Kurniawan & Salsabila Nur Azizah',
                    'visi' => 'Mewujudkan HIMA Akuntansi UNUSIDA yang berintegritas, kompeten, dan unggul dalam penguasaan akuntansi digital serta perpajakan.',
                    'misi' => "1. Menyelenggarakan pelatihan software akuntansi (Accurate/MYOB), brevet pajak dasar, dan klinik akuntansi.\n2. Mengadakan Accounting Olympiad dan seminar audit keuangan tingkat nasional.\n3. Memfasilitasi kelompok belajar persiapan sertifikasi profesi dan magang di Kantor Akuntan Publik.",
                ],
                2 => [
                    'nama_paslon' => 'Aditya Warman Putra & Cindy Claudia Sari',
                    'visi' => 'Terwujudnya HIMA Akuntansi yang akuntabel, kolaboratif, dan siap mencetak akuntan muda profesional.',
                    'misi' => "1. Mengadakan edukasi literasi keuangan dan penyusunan laporan keuangan sederhana bagi UMKM.\n2. Meningkatkan tradisi riset ilmiah di bidang akuntansi syariah, sektor publik, dan perpajakan.\n3. Membangun komunikasi aktif antar-angkatan dan alumni Akuntansi UNUSIDA.",
                ],
            ],
            'pgmi' => [
                1 => [
                    'nama_paslon' => 'Ahmad Zainul Abidin & Nurul Hidayati',
                    'visi' => 'Mewujudkan HIMA PGMI UNUSIDA yang unggul dalam mencetak pendidik madrasah ibtidaiyah yang religius, kreatif, dan melek literasi.',
                    'misi' => "1. Mengadakan pelatihan media pembelajaran tematik integratif berbasis nilai keislaman.\n2. Menyelenggarakan pembinaan tahsin Al-Qur'an, seni kaligrafi, dan praktik mengajar madrasah.\n3. Menggerakkan kegiatan pengabdian pendidikan di MI/TPQ mitra sekitar Sidoarjo.",
                ],
                2 => [
                    'nama_paslon' => 'Miftahul Huda & Zahrotul Jannah',
                    'visi' => 'Terwujudnya HIMA PGMI yang berakhlakul karimah, inovatif, dan berprestasi dalam kompetisi kependidikan Islam.',
                    'misi' => "1. Memfasilitasi workshop penulisan karya tulis ilmiah dan pembuatan modul ajar digital MI.\n2. Mengadakan festival anak sholeh dan lomba kreativitas siswa madrasah ibtidaiyah.\n3. Memperkuat kekeluargaan mahasiswa PGMI melalui forum diskusi pendidikan Islam.",
                ],
            ],
            'piaud' => [
                1 => [
                    'nama_paslon' => 'Irfan Hakim Al-Ghifari & Nabila Khairunnisa',
                    'visi' => 'Mewujudkan HIMA PIAUD UNUSIDA yang kreatif, penuh kasih, dan unggul dalam inovasi pendidikan anak usia dini Islami.',
                    'misi' => "1. Mengadakan workshop pembuatan Alat Permainan Edukatif (APE), mendongeng (storytelling), dan musik anak.\n2. Menyelenggarakan seminar parenting Islami dan tumbuh kembang psikologi anak usia dini.\n3. Mengembangkan program pojok bermain edukatif dan pengabdian di lembaga RA/PAUD mitra.",
                ],
                2 => [
                    'nama_paslon' => 'Rizwan Fadillah & Siti Fatimah Az-Zahra',
                    'visi' => 'Terwujudnya HIMA PIAUD yang inspiratif, profesional, dan adaptif dalam mengembangkan potensi pendidik PAUD.',
                    'misi' => "1. Memfasilitasi pelatihan tari kreasi anak, kriya edukatif, dan pembelajaran montessori Islami.\n2. Mengadakan festival kreativitas anak usia dini dan pameran karya mahasiswa PIAUD.\n3. Mempererat sinergi mahasiswa PIAUD dengan organisasi profesi pendidik PAUD/IGRA.",
                ],
            ],
        ];

        if (isset($templates[$clean][$nomorUrut])) {
            return $templates[$clean][$nomorUrut];
        }

        return [
            'nama_paslon' => $nomorUrut === 1
                ? "Danang Prasetyo & Risma Wulandari"
                : "Fauzi Rahman & Nindy Puspita",
            'visi' => "Mewujudkan HIMA {$namaProdi} yang kolaboratif, unggul secara akademik, dan aktif berkontribusi.",
            'misi' => "1. Menyelenggarakan kelompok belajar dan pelatihan keahlian bagi mahasiswa {$namaProdi}.\n2. Mendorong partisipasi mahasiswa {$namaProdi} dalam kompetisi dan riset tingkat nasional.\n3. Memperkuat jejaring alumni serta pengabdian masyarakat berbasis keilmuan {$namaProdi}.",
        ];
    }
}
