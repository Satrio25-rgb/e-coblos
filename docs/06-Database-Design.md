# Database Design E-Coblos

Dokumen ini mendokumentasikan spesifikasi teknis basis data E-Coblos v2, hasil audit skema database asli, relasi antar tabel, Diagram Hubungan Entitas (ERD), serta analisis mendalam mengenai kapabilitas sistem dalam mendukung **Multi-Periode Pemira**.

---

## 1. Overview Database

- **Nama Database**: `e_coblos_v2`
- **Database Engine**: MySQL 8.0+ / MariaDB (InnoDB Engine)
- **Framework Management**: Laravel Migrations & Eloquent ORM
- **Prinsip Utama Keamanan Data**:
  1. **Secret Ballot (Kerahasiaan Suara)**: Pemisahan fisik tabel identitas partisipan (`voter_participations`) dengan tabel perolehan suara (`votes`).
  2. **Race Condition Protection**: Penggunaan transaksi database berbasis row locking (`lockForUpdate()`) dan unique composite index.
  3. **Multi-Tenant / Multi-Periode Ready**: Pengikatan data kontestasi ke kunci asing `periode_id`.

---

## 2. Audit & Spesifikasi Tabel Database

Berikut adalah hasil audit lengkap terhadap 9 tabel utama dalam skema database E-Coblos:

### 2.1 Tabel `users`
- **Fungsi**: Menyimpan data akun pengguna administratif / panitia (Super Admin, Admin KPU, Saksi).
- **Primary Key**: `id` (bigint unsigned, auto-increment)
- **Foreign Key**: `voter_id` -> `voters(id)` (ON DELETE SET NULL, nullable)
- **Relasi**: `belongsTo(Voter)` (1-to-1 opsional jika akun admin dibuat dari hasil promosi anggota DPT).

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | bigint unsigned | No | Auto-increment | Primary Key |
| `voter_id` | bigint unsigned | Yes | NULL | Foreign Key ke tabel `voters` (Unique) |
| `name` | varchar(255) | No | - | Nama lengkap admin / panitia |
| `email` | varchar(255) | No | - | Email login admin (Unique) |
| `email_verified_at` | timestamp | Yes | NULL | Timestamp verifikasi email |
| `password` | varchar(255) | No | - | Hash password terenkripsi (Bcrypt) |
| `role` | varchar(255) | No | `'super_admin'` | Hak akses (`super_admin`, `admin_kpu`, `saksi`) |
| `remember_token` | varchar(100) | Yes | NULL | Token sesi login |
| `created_at` / `updated_at` | timestamp | Yes | NULL | Timestamp pembuatan & pembaruan |

---

### 2.2 Tabel `voters`
- **Fungsi**: Menyimpan Daftar Pemilih Tetap (DPT) mahasiswa yang memiliki hak suara. Berfungsi sebagai authenticatable model untuk guard `voter`.
- **Primary Key**: `id` (bigint unsigned, auto-increment)
- **Foreign Key**: `prodi_id` -> `prodis(id)` (ON DELETE CASCADE)
- **Relasi**: `belongsTo(Prodi)`, `hasOne(User)` (sebagai `adminAccount`), `hasMany(VoterParticipation)`.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | bigint unsigned | No | Auto-increment | Primary Key |
| `nim` | varchar(30) | No | - | Nomor Induk Mahasiswa (Unique) |
| `password` | varchar(255) | No | - | Hash password terenkripsi (Default NIM) |
| `nama` | varchar(255) | No | - | Nama lengkap mahasiswa |
| `email` | varchar(255) | Yes | NULL | Email mahasiswa (Unique) |
| `prodi_id` | bigint unsigned | No | - | Foreign Key ke tabel `prodis` |
| `is_active` | tinyint(1) | No | `1` | Status keaktifan pemilih (1=Aktif, 0=Nonaktif) |
| `created_at` / `updated_at` | timestamp | Yes | NULL | Timestamps |

