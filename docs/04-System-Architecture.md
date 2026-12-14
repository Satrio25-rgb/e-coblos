# System Architecture E-Coblos

## 1. Overview Arsitektur

E-Coblos dikembangkan menggunakan arsitektur web modern berbasis **Laravel 10** sebagai backend RESTful/Server-side rendering engine, **Inertia.js** sebagai jembatan (bridge) komunikasi tanpa reload, dan **React 18** sebagai frontend UI layer.

Sistem ini dirancang dengan prinsip **Secret Ballot** (Kerahasiaan Suara) dan **Multi-Guard Authentication**, memisahkan akses untuk pemilih (mahasiswa) dan panitia (admin/saksi).

```mermaid
graph TD
    Client[Browser / Client Device] -->|Inertia AJAX Requests| Middleware[Laravel Middleware & Dual Guard Auth]
    
    subgraph Backend [Laravel 10 Framework]
        Middleware -->|auth:voter| VoterControllers[Voter Controllers: VotingController, PemilihanController]
        Middleware -->|auth:web| AdminControllers[Admin Controllers: CandidateController, VoterManagementController, DashboardController]
        Middleware -->|guest| PublicControllers[Public Controllers: Landing Page]
        
        VoterControllers --> Eloquent[Eloquent ORM & Query Builder]
        AdminControllers --> Eloquent
        PublicControllers --> Eloquent
    end
    
    subgraph Database [MySQL Database Engine]
        Eloquent -->|Atomic Transactions & LockForUpdate| DB[(MySQL Database: e_coblos_v2)]
    end
    
    subgraph SecretBallot [Prinsip Kerahasiaan Suara]
        DB -->|Log Hak Suara| VoterPart[(voter_participations)]
        DB -->|Kotak Suara Anonim| Votes[(votes)]
    end
```

---

## 2. Frontend Architecture (React + Inertia.js)

Frontend E-Coblos dibangun menggunakan React 18 yang dikompilasi menggunakan Vite. Inertia.js bertindak sebagai adapter yang memungkinkan pembuatan Single Page Application (SPA) berbasis komponen React tanpa perlu membangun REST API terpisah secara berlebihan.

### Komponen Frontend Utama
- **Layouts**:
  - `AuthenticatedLayout`: Layout dashboard pemilih / voter.
  - `AdminLayout`: Layout sidebar & navbar untuk area kerja panitia admin KPU.
  - `GuestLayout`: Layout halaman autentikasi (login pemilih & admin).
  - `PublicLayout`: Layout landing page publik untuk visitor.
- **Pages**:
  - `Welcome.jsx`: Landing page publik (visi misi paslon, periode aktif, jadwal).
  - `Voting/Index.jsx`: Halaman bilik suara elektronik (surat suara per kategori).
  - `Dashboard.jsx`: Dashboard status partisipasi pemilih.
  - `Admin/Dashboard.jsx`: Dashboard statistik real-time panitia.
  - `Admin/Candidates/*`: Pengelolaan data paslon & foto.
  - `Admin/Voters/*`: Pengelolaan DPT & import CSV.
  - `Admin/Users/*`: Pengelolaan akun panitia & peran.

---

## 3. Backend Architecture (Laravel 10)

Backend menangani logika bisnis, validasi tingkat eligibilitas pemilih, manajemen periode pemilihan, dan keamanan transaksi suara.

### Layer Komponen Backend
1. **Routing & Middleware**:
   - `web.php` & `auth.php`: Definisi rute publik, voter, dan admin.
   - `auth:voter`: Middleware proteksi area pemilih.
   - `auth:web`: Middleware proteksi area admin.
   - `super_admin`: Middleware proteksi fitur sensitif (manajemen user & DPT).
2. **Controller Layer**:
   - `VotingController`: Menangani penampilan surat suara berdasarkan cakupan akademik (Universitas, Fakultas, Prodi) dan eksekusi transaksi pencoblosan (`store`).
   - `PemilihanController`: Controller legacy/fallback pencoblosan per kategori tunggal.
   - `Admin\CandidateController`: CRUD kandidat, pengunggahan foto paslon ke storage.
   - `Admin\VoterManagementController`: CRUD DPT, registrasi massal via CSV, promosi akun ke Panitia KPU/Saksi.
   - `Admin\UserManagementController`: Pengelolaan role pengguna admin (`super_admin`, `admin_kpu`, `saksi`).
   - `Admin\DashboardController`: Rekapitulasi suara dan partisipasi.
3. **Data Model Layer (Eloquent ORM)**:
   - `User`, `Voter`, `Candidate`, `Periode`, `Kategori`, `Fakultas`, `Prodi`, `Vote`, `VoterParticipation`.

---

## 4. Authentication Architecture (Dual-Guard)

Sistem menggunakan **Multi-Guard Authentication** di Laravel untuk memisahkan secara penuh identitas dan kredensial Pemilih (Mahasiswa) dengan Panitia (Admin/Saksi).

