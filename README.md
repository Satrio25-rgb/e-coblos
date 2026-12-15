# E-Coblos UNUSIDA — Sistem Pemilihan Raya (Pemira) Elektronik

![PHP](https://img.shields.io/badge/PHP-8.5-777BB4?style=flat-square&logo=php&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-10-FF2D20?style=flat-square&logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Inertia.js](https://img.shields.io/badge/Inertia.js-1.0-9553E9?style=flat-square)
![MySQL](https://img.shields.io/badge/MySQL-InnoDB-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-65%20Passed%20(413%20Assertions)-2EA44F?style=flat-square)

**E-Coblos UNUSIDA** adalah sistem informasi pemungutan suara elektronik (*e-voting*) berbasis web untuk pelaksanaan **Pemilihan Raya Mahasiswa (Pemira)** di lingkungan **Universitas Nahdlatul Ulama Sidoarjo (UNUSIDA)**.

> **Catatan Akademik:** Proyek ini dikembangkan untuk memenuhi tugas proyek mata kuliah **Rekayasa Perangkat Lunak (RPL)** pada Program Studi **Informatika — UNUSIDA**, sekaligus sebagai dokumentasi perancangan perangkat lunak dan portofolio *live demo*. Repositori ini tidak ditujukan sebagai paket distribusi publik untuk diunduh atau diinstal pihak luar.

| Informasi Proyek | Keterangan |
| :--- | :--- |
| **Nama Mahasiswa** | M. Satrio Rohmatullah |
| **NIM** | 23424028 |
| **Program Studi** | Informatika — Universitas Nahdlatul Ulama Sidoarjo (UNUSIDA) |
| **Mata Kuliah** | Rekayasa Perangkat Lunak (RPL) |
| **Tumpukan Teknologi** | PHP 8.5, Laravel 10, React 18, Inertia.js, Tailwind CSS, MySQL (InnoDB) |

---

## Fitur Utama Sistem

* **Pemungutan Suara Multi-Tingkat (*Multi-Level Ballot*):** Mendukung 4 kategori kontestasi dalam satu sesi pemilihan sesuai cakupan akademik pemilih:
  1. **PRESMA** (Presiden & Wakil Presiden Mahasiswa — Tingkat Universitas)
  2. **DPM** (Dewan Perwakilan Mahasiswa — Tingkat Universitas)
  3. **BEM Fakultas** (5 Fakultas: FILKOM, FT, FE, FKIP, FAI)
  4. **HIMA Program Studi** (12 Program Studi)
* **Manajemen Siklus Periode Satu Arah:** Pengendalian tahapan pemilihan berurutan (`DRAFT → OPEN → CLOSE → FINALIZE → PUBLISHED`) dengan pembatasan hanya satu periode aktif (`OPEN`) dan penguncian otomatis data kandidat serta DPT setelah tahap `DRAFT` berakhir (*Period Lock*).
* **Manajemen DPT Terisolasi per Periode:** Impor massal Daftar Pemilih Tetap (DPT) berbasis CSV dengan validasi struktur kolom, pratinjau data, dan isolasi kelayakan pemilih per periode (`voter_periods`).
* **Kontrol Akses Berbasis Peran (RBAC):** Pemisahan wewenang penyelenggara dan pengawas ke dalam 4 peran (`super_admin`, `admin_kpu`, `bawaslu`, `saksi`) beserta penugasan spesifik per periode.
* **Monitoring Real-Time & Publikasi Hasil:** Pemantauan tingkat kehadiran (*turnout*) pemilih secara *real-time* tanpa membuka perolehan suara kandidat sebelum status `FINALIZE`, ekspor rekapitulasi CSV agregat, serta halaman hasil publik (`/hasil`) saat berstatus `PUBLISHED`.

---

## Arsitektur Keamanan & Integritas Data

1. **Isolasi *Secret Ballot* (Kerahasiaan Suara):**
   Tabel `votes` hanya menyimpan `candidate_id`, `periode_id`, `kategori_id`, dan `created_at` tanpa kolom `voter_id` maupun `nim`, serta terpisah dari tabel `voter_participations`. Secara struktural, pilihan individu tidak dapat ditelusuri kembali ke identitas mahasiswa.
2. **Pencegahan *Double Voting* & *Race Condition*:**
   Proses pengiriman suara dijalankan di dalam transaksi atomik database (`DB::transaction`) pada *storage engine* InnoDB dengan penguncian baris (`lockForUpdate()`) dan *Unique Composite Index* pada `(voter_id, periode_id, kategori_id)` di tabel `voter_participations`.
3. **Autentikasi *Dual-Guard* & Proteksi Integritas DPT:**
   Sesi pemilih mahasiswa (`guard: voter` menggunakan NIM) dipisahkan sepenuhnya dari sesi penyelenggara (`guard: web` menggunakan email). Registrasi publik dan penghapusan akun mandiri (`DELETE /profile`) dinonaktifkan untuk menjaga konsistensi data DPT dan angka partisipasi, sementara *foreign key* pada tabel `votes` menerapkan `restrictOnDelete()`.
4. **Jejak Audit Otomatis (*Audit Trail*):**
   Setiap perubahan siklus periode, pengelolaan kandidat, impor DPT, serta aktivitas administratif panitia dicatat ke dalam tabel `audit_logs` untuk diawasi oleh Saksi dan Bawaslu.

---

## Desain Basis Data & Dokumentasi RPL

Skema basis data final (`e_coblos_v2`) terdiri dari **19 tabel inti** yang dikelompokkan ke dalam **7 domain fungsional** (Master Akademik, Identitas & DPT, Kontestasi & Kandidat, Voting & Secret Ballot, Inti Periode & Operasional, Penyelenggara & RBAC, serta Audit & Approval).

![Entity Relationship Diagram E-Coblos v2](docs/erd-e-coblos-crowfoot.jpg)

Dokumentasi lengkap tahapan Rekayasa Perangkat Lunak (analisis kebutuhan, arsitektur sistem, desain keamanan, RBAC, alur voting, dan desain antarmuka) tersedia pada direktori [`docs/`](docs/):

* [`docs/00-Overview.md`](docs/00-Overview.md) — Gambaran umum sistem dan ruang lingkup proyek
* [`docs/01-Requirement.md`](docs/01-Requirement.md) — Analisis kebutuhan fungsional dan non-fungsional
* [`docs/04-System-Architecture.md`](docs/04-System-Architecture.md) — Arsitektur aplikasi Laravel + Inertia React
* [`docs/06-Database-Design.md`](docs/06-Database-Design.md) — Rancangan skema basis data dan kardinalitas relasi
* [`docs/08-Security-Design.md`](docs/08-Security-Design.md) & [`docs/17-Voting-Security-Audit.md`](docs/17-Voting-Security-Audit.md) — Desain keamanan *Secret Ballot* dan audit integritas voting
* [`docs/11-RBAC-Implementation.md`](docs/11-RBAC-Implementation.md) — Implementasi *Role-Based Access Control*

---

## Hasil Pengujian Otomatis (*Automated Testing*)

Seluruh alur bisnis inti dan batasan keamanan telah diverifikasi menggunakan PHPUnit dengan hasil **65 test lulus (413 assertions, 0 gagal)**:

* Autentikasi *Dual-Guard* (`voter` vs `web`), pembatasan percobaan login (*rate limiting*), dan penonaktifan registrasi serta hapus akun mandiri.
* Validasi siklus hidup periode (`DRAFT` hingga `PUBLISHED`) dan penguncian perubahan kandidat/DPT saat periode berjalan.
* Validasi impor DPT CSV dan pembatasan hak akses berdasarkan peran (`super_admin`, `admin_kpu`, `bawaslu`, `saksi`).
* Isolasi *Secret Ballot*, kesesuaian cakupan surat suara fakultas/prodi, dan penolakan *double voting*.

---

## Live Demo & Kredensial Uji Coba

* **URL Live Demo:** *(Akan diperbarui setelah deployment VPS aktif)*
* **Dataset Simulasi:** 5 Fakultas, 12 Program Studi, 120 Pemilih Tetap (DPT), 16 Akun Penyelenggara/Pengawas, dan 38 Pasangan Calon.

| Peran Pengguna | Halaman Login | Kredensial Akun Demo | Password | Hak Akses / Cakupan Surat Suara |
| :--- | :--- | :--- | :--- | :--- |
| **Pemilih (Informatika — FILKOM)** | `/login` | NIM: `2601001` | `pemira2026` | Presma, DPM, BEM FILKOM, HIMA Informatika |
| **Pemilih (Manajemen — FE)** | `/login` | NIM: `2607004` | `pemira2026` | Presma, DPM, BEM FE, HIMA Manajemen |
| **Pemilih (PGMI — FAI)** | `/login` | NIM: `2611003` | `pemira2026` | Presma, DPM, BEM FAI, HIMA PGMI |
| **Ketua KPU (`admin_kpu`)** | `/admin/login` | `maya.2601010@mhs.unusida.ac.id` | `password123` | Kelola DPT, Kandidat, Monitoring Turnout, Ekspor CSV |
| **Ketua Bawaslu (`bawaslu`)** | `/admin/login` | `rini.2602010@mhs.unusida.ac.id` | `password123` | Monitoring partisipasi & Audit Log (*read-only*) |
| **Saksi Paslon (`saksi`)** | `/admin/login` | `riska.2603010@mhs.unusida.ac.id` | `password123` | Pengawasan rekapitulasi suara & Audit Log |