---

### 2.3 Tabel `candidates`
- **Fungsi**: Menyimpan data Pasangan Calon (Paslon) / Kandidat yang bertanding dalam suatu periode dan kategori pemilihan tertentu.
- **Primary Key**: `id` (bigint unsigned, auto-increment)
- **Foreign Keys**:
  - `kategori_id` -> `kategoris(id)` (ON DELETE CASCADE)
  - `periode_id` -> `periodes(id)` (ON DELETE CASCADE)
  - `fakultas_id` -> `fakultas(id)` (ON DELETE CASCADE, nullable)
  - `prodi_id` -> `prodis(id)` (ON DELETE CASCADE, nullable)
- **Relasi**: `belongsTo(Kategori)`, `belongsTo(Periode)`, `belongsTo(Fakultas)`, `belongsTo(Prodi)`, `hasMany(Vote)`.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | bigint unsigned | No | Auto-increment | Primary Key |
| `kategori_id` | bigint unsigned | No | - | Foreign Key ke `kategoris` |
| `periode_id` | bigint unsigned | No | - | Foreign Key ke `periodes` |
| `fakultas_id` | bigint unsigned | Yes | NULL | FK `fakultas` (wajib untuk BEM_FAKULTAS) |
| `prodi_id` | bigint unsigned | Yes | NULL | FK `prodis` (wajib untuk HIMA_PRODI) |
| `nomor_urut` | int | No | - | Nomor urut paslon pada kertas suara |
| `nama_paslon` | varchar(255) | No | - | Nama Ketua & Wakil Paslon |
| `foto` | varchar(255) | Yes | NULL | Path simpan foto paslon di storage public |
| `visi` | text | No | - | Visi kandidat |
| `misi` | text | No | - | Misi kandidat |
| `created_at` / `updated_at` | timestamp | Yes | NULL | Timestamps |

---

### 2.4 Tabel `kategoris`
- **Fungsi**: Definisi tingkatan/jenis kontestasi pemilihan (Presma, DPM, BEM Fakultas, HIMA Prodi).
- **Primary Key**: `id` (bigint unsigned, auto-increment)
- **Foreign Key**: Tidak ada.
- **Relasi**: `hasMany(Candidate)`, `hasMany(Vote)`, `hasMany(VoterParticipation)`.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | bigint unsigned | No | Auto-increment | Primary Key |
| `nama` | enum('PRESMA', 'DPM', 'BEM_FAKULTAS', 'HIMA_PRODI') | No | - | Nama jenis kategori pemilihan |
| `level` | varchar(255) | No | - | Scope tingkatan (`univ`, `fakultas`, `prodi`) |
| `created_at` / `updated_at` | timestamp | Yes | NULL | Timestamps |

---

### 2.5 Tabel `periodes`
- **Fungsi**: Menyimpan data siklus/periode pelaksanaan Pemira (misal Pemira 2026, Pemira 2027) beserta status lifecycle nya.
- **Primary Key**: `id` (bigint unsigned, auto-increment)
- **Foreign Key**: Tidak ada.
- **Relasi**: `hasMany(Candidate)`, `hasMany(Vote)`, `hasMany(VoterParticipation)`.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | bigint unsigned | No | Auto-increment | Primary Key |
| `nama` | varchar(255) | No | - | Nama Periode (misal: "Pemira 2026") |
| `status` | enum('DRAFT', 'OPEN', 'CLOSE', 'FINALIZE', 'PUBLISHED') | No | `'DRAFT'` | Status siklus pemilihan |
| `start_date` | date | No | - | Tanggal mulai |
| `end_date` | date | No | - | Tanggal selesai |
| `created_at` / `updated_at` | timestamp | Yes | NULL | Timestamps |

---