```mermaid
graph TD
    subgraph LoginFlow [Alur Login Dual-Guard]
        Request[Incoming Login Request] --> Choice{Tipe Pengguna?}
        
        Choice -->|Mahasiswa / Voter| VoterGuard[Guard: voter]
        Choice -->|Panitia / Admin| AdminGuard[Guard: web]
        
        VoterGuard -->|Cek NIM & Password| VotersTable[(Tabel: voters)]
        VotersTable -->|Sukses| VoterSession[Session Voter Authenticated]
        
        AdminGuard -->|Cek Email & Password| UsersTable[(Tabel: users)]
        UsersTable -->|Sukses| AdminSession[Session Admin Authenticated]
        
        AdminSession --> RoleCheck{Cek Role User}
        RoleCheck -->|super_admin| FullAccess[Akses Penuh + Manajemen User/DPT]
        RoleCheck -->|admin_kpu| KpuAccess[Akses Operasional Pemira & Candidate]
        RoleCheck -->|saksi| ReadOnlyAccess[Akses Monitoring & Hasil Suara]
    end
```

### Penjelasan Guard:
- **Guard `voter`**:
  - Model: `App\Models\Voter`
  - Identifier Login: `nim`
  - Tabel Database: `voters`
- **Guard `web`**:
  - Model: `App\Models\User`
  - Identifier Login: `email`
  - Tabel Database: `users`
  - Kolom `role`: `super_admin`, `admin_kpu`, `saksi`
- **Relasi Khusus (Promosi Panitia)**:
  Seorang pemilih dapat dipromosikan menjadi Panitia KPU atau Saksi. Dalam hal ini, record `users` akan dibuat dengan merujuk foreign key `voter_id` ke record `voters` yang bersangkutan.

---

## 5. Security & Transaction Architecture (Secret Ballot)

Salah satu aspek terpenting dari E-Coblos adalah pemisahan antara identitas pemilih dengan pilihan paslon untuk menjamin azas **LUBER JURDIL (Langsung, Umum, Bebas, Rahasia, Jujur, dan Adil)**.

```mermaid
sequenceDiagram
    autonumber
    actor Pemilih as Mahasiswa (Voter)
    participant Controller as VotingController
    participant DB as MySQL Database Engine
    participant PartTable as voter_participations
    participant VoteTable as votes

    Pemilih->>Controller: Submit Pilihan Paslon (selections)
    Controller->>DB: DB::beginTransaction()
    Controller->>DB: Query Candidate WITH lockForUpdate()
    
    Controller->>PartTable: Check Existing Participation (voter_id, periode_id, kategori_id)
    alt Sudah Pernah Memilih
        PartTable-->>Controller: Record Exists
        Controller-->>Pemilih: Throw Exception ("Hak suara sudah digunakan")
        Controller->>DB: DB::rollBack()
    else Belum Memilih
        Controller->>VoteTable: INSERT INTO votes (candidate_id, periode_id, kategori_id)
        Note over VoteTable: Tanpa voter_id! Suara 100% anonim
        Controller->>PartTable: INSERT INTO voter_participations (voter_id, periode_id, kategori_id, waktu_memilih)
        Note over PartTable: Mencatat log bahwa voter telah menggunakan hak suara
        Controller->>DB: DB::commit()
        Controller-->>Pemilih: Sukses ("Suara Anda Berhasil Direkam")
    end
```

### Fitur Keamanan Database & Transaksi:
1. **Penerapan Row-Level Locking (`lockForUpdate()`)**: Mencegah race condition ketika pemilih melakukan klik cepat berkali-kali atau mengirim permintaan paralel simultan.
2. **Penerapan Unique Composite Index**: Index unik `(voter_id, periode_id, kategori_id)` pada tabel `voter_participations` bertindak sebagai pertahanan terakhir di tingkat database jika terjadi duplikasi request.
3. **Pemisahan Data Suara**: Tabel `votes` **TIDAK memiliki kolom `voter_id`**. Tidak ada cara teknis di database untuk menghubungkan kembali baris suara di `votes` dengan identitas pemilih di `voters`.

---

## 6. Diagram Arsitektur Keseluruhan (System Sitemap & Layers)

```mermaid
graph LR
    subgraph ClientLayer [Presentation Layer]
        VP[Visitor Pages / Public Web]
        VR[Voter Bilik Suara]
        AP[Admin Control Panel]
    end

    subgraph ServiceLayer [Application Layer]
        AuthSvc[Auth Service: Dual Guard]
        VoteSvc[Voting & Eligibility Service]
        CandSvc[Candidate Management Service]
        VoterSvc[DPT & CSV Import Service]
    end

    subgraph PersistenceLayer [Data Layer]
        UserMod[User Model]
        VoterMod[Voter Model]
        CandMod[Candidate Model]
        PeriodMod[Periode Model]
        VoteMod[Vote & Participation Model]
    end

    VP --> AuthSvc
    VR --> VoteSvc
    AP --> CandSvc
    AP --> VoterSvc

    AuthSvc --> UserMod
    AuthSvc --> VoterMod
    VoteSvc --> VoteMod
    VoteSvc --> PeriodMod
    CandSvc --> CandMod
    VoterSvc --> VoterMod
```

## Related Documents

- [[03-System-Flow.md]]
- [[06-Database-Design]]
- [[08-Security-Design]]
- [[11-RBAC-Implementation]]
- [[13-Authentication-Architecture]]
- [[14-System-Scalability-Plan]]
- [[21-UI-Architecture]]
- [[00-Overview]]

