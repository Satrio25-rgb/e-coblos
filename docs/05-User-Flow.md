# User Flow E-Coblos

Dokumen ini mendeskripsikan alur kerja pengguna (*User Flow*) untuk seluruh aktor dalam sistem E-Coblos: **Pengunjung (Visitor)**, **Pemilih (Voter / Mahasiswa)**, dan **Panitia (Admin KPU / Super Admin / Saksi)**.

---

## 1. Visitor Flow (Public Website Flow)

Visitor adalah pengakses umum (publik/mahasiswa sebelum login) yang mengunjungi portal E-Coblos.

```mermaid
flowchart TD
    Start([Visitor Membuka Portal E-Coblos]) --> Landing[Landing Page /]
    
    Landing --> ViewPeriod[Melihat Periode Pemira Aktif & Status Badge]
    Landing --> ViewSchedule[Melihat Jadwal & Countdown Pemilihan]
    Landing --> ViewCandidates[Melihat Galeri Kandidat & Paslon]
    
    ViewCandidates --> FilterCategory[Filter Kategori: PRESMA, DPM, BEMF, HIMA]
    FilterCategory --> DetailModal[Buka Detail Paslon: Foto, Nomor Urut, Visi, Misi]
    
    Landing --> CheckStatus{Status Periode Pemira?}
    CheckStatus -->|PUBLISHED| ViewResults[Melihat Rekapitulasi Quick Count / Hasil Suara]
    CheckStatus -->|OPEN| ClickLogin[Klik Tombol 'Login Pemilih']
    CheckStatus -->|DRAFT / CLOSE| ViewInfo[Melihat Pengumuman / Informasi KPU]
    
    ClickLogin --> RedirectAuth[Halaman Login Pemilih /login]
```

### Detail Tahapan Visitor:
1. **Landing Page (`/`)**: Menampilkan banner utama, periode aktif (contoh: "Pemira 2026"), status pemilihan (`OPEN`, `CLOSE`, `PUBLISHED`), serta hitung mundur (countdown).
2. **Galeri Paslon & Visi Misi**: Visitor dapat menjelajahi daftar paslon berdasarkan kategori kontestasi tanpa harus login terlebih dahulu.
3. **Informasi & Petunjuk**: Menampilkan tata cara pencoblosan digital, syarat pemilih, dan kontak panitia KPU.
4. **Hasil Suara (Jika Status `PUBLISHED`)**: Ketika KPU telah mempublikasikan hasil, visitor dapat melihat grafik perolehan suara secara transparan.

> [!NOTE]
> **Status Implementasi Public Landing Page (Tahap 1)**:
> Controller `app/Http/Controllers/Public/LandingController.php` memilih satu periode publik berdasarkan prioritas status siklus (`OPEN`, `PUBLISHED`, `FINALIZE`, lalu `CLOSE`) dan hanya mengambil kandidat dari periode tersebut. Daftar kategori dikirim langsung dari tabel `kategoris`, sehingga filter pada `resources/js/Pages/Welcome.jsx` tidak bergantung pada daftar kategori hardcoded. Frontend beserta komponen `CandidateCard.jsx` dan `PeriodBadge.jsx` telah aktif menyajikan galeri paslon interaktif dan status periode dari database.

---

## 2. Voter Flow (Mahasiswa / Pemilih)

Voter adalah mahasiswa aktif yang memiliki hak suara pada periode Pemira yang sedang berjalan (`OPEN`).

