# Security Design E-Coblos

> [!INFO]
> Dokumen ini adalah hasil audit keamanan database dan controller E-Coblos pada 23 September 2026. Audit bersifat read-only; tidak ada kode atau migration yang diubah.

## Tujuan

Security design E-Coblos bertujuan menjamin pemira berjalan sesuai asas LUBER JURDIL:

- Langsung
- Umum
- Bebas
- Rahasia
- Jujur
- Adil

Sistem memisahkan identitas pemilih dari isi suara. Identitas dan status partisipasi disimpan pada `voters` serta `voter_participations`, sedangkan pilihan kandidat disimpan anonim pada `votes`.

## 1. Ringkasan Desain Sistem

### Tujuan sistem

E-Coblos adalah platform e-voting berbasis Laravel, React, dan Inertia untuk:

- Menyediakan pemilihan elektronik.
- Mengelola periode, kandidat, kategori, voter, dan hasil voting.
- Mencegah voter memberikan suara lebih dari satu kali pada kombinasi periode dan kategori.
- Mendukung penyimpanan beberapa periode tanpa menghapus data periode lama.

### Role pengguna

- **Voter**: login menggunakan NIM, melihat surat suara sesuai cakupan akademik, dan memberikan suara.
- **Super Admin**: mengelola akun panitia dan DPT/voter.
- **Admin KPU**: secara desain mengelola operasional kandidat dan pemira.
- **Saksi**: secara desain memantau hasil dan partisipasi.
- **Visitor**: melihat landing page, periode publik, kandidat, visi, dan misi tanpa login.

Guard aktual memisahkan `web` untuk akun admin dan `voter` untuk akun mahasiswa.

### Alur pemilihan

1. Voter login menggunakan NIM dan password.
2. `VotingController` mengambil kandidat dari periode berstatus `OPEN`.
3. Kandidat disaring berdasarkan cakupan universitas, fakultas, dan program studi.
4. Voter memilih satu kandidat pada setiap kategori yang tersedia.
5. Server memvalidasi status periode, eligibilitas voter, keunikan kategori, dan status partisipasi.
6. Transaksi membuat record anonim pada `votes` dan record partisipasi pada `voter_participations`.
7. Unique constraint pada `(voter_id, periode_id, kategori_id)` menjadi perlindungan database terhadap voting ganda.

### Aturan periode

Status periode mengikuti lifecycle berikut:

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> OPEN
    OPEN --> CLOSE
    CLOSE --> FINALIZE
    FINALIZE --> PUBLISHED
    PUBLISHED --> [*]