### 2.6 Tabel `voter_participations`
- **Fungsi**: Log audit keamanan untuk mencatat bahwa seorang pemilih (`voter_id`) telah menggunakan hak suaranya pada `periode_id` dan `kategori_id` tertentu. **Tidak mencatat kandidat mana yang dipilih**.
- **Primary Key**: `id` (bigint unsigned, auto-increment)
- **Foreign Keys**:
  - `voter_id` -> `voters(id)` (ON DELETE CASCADE)
  - `periode_id` -> `periodes(id)` (ON DELETE CASCADE)
  - `kategori_id` -> `kategoris(id)` (ON DELETE CASCADE, nullable)
- **Unique Constraint Index**: `voter_periode_kategori_unique` pada `(voter_id, periode_id, kategori_id)`
- **Relasi**: `belongsTo(Voter)`, `belongsTo(Periode)`, `belongsTo(Kategori)`.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | bigint unsigned | No | Auto-increment | Primary Key |
| `voter_id` | bigint unsigned | No | - | Foreign Key ke `voters` |
| `periode_id` | bigint unsigned | No | - | Foreign Key ke `periodes` |
| `kategori_id` | bigint unsigned | Yes | NULL | Foreign Key ke `kategoris` |
| `waktu_memilih` | timestamp | No | - | Waktu pencoblosan dilakukan |
| `created_at` / `updated_at` | timestamp | Yes | NULL | Timestamps |

---

### 2.7 Tabel `votes`
- **Fungsi**: Kotak suara anonim (*ballot box*). Menampung perolehan suara per kandidat, periode, dan kategori.
- **Primary Key**: `id` (bigint unsigned, auto-increment)
- **Foreign Keys**:
  - `candidate_id` -> `candidates(id)` (ON DELETE CASCADE)
  - `periode_id` -> `periodes(id)` (ON DELETE CASCADE)
  - `kategori_id` -> `kategoris(id)` (ON DELETE CASCADE)
- **Relasi**: `belongsTo(Candidate)`, `belongsTo(Periode)`, `belongsTo(Kategori)`.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | bigint unsigned | No | Auto-increment | Primary Key |
| `candidate_id` | bigint unsigned | No | - | Foreign Key ke `candidates` |
| `periode_id` | bigint unsigned | No | - | Foreign Key ke `periodes` |
| `kategori_id` | bigint unsigned | No | - | Foreign Key ke `kategoris` |
| `created_at` / `updated_at` | timestamp | Yes | NULL | Timestamps |

---

### 2.8 Tabel `fakultas`
- **Fungsi**: Data master unit akademik tingkat fakultas di lingkungan universitas.
- **Primary Key**: `id` (bigint unsigned, auto-increment)
- **Foreign Key**: Tidak ada.
- **Relasi**: `hasMany(Prodi)`, `hasMany(Candidate)`.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | bigint unsigned | No | Auto-increment | Primary Key |
| `nama_fakultas` | varchar(255) | No | - | Nama Fakultas (misal: "Fakultas Teknik") |
| `created_at` / `updated_at` | timestamp | Yes | NULL | Timestamps |

---

### 2.9 Tabel `prodis`
- **Fungsi**: Data master program studi di bawah bungan fakultas.
- **Primary Key**: `id` (bigint unsigned, auto-increment)
- **Foreign Key**: `fakultas_id` -> `fakultas(id)` (ON DELETE CASCADE)
- **Relasi**: `belongsTo(Fakultas)`, `hasMany(Voter)`, `hasMany(Candidate)`.

| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
|---|---|---|---|---|
| `id` | bigint unsigned | No | Auto-increment | Primary Key |
| `fakultas_id` | bigint unsigned | No | - | Foreign Key ke `fakultas` |
| `nama_prodi` | varchar(255) | No | - | Nama Program Studi (misal: "Informatika") |
| `created_at` / `updated_at` | timestamp | Yes | NULL | Timestamps |

---

## 3. Entity Relationship Diagram (ERD)

Diagram berikut menggambarkan seluruh struktur tabel dan relasi antar entitas dalam database E-Coblos:

```mermaid
erDiagram
    fakultas ||--|{ prodis : "memiliki"
    prodis ||--|{ voters : "memiliki"
    
    voters ||--o| users : "dipromosikan menjadi"
    voters ||--|{ voter_participations : "mencatat hak suara"
    
    periodes ||--|{ candidates : "dikompetisikan pada"
    periodes ||--|{ votes : "terikat pada"
    periodes ||--|{ voter_participations : "terikat pada"
    
    kategoris ||--|{ candidates : "mengelompokkan"
    kategoris ||--|{ votes : "mengelompokkan"
    kategoris ||--|{ voter_participations : "mengelompokkan"
    
    fakultas ||--o{ candidates : "scope fakultas"
    prodis ||--o{ candidates : "scope prodi"
    
    candidates ||--|{ votes : "menerima suara"

    users {
        bigint id PK
        bigint voter_id FK "unique, nullable"
        string name
        string email "unique"
        string password
        string role "super_admin, admin_kpu, saksi"
    }

    voters {
        bigint id PK
        string nim "unique"
        string password
        string nama
        string email "unique, nullable"
        bigint prodi_id FK
        boolean is_active
    }

    fakultas {
        bigint id PK
        string nama_fakultas
    }

    prodis {
        bigint id PK
        bigint fakultas_id FK
        string nama_prodi
    }

    kategoris {
        bigint id PK
        enum nama "PRESMA, DPM, BEM_FAKULTAS, HIMA_PRODI"
        string level "univ, fakultas, prodi"
    }

    periodes {
        bigint id PK
        string nama "misal: Pemira 2026"
        enum status "DRAFT, OPEN, CLOSE, FINALIZE, PUBLISHED"
        date start_date
        date end_date
    }

    candidates {
        bigint id PK
        bigint kategori_id FK
        bigint periode_id FK
        bigint fakultas_id FK "nullable"
        bigint prodi_id FK "nullable"
        int nomor_urut
        string nama_paslon
        string foto "nullable"
        text visi
        text misi
    }

    voter_participations {
        bigint id PK
        bigint voter_id FK
        bigint periode_id FK
        bigint kategori_id FK "nullable"
        timestamp waktu_memilih
    }

    votes {
        bigint id PK
        bigint candidate_id FK
        bigint periode_id FK
        bigint kategori_id FK
    }
```

---

## 4. Analisis Multi-Periode Pemira

### 4.1 Apakah Desain Sekarang Sudah Mendukung Multi-Periode?
**YA, SEBAGIAN BESAR SUDAH MENDUKUNG DI TINGKAT SKEMA DATABASE CORE.**

**Bukti Pendukung:**
1. **Pemisahan Kandidat**: Tabel `candidates` terikat pada `periode_id`. Paslon untuk Pemira 2026 dan Pemira 2027 dapat berdampingan di database tanpa konflik.
2. **Pemisahan Suara**: Tabel `votes` menyimpan `periode_id`, sehingga suara dari Pemira 2026 tidak akan tercampur dengan Pemira 2027.
3. **Mekanisme Hak Suara Berulang**: Unique constraint pada `voter_participations` didasarkan pada kombinasi `(voter_id, periode_id, kategori_id)`. Artinya, mahasiswa dengan `voter_id` yang sama dapat memberikan suara di Pemira 2026, lalu memberikan suara kembali di Pemira 2027 pada periode yang berbeda secara sah.

---

### 4.2 Bagian yang Perlu Diperbaiki & Celah Risiko Desain Lama

Meskipun skema database dasar sudah memiliki `periode_id`, terdapat beberapa celah struktural dan aplikasi yang berpotensi menimbulkan kendala saat dipakai berulang kali (*multi-periode*):