```mermaid
flowchart TD
    StartVoter([Mahasiswa Membuka /login]) --> InputCreds[Input NIM & Password]
    InputCreds --> SubmitLogin[Klik Login]
    
    SubmitLogin --> AuthCheck{Autentikasi Valid?}
    AuthCheck -->|Tidak| ErrLogin[Tampilkan Pesan Error / NIM Password Salah] --> InputCreds
    AuthCheck -->|Ya| CheckActive{Akun Active?}
    
    CheckActive -->|is_active = false| ErrInactive[Akun DPT Nonaktif, Hubungi KPU]
    CheckActive -->|is_active = true| RedirectDash[Redirect ke /dashboard]
    
    RedirectDash --> DashVoter[Dashboard Pemilih]
    DashVoter --> ViewProfile[Cek Identitas: Nama, NIM, Fakultas, Prodi]
    DashVoter --> ViewStatus[Cek Status Hak Suara per Kategori]
    
    DashVoter --> ClickVote[Klik Tombol 'Mulai Pemilihan / Vote']
    ClickVote --> VotingPage[Halaman Bilik Suara Elektronik /pemilihan]
    
    VotingPage --> LoadBallots[Load Surat Suara Berdasarkan Scope Akademik Pemilih]
    
    subgraph EligibilityCheck [Cakupan Surat Suara]
        LoadBallots --> Univ[Kategori PRESMA & DPM - Hak Semua Pemilih]
        LoadBallots --> Fac[Kategori BEM_FAKULTAS - Sesuai Fakultas Pemilih]
        LoadBallots --> Prodi[Kategori HIMA_PRODI - Sesuai Prodi Pemilih]
    end
    
    EligibilityCheck --> SelectCandidate[Pemilih Memilih Paslon per Surat Suara]
    SelectCandidate --> ConfirmModal[Klik Submit -> Tampil Modal Konfirmasi]
    
    ConfirmModal --> ConfirmAction{Konfirmasi Pilihan?}
    ConfirmAction -->|Batal| SelectCandidate
    ConfirmAction -->|Yakin| ProcessVote[Kirim Request POST /pemilihan/vote]
    
    ProcessVote --> DBCheck{Validasi Server & Prevent Double Vote}
    DBCheck -->|Gagal / Sudah Memilih| ShowErr[Pesan: Hak suara untuk kategori ini sudah digunakan]
    DBCheck -->|Sukses| ShowSuccess[Tampilkan Pesan Sukses & Resi Waktu Memilih]
    
    ShowSuccess --> UpdateDash[Status Kategori Berubah Menjadi 'Sudah Memilih']
    UpdateDash --> Logout[Selesai & Logout]
```

### Detail Tahapan Voter:
1. **Autentikasi Pemilih**: Login menggunakan NIM sebagai username dan password awal (yang dapat direset oleh panitia jika lupa).
2. **Dashboard Status Hak Suara**: Menampilkan ringkasan kategori apa saja yang menjadi hak pilih mahasiswa tersebut (misal: PRESMA, DPM, BEM Teknik, HIMA Informatika).
3. **Bilik Suara Digital (`/pemilihan`)**:
   - Menampilkan kartu paslon interaktif dengan nomor urut, foto, nama, dan tombol pilih.
   - Mengelompokkan surat suara sesuai jenjang akademik pemilih secara otomatis.
4. **Proses Pencoblosan (Atomic Submit)**:
   - Pemilih dapat memilih beberapa paslon untuk kategori yang berbeda dalam satu kali submit.
   - Sistem melakukan verifikasi eligibilitas dan memastikan belum ada partisipasi yang tercatat untuk kategori tersebut.
5. **Konfirmasi & Resi Digital**: Setelah berhasil, tombol pencoblosan dikunci dan sistem menampilkan resi digital waktu pencoblosan.

---

## 3. Admin Flow (Panitia KPU & Super Admin)

Admin adalah anggota panitia KPU atau Super Admin yang mengelola seluruh konfigurasi Pemira.