```

- `DRAFT`: persiapan.
- `OPEN`: voting sedang berjalan.
- `CLOSE`: voting selesai dan dikunci secara bisnis.
- `FINALIZE`: rekapitulasi final.
- `PUBLISHED`: hasil diumumkan.

Database belum memiliki constraint yang memastikan hanya satu periode `OPEN`. `VotingController` juga mengambil semua kandidat dari semua periode `OPEN`, sehingga lebih dari satu periode `OPEN` dapat mencampur surat suara.

### Hubungan tabel

```mermaid
erDiagram
    USERS }o--|| VOTERS : "opsional melalui voter_id"
    PRODIS ||--o{ VOTERS : memiliki
    PERIODES ||--o{ CANDIDATES : memiliki
    KATEGORIS ||--o{ CANDIDATES : mengelompokkan
    FAKULTAS ||--o{ PRODIS : memiliki
    FAKULTAS ||--o{ CANDIDATES : membatasi
    PRODIS ||--o{ CANDIDATES : membatasi
    VOTERS ||--o{ VOTER_PARTICIPATIONS : mencatat
    PERIODES ||--o{ VOTER_PARTICIPATIONS : membatasi
    KATEGORIS ||--o{ VOTER_PARTICIPATIONS : membatasi
    CANDIDATES ||--o{ VOTES : menerima
    PERIODES ||--o{ VOTES : membatasi
    KATEGORIS ||--o{ VOTES : mengelompokkan
```

## 2. Audit Database Aktual

### 2.1 Migration dan schema

Schema aktif telah menjalankan migration dasar dan migration tambahan berikut:

- `users`: primary key `id`, unique `email`, timestamp, lalu tambahan nullable unique `voter_id` dan `role`.
- `voters`: primary key `id`, unique `nim`, nullable unique `email`, foreign key `prodi_id` dengan cascade delete, `is_active`, timestamp.
- `votes`: primary key `id`, foreign key `candidate_id`, `periode_id`, dan `kategori_id` dengan cascade delete, timestamp. Tidak ada `voter_id`.
- `voter_participations`: primary key `id`, foreign key `voter_id`, `periode_id`, dan nullable `kategori_id` dengan cascade delete, `waktu_memilih`, timestamp. Memiliki unique composite index `voter_periode_kategori_unique`.
- `periodes`: primary key `id`, `nama`, enum status `DRAFT`, `OPEN`, `CLOSE`, `FINALIZE`, `PUBLISHED`, `start_date`, `end_date`, timestamp.

Migration dasar `users` dan `voter_participations` awalnya belum memuat seluruh field yang dipakai model/controller, tetapi migration tambahan telah menambahkannya. Audit schema aktif harus selalu mempertimbangkan seluruh migration yang berstatus `Ran`, bukan hanya migration create table.

### 2.2 Model Laravel

- `User`: `fillable` mencakup `voter_id`, `name`, `email`, `password`, `role`; `hidden` menyembunyikan password dan remember token; cast `email_verified_at` ke datetime dan password ke hashed; relasi `belongsTo(Voter)`.
- `Voter`: `fillable` mencakup NIM, nama, email, password, prodi, dan status aktif; password dan remember token hidden; relasi `belongsTo(Prodi)` dan `hasOne(User)`.
- `Vote`: `fillable` hanya field ballot; relasi `belongsTo(Candidate)`, `Periode`, dan `Kategori`.
- `VoterParticipation`: `fillable` mencakup voter, periode, kategori, dan waktu; relasi `belongsTo(Voter)` dan `Periode`. Relasi `Kategori` belum didefinisikan walaupun foreign key dan field tersebut ada.
- `Periode`: `fillable` mencakup nama, status, tanggal mulai, dan tanggal selesai; belum mendefinisikan relasi ke kandidat, vote, atau partisipasi; belum memiliki cast tanggal/status.

Relasi model belum sepenuhnya simetris dengan foreign key database. Ini tidak selalu mematahkan query saat ini, tetapi meningkatkan risiko query ad hoc yang tidak konsisten.

### 2.3 Controller dan hak akses

- `AuthenticatedSessionController`: autentikasi voter melalui guard `voter`, rate limit 5 percobaan berdasarkan NIM dan IP, regenerasi session setelah login.
- `Admin\AuthController`: autentikasi admin melalui guard `web`, validasi email/password, regenerasi session. Tidak terlihat rate limiter khusus pada login admin.
- `VotingController`: controller voting aktif. Menggunakan transaksi dan `lockForUpdate`, memvalidasi kandidat, status `OPEN`, eligibilitas, dan partisipasi.
- `PemilihanController`: controller legacy dengan jalur voting alternatif. Tidak digunakan oleh route aktif, tetapi masih berisi operasi insert vote dan partisipasi.
- `Admin\CandidateController`: admin yang lolos `auth:web` dapat melihat, membuat, mengubah, dan menghapus kandidat. Tidak ada pembatasan role KPU/saksi pada route resource.
- `Admin\DashboardController`: dapat membaca agregat global voter, kandidat, suara, dan partisipasi. Query belum di-scope ke periode tertentu.
- `Admin\UserManagementController`: route dibatasi `auth:web` dan `super_admin`; mengelola voter, role, password, dan akun admin.
- `Admin\VoterManagementController`: route dibatasi `auth:web` dan `super_admin`; mengelola DPT, import CSV, promosi, demosi, dan reset password.

## 3. Kondisi Saat Ini

| Tabel | Kondisi | Masalah |
|---|---|---|
| `users` | PK, unique email, unique nullable `voter_id`, role, password hash melalui model | Belum ada audit perubahan akun/role; login admin belum memiliki throttling khusus yang terlihat; role protection belum diterapkan pada semua route admin |
| `voters` | PK, unique NIM/email, FK prodi, status aktif, password hash | Tidak ada enrolment/DPT per periode; voter aktif global dapat tetap login pada periode berikutnya tanpa status DPT periode |
| `votes` | PK, FK kandidat/periode/kategori, tanpa `voter_id`, timestamp | Tidak ada unique atau hash integrity; record dapat terhapus secara cascading jika kandidat/periode/kategori dihapus; tidak ada immutable/audit trail |
| `voter_participations` | PK, FK voter/periode/kategori, timestamp, unique composite | Proteksi double voting sudah kuat di level database; belum ada audit metadata request/device; kolom kategori nullable sehingga record dengan kategori null perlu diawasi |
| `periodes` | PK, enum lifecycle, tanggal, timestamp | Tidak ada unique/single-active constraint; tidak ada proteksi perubahan status/tanggal saat `OPEN`; belum ada audit perubahan lifecycle |

## 4. Risiko Keamanan

### Tinggi

- **Belum ada audit log**: perubahan kandidat, voter, role, periode, dan operasi administratif tidak meninggalkan histori actor, waktu, aksi, atau nilai sebelum/sesudah.
- **Perlindungan role tidak lengkap**: route CRUD kandidat hanya memakai `auth:web` dan `verified`. Admin KPU, saksi, atau role lain yang berhasil login berpotensi mengakses operasi kandidat yang seharusnya dibatasi.
- **Vote dapat terhapus secara tidak langsung**: foreign key pada `votes` menggunakan `cascadeOnDelete`. Penghapusan kandidat atau periode juga menghapus suara terkait tanpa approval atau jejak audit.
- **Tidak ada period lock**: tidak ada kontrol yang mencegah kandidat, periode, atau data terkait diubah/dihapus ketika periode `OPEN`.
- **Potensi lebih dari satu periode aktif**: database tidak memaksa satu periode `OPEN`; query voting aktif dapat menggabungkan kandidat dari beberapa periode terbuka.

### Sedang

- **Dashboard bersifat global**: agregat `Vote`, `VoterParticipation`, `Candidate`, dan `Voter` tidak dipisahkan berdasarkan periode sehingga laporan multi-periode dapat tercampur.
- **Tidak ada login history**: keberhasilan, kegagalan, logout, lockout, dan perubahan password tidak memiliki histori permanen.
- **Password reset admin/voter menggunakan NIM dalam beberapa alur**: reset ke NIM merupakan kredensial yang mudah ditebak dan sebaiknya hanya sementara dengan kewajiban mengganti password.
- **Controller legacy masih tersedia**: `PemilihanController` menyimpan jalur voting kedua yang dapat menimbulkan aturan berbeda jika kelak didaftarkan kembali ke route.
- **Relasi model belum lengkap**: `VoterParticipation` belum memiliki relasi `kategori`, dan `Periode` belum memiliki relasi koleksi; ini memudahkan query yang melewati scoping periode.
- **Tidak ada histori perubahan kandidat**: admin dapat mengubah visi, misi, foto, kategori, periode, atau nomor urut tanpa rekam versi.

### Rendah atau belum terbukti

- **Secret ballot database**: saat ini baik secara struktur karena `votes` tidak memiliki `voter_id`; korelasi waktu dan metadata aplikasi tetap perlu dikendalikan oleh kebijakan audit.
- **SQL injection**: query yang diaudit memakai Eloquent dan validation; tidak ditemukan raw query berbahaya pada jalur ini.
- **CSRF**: route web memakai middleware CSRF standar Laravel.

## 5. Evaluasi Kontrol Keamanan

| Kontrol | Status | Penilaian |
|---|---|---|
| Audit log | Belum ada | Tidak ditemukan tabel atau implementasi audit activity |
| Login history | Belum ada | Tidak ditemukan tabel atau pencatatan login |
| Role permission | Sebagian | Guard admin/voter terpisah dan super admin middleware ada, tetapi CRUD kandidat terlalu luas |
| Login NIM voter | Sebagian baik | Guard terpisah, password hash, session regeneration, dan rate limit tersedia |
| Login email admin | Sebagian | Guard terpisah dan session regeneration tersedia, tetapi throttling khusus belum terlihat |
| Anti double voting | Ada | Transaksi, row lock, pengecekan aplikasi, dan unique composite index tersedia |
| Vote integrity | Lemah | Tidak ada immutability, hash chain, approval, audit, atau proteksi penghapusan cascade |
| Period lock | Belum ada | Status `OPEN` belum mengunci perubahan data terkait |
| Multi-periode | Sebagian | FK `periode_id` memisahkan data, tetapi query voting/dashboard dan DPT belum selalu ter-scope |
| Secret ballot | Ada secara struktur | `votes` tidak menyimpan `voter_id`; identitas ada di tabel partisipasi terpisah |

## 6. Rekomendasi Perubahan

### WAJIB

1. **Tambahkan `audit_logs`**
   - Catat actor, role, aksi, entity, entity ID, waktu, IP, user agent, nilai sebelum, dan nilai sesudah.
   - Catat minimal login, logout, gagal login, perubahan role, reset password, CRUD kandidat, perubahan periode, import voter, dan operasi voting.

2. **Tambahkan `login_histories` atau event log autentikasi**
   - Pisahkan login voter dan admin.
   - Simpan status berhasil/gagal, alasan umum, IP, user agent, guard, dan waktu.
   - Jangan menyimpan password.

3. **Terapkan permission system**
   - Batasi kandidat dan periode untuk `admin_kpu`/`super_admin`.
   - Batasi hasil dan monitoring untuk `saksi` sesuai kebutuhan.
   - Pastikan voter tidak dapat mengakses route admin meskipun memiliki akun terkait.
   - Gunakan policy/gate selain middleware role kasar.

4. **Tegakkan single active period**
   - Validasi transisi status di service/controller.
   - Tolak periode kedua berstatus `OPEN`.
   - Scope semua query voting, landing, dashboard, dan hasil pada periode yang dipilih.

5. **Terapkan period lock**
   - Setelah `OPEN`, kandidat, kategori kontestasi, scope, dan tanggal tidak boleh diubah sembarangan.
   - Setelah `CLOSE`/`FINALIZE`, blok perubahan kandidat dan suara.
   - Perubahan khusus harus memakai workflow approval dan audit.

6. **Lindungi vote dari penghapusan**
   - Hindari penghapusan cascade terhadap data suara pada operasi admin biasa.
   - Gunakan soft delete atau mekanisme archive/retention sesuai kebutuhan audit.
   - Sediakan proses koreksi resmi tanpa mengedit record suara asli.

7. **Pertahankan dan uji unique voting constraint**
   - Pertahankan unique `(voter_id, periode_id, kategori_id)`.
   - Tambahkan test concurrency dan test foreign key kandidat-periode-kategori.
   - Pastikan kategori tidak nullable untuk record partisipasi voting yang sah, melalui aturan aplikasi atau desain berikutnya.

8. **Scope DPT per periode**
   - Tambahkan konsep enrolment/status DPT per periode pada tahap desain berikutnya.
   - Jangan mengandalkan `voters.is_active` global untuk semua periode.

### OPSIONAL

- Hash atau HMAC payload suara untuk mendeteksi perubahan record secara offline.
- Hash chain pada ballot batch untuk mendeteksi penghapusan atau penyisipan.
- Approval dua pihak untuk membuka/menutup periode dan publikasi hasil.
- Digital signature untuk export hasil final.
- Versioning kandidat dan periode.
- Enkripsi tambahan untuk data sensitif non-vote.
- Rekonsiliasi otomatis antara jumlah `votes` dan `voter_participations` per periode/kategori tanpa menghubungkan identitas ke pilihan.
- Backup immutable dan retention policy.

## 7. Threat Model

Ancaman utama:

- **Manipulasi data kandidat** oleh admin yang memiliki akses terlalu luas.
- **Perubahan atau penghapusan suara** melalui cascade delete atau akses database.
- **Penyalahgunaan akun admin** untuk mengubah role, kandidat, periode, atau voter.
- **Akun voter dicuri** karena password awal/reset berbasis NIM.
- **Double voting** melalui request paralel atau jalur controller voting yang berbeda.
- **Pencampuran periode** ketika lebih dari satu periode berstatus `OPEN` atau dashboard memakai agregasi global.
- **Kehilangan jejak forensik** karena belum ada audit log dan login history.

## 8. Security Control

| Fitur | Tujuan | Implementasi saat ini / target |
|---|---|---|
| Guard voter | Memisahkan autentikasi mahasiswa | Sudah ada guard `voter` dengan model `Voter` |
| Guard admin | Memisahkan autentikasi panitia | Sudah ada guard `web` dengan model `User` |
| Rate limit login voter | Mengurangi brute force NIM | Sudah ada pada `LoginRequest`; admin perlu kontrol sejenis |
| Audit Log | Mencatat seluruh aktivitas penting | Belum ada; wajib ditambahkan |
| Login History | Menelusuri login, gagal login, dan logout | Belum ada; wajib ditambahkan |
| Permission system | Membatasi aksi berdasarkan role | Middleware `super_admin` ada, policy/permission granular belum lengkap |
| Vote Integrity | Melindungi suara dari perubahan | Belum ada immutable record, approval, atau hash |
| Anti Double Voting | Mencegah voter memilih ulang | Sudah ada transaksi, lock, validasi, dan unique composite index |
| Period Lock | Mencegah perubahan saat pemira berjalan | Belum ada |
| Single Active Period | Mencegah dua pemira terbuka bersamaan | Belum ada constraint/validasi menyeluruh |
| Secret Ballot | Memisahkan identitas dari pilihan | Sudah diterapkan secara struktur karena `votes` tanpa `voter_id` |
| Multi-period scoping | Memisahkan statistik dan voting tiap periode | FK tersedia, tetapi dashboard dan sebagian query perlu scoping eksplisit |

## 9. Security Flow

```mermaid
flowchart TD
    Voter --> Vote
    Vote --> VoteIntegrity
    Admin --> AuditLog
    SA[Super Admin] --> Permission
    Permission --> AllSystem

    VoteIntegrity --> ParticipationCheck[Unique Voter-Periode-Kategori]
    VoteIntegrity --> AnonymousBallot[Votes tanpa voter_id]
    AuditLog --> ForensicReview[Review Aktivitas]
    Permission --> PeriodLock[Period Lock]
    Permission --> RoleScope[Role Scope]
```

## 10. Batasan Audit

- Dokumen `docs/03-System-Flow.md` dirujuk oleh `docs/00-Overview.md`, tetapi file tersebut tidak ditemukan di workspace saat audit. Kesimpulan alur menggunakan `docs/01-Requirement.md`, `docs/05-User-Flow.md`, `docs/06-Database-Design.md`, `docs/07-Seed-Data.md`, serta kode aktual.
- Audit ini tidak mengubah kode, migration, data, atau konfigurasi.
- Status keamanan yang disebut “ada” berarti ditemukan pada schema/controller yang diaudit, bukan berarti sudah memiliki cakupan test keamanan menyeluruh.

## Related Documents

- [[04-System-Architecture]]
- [[09-Security-ERD]]
- [[10-Security-Migration-Plan]]
- [[11-RBAC-Implementation]]
- [[13-Authentication-Architecture]]
- [[17-Voting-Security-Audit]]
- [[00-Overview]]