#### A. Risiko Multiple Active Periods (Tanpa Single Active Constraint)
- **Masalah**: Kolom `status` disimpan per baris di tabel `periodes`. Jika Admin KPU secara tidak sengaja mengeset dua baris periode sekaligus menjadi `status = 'OPEN'`, query di `VotingController` (`whereHas('periode', fn($q) => $q->where('status', 'OPEN'))`) akan menampilkan kandidat dari dua periode Pemira secara bersamaan di bilik suara!
- **Mitigasi Landing Page**: `LandingController` memilih tepat satu periode untuk konteks publik dengan prioritas status siklus dan `id` terbaru sebagai tie-breaker. Ini mencegah landing page menampilkan gabungan beberapa periode, tetapi belum menjadi constraint database untuk mencegah dua periode `OPEN`.
- **Rekomendasi Lanjutan**: Tambahkan middleware, validasi pada pengelolaan periode, database trigger, atau sistem `active_periode_id` agar **hanya boleh ada 1 periode yang berstatus `OPEN` pada satu waktu**.

#### B. DPT Global Tanpa Enrolment per Periode (*Permanent Voter vs Period DPT*)
- **Masalah**: Tabel `voters` bersifat global. Tidak ada entitas pencatat status DPT per periode (misal `periode_voter`). 
- **Risiko**: Mahasiswa angkatan lama yang sudah lulus (alumni) di tahun 2026 akan tetap tersimpan di tabel `voters` sebagai `is_active = true`. Ketika Pemira 2027 dilaksanakan, alumni ini masih bisa login dan mencoblos kecuali jika admin menghapus/menonaktifkannya secara manual satu per satu.
- **Rekomendasi Perbaikan**: Buat tabel pivot `periode_voter (periode_id, voter_id, status_dpt)` atau filter berbasis tahun angkatan/status verifikasi DPT per periode.

#### C. Hardcoded Kategori Enum & Controller Constants
- **Masalah**: 
  1. Tabel `kategoris` menggunakan `enum('PRESMA', 'DPM', 'BEM_FAKULTAS', 'HIMA_PRODI')`.
  2. `VotingController.php` memiliki `private const BALLOTS` yang ter-hardcode di kode PHP.
- **Risiko**: Jika pada Pemira 2027 KPU menambah kategori baru (misal *Dewan Legislatif Mahasiswa / DLM* atau *UKM*), atau jika sebuah fakultas tidak mengadakan pemilihan BEMF pada periode tersebut, controller dan enum database lama akan membatasi fleksibilitas multi-periode.
- **Rekomendasi Perbaikan**: Ubah struktur kategori agar dinamis per periode (misal `periode_kategori` pivot atau relasi fleksibel).

#### D. Agregasi Dashboard Admin Masih Akumulatif Global
- **Masalah**: Pada `DashboardController.php`, query total voter, total votes, dan partisipasi dihitung secara global (`Vote::count()`, `Voter::count()`).
- **Risiko**: Saat Pemira 2027 berjalan, dashboard admin akan menampilkan akumulasi gabungan suara Pemira 2026 + Pemira 2027.
- **Rekomendasi Perbaikan**: Tambahkan filter `periode_id` pada Dashboard Admin agar data statistik terisolasi per periode yang dipilih.

---

## 5. Ringkasan Rekomendasi Tahap Berikutnya

1. **Implementasi Scoping Periode Aktif**: Memastikan seluruh kueri publik, bilik suara, dan dashboard admin terisolasi penuh oleh `periode_id` yang aktif.
2. **Refactoring Public Website**: Menyesuaikan Landing Page (`Welcome.jsx`) agar dapat mengambil data periode aktif dan paslon secara dinamis tanpa login.
3. **Mekanisme Verifikasi DPT per Periode**: Menyiapkan filter status DPT per periode sebelum pembukaan bilik suara.

## Related Documents

- [[02-Database]]
- [[02.1-Migration-Analysis.md]]
- [[07-Seed-Data]]
- [[09-Security-ERD]]
- [[10-Security-Migration-Plan]]
- [[16-DPT-Design]]
- [[18-Identity-DPT-Architecture]]
- [[00-Overview]]