```mermaid
flowchart TD
    StartAdmin([Panitia Membuka /admin/login]) --> InputAdmin[Input Email & Password Admin]
    InputAdmin --> AuthAdmin{Autentikasi Guard web?}
    
    AuthAdmin -->|Gagal| ErrAdmin[Email / Password Admin Salah] --> InputAdmin
    AuthAdmin -->|Berhasil| AdminDash[Dashboard Admin /admin/dashboard]
    
    AdminDash --> RoleFilter{Role User?}
    
    subgraph SuperAdminOps [Fitur Super Admin]
        RoleFilter -->|super_admin| ManageUsers[Manajemen Panitia /admin/users]
        RoleFilter -->|super_admin| ManageVoters[Manajemen DPT & Import CSV /admin/voters]
        ManageVoters --> ImportCSV[Upload File CSV Data Mahasiswa]
        ManageVoters --> PromoteAdmin[Promosi Voter menjadi Admin KPU / Saksi]
        ManageVoters --> ResetPass[Reset Password Voter ke NIM]
    end
    
    subgraph KpuAdminOps [Fitur Admin KPU & Operasional]
        RoleFilter -->|admin_kpu / super_admin| ManagePeriod[Kelola Periode Pemira]
        ManagePeriod --> ChangeStatus[Ubah Status: DRAFT -> OPEN -> CLOSE -> FINALIZE -> PUBLISHED]
        
        RoleFilter -->|admin_kpu / super_admin| ManageCand[Kelola Candidates /admin/candidates]
        ManageCand --> AddCandidate[Tambah Paslon: Foto, Nomor Urut, Visi Misi, Periode, Kategori]
        ManageCand --> EditCandidate[Edit / Hapus Paslon]
    end
    
    subgraph SaksiOps [Fitur Saksi & Monitoring]
        RoleFilter -->|saksi / all| ViewAnalytics[Monitoring Turnout Partisipasi & Hasil Voting]
    end
```

### Siklus Status Periode Pemira (*Election Lifecycle*):

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Admin Membuat Periode Baru
    DRAFT --> OPEN: KPU Membuka Masa Pemilihan
    note right of OPEN: Pemilih dapat melakukan voting di Bilik Suara
    
    OPEN --> CLOSE: Waktu Voting Berakhir
    note right of CLOSE: Voting dikunci, tidak ada suara baru yang diterima
    
    CLOSE --> FINALIZE: Panitia & Saksi Melakukan Rekapitulasi & Verifikasi Suara
    FINALIZE --> PUBLISHED: Hasil Pemira Dipublikasikan ke Publik
    note right of PUBLISHED: Visitor & Pemilih dapat melihat grafik hasil akhir
    
    PUBLISHED --> [*]
```

---

## 4. End-to-End Voting Flow (Alur Pencoblosan Lengkap)

Berikut adalah diagram alur pencoblosan dari pemilih menekan tombol hingga suara tersimpan di database secara anonim.

```mermaid
sequenceDiagram
    autonumber
    actor Voter as Mahasiswa (Voter)
    participant UI as Inertia React Frontend
    participant Server as VotingController
    participant DB as MySQL DB (InnoDB)

    Voter->>UI: Klik 'Coblos' Paslon No. 1 & No. 2 (Beberapa Kategori)
    UI->>Voter: Tampilkan Modal Konfirmasi
    Voter->>UI: Klik 'Konfirmasi & Kirim Suara'
    UI->>Server: POST /pemilihan/vote (payload: selections[])
    
    Note over Server: Mulai Database Transaction DB::transaction()
    Server->>DB: Candidate::lockForUpdate()->whereIn('id', selections)
    
    loop Untuk Setiap Candidate Terpilih
        Server->>Server: Cek Status Periode Candidate (Wajib 'OPEN')
        Server->>Server: Cek Eligibilitas Pemilih (Univ / Fakultas / Prodi Match)
        
        Server->>DB: VoterParticipation::where(voter_id, periode_id, kategori_id)->lockForUpdate()
        
        alt Voter Participation Sudah Ada
            Server-->>UI: Return Validation Error ("Anda sudah memilih")
            Note over Server: DB Transaction Rollback
        else Belum Ada Participation
            Server->>DB: Vote::create(candidate_id, periode_id, kategori_id)
            Note over DB: Record Suara Anonim Tersimpan di 'votes'
            Server->>DB: VoterParticipation::create(voter_id, periode_id, kategori_id, waktu_memilih)
            Note over DB: Record Log Hak Suara Tersimpan di 'voter_participations'
        end
    end
    
    Note over Server: DB Transaction Commit
    Server-->>UI: Redirect to /pemilihan with Success Flash Message
    UI-->>Voter: Tampilkan Notifikasi Berhasil & Resi Digital Waktu Pemilihan
```

## Related Documents

- [[01-Requirement]]
- [[03-System-Flow.md]]
- [[13-Authentication-Architecture]]
- [[15-Pemira-Flow-Audit]]
- [[21-UI-Architecture]]
- [[00-Overview]]

