# Security Enhanced Database ERD

Dokumen ini mendefinisikan rancangan ERD E-Coblos setelah mempertimbangkan audit pada `docs/08-Security-Design.md` dan dokumentasi sistem sebelumnya. Dokumen ini hanya merupakan desain database. Migration, model, controller, policy, dan konfigurasi aplikasi belum diubah.

## 1. Prinsip Desain Keamanan

1. **Secret ballot tetap dipertahankan**: tabel `votes` tidak memiliki `voter_id` dan tidak memiliki foreign key langsung ke identitas pemilih.
2. **Partisipasi dipisahkan dari pilihan**: `voter_participations` hanya membuktikan bahwa hak suara pada periode dan kategori tertentu telah digunakan.
3. **Least privilege**: akses pengguna ditentukan oleh role dan permission, bukan hanya string role yang diperiksa secara longgar pada route.
4. **Akuntabilitas**: perubahan administratif, autentikasi, dan tindakan sensitif meninggalkan jejak audit.
5. **Period scoping**: kandidat, suara, partisipasi, approval, dan penguncian selalu dibatasi oleh `periode_id` jika tindakannya berkaitan dengan pemilihan.
6. **No destructive correction**: suara yang sudah masuk tidak diedit atau dihapus untuk koreksi biasa. Koreksi harus melalui proses resmi dan tercatat.

## 2. Audit ERD Lama

### 2.1 Relasi yang sudah ada

- `fakultas` memiliki banyak `prodis`.
- `prodis` memiliki banyak `voters`.
- `voters` dapat memiliki satu akun `users` melalui `users.voter_id` yang nullable dan unique. Relasi ini bersifat opsional karena akun admin dapat berasal dari voter yang dipromosikan.
- `periodes` memiliki banyak `candidates`, `votes`, dan `voter_participations`.
- `kategoris` mengelompokkan banyak `candidates`, `votes`, dan `voter_participations`.
- `fakultas` dan `prodis` membatasi scope kandidat melalui foreign key nullable pada `candidates`.
- `candidates` menerima banyak `votes`.
- `voters` memiliki banyak `voter_participations`.
- `voter_participations` menggunakan unique composite `(voter_id, periode_id, kategori_id)` untuk mencegah pemilih memakai hak yang sama dua kali.

### 2.2 Bagian yang sudah aman

- Password `users` dan `voters` disimpan sebagai hash melalui model Laravel.
- Email, NIM, dan relasi `users.voter_id` memiliki unique constraint sesuai desain lama.
- `votes` tidak menyimpan `voter_id`. Ini adalah kontrol utama secret ballot dan harus tetap dipertahankan.
- `voter_participations` memisahkan identitas pemilih dari isi suara.
- Transaksi, row lock, validasi eligibilitas, dan unique composite index telah dirancang untuk menangani voting paralel dan double voting.
- Foreign key `periode_id` pada kandidat, suara, dan partisipasi memisahkan data antarperiode.
- Guard `web` dan `voter` memisahkan autentikasi akun panitia dan mahasiswa.
- Foreign key akademik pada `prodis`, `voters`, dan scope kandidat mendukung pembatasan surat suara berdasarkan fakultas atau prodi.

### 2.3 Bagian yang perlu ditambahkan

- Tidak ada `audit_logs` untuk actor, aksi, modul, IP, user agent, dan perubahan sebelum/sesudah.
- Tidak ada `login_histories` untuk login berhasil/gagal, logout, atau pelacakan sesi.
- `users.role` masih berupa string tunggal. Belum ada role-permission granular dan relasi database yang dapat diaudit.
- Belum ada jaminan database bahwa hanya satu periode berstatus `OPEN`.
- Status periode saja belum mengunci perubahan kandidat, scope, jadwal, atau konfigurasi ketika pemilihan berjalan.
- `votes` masih dapat ikut terhapus akibat `cascadeOnDelete` pada kandidat, periode, atau kategori; belum ada perlindungan immutable maupun jejak integritas.
- Belum ada approval dua pihak untuk perubahan kandidat, perubahan periode, pembukaan/penutupan periode, atau tindakan sensitif lain.
- Belum ada DPT/enrolment khusus per periode; `voters.is_active` masih bersifat global.
- Agregasi dan operasi administratif harus selalu di-scope ke periode yang dipilih.

## 3. Entitas Keamanan Baru

### 3.1 `audit_logs`

Mencatat aktivitas administratif dan keamanan yang penting. `user_id` nullable agar kegagalan login atau aktivitas sistem tanpa actor tetap dapat dicatat.

| Kolom | Keterangan |
|---|---|
| `id` | Primary key |
| `user_id` | FK ke `users.id`, nullable untuk aktivitas anonim/sistem |
| `action` | Aksi, misalnya `create`, `update`, `delete`, `approve`, `login_failed` |
| `module` | Modul, misalnya `users`, `candidates`, `periodes`, `votes`, `auth` |
| `old_values` | JSON nilai sebelum perubahan, nullable |
| `new_values` | JSON nilai sesudah perubahan, nullable |
| `ip_address` | Alamat IP actor/request |
| `user_agent` | User agent request |
| `created_at` | Waktu pencatatan audit |

Rekomendasi tambahan: `entity_type`, `entity_id`, `request_id`, `guard`, dan `metadata` JSON. Nilai password, token, dan rahasia autentikasi tidak boleh disimpan di `old_values` atau `new_values`.

### 3.2 `login_histories`

Menyimpan histori autentikasi tanpa pernah menyimpan password.

| Kolom | Keterangan |
|---|---|
| `id` | Primary key |
| `user_id` | FK ke `users.id`, nullable jika login gagal sebelum actor teridentifikasi |
| `ip_address` | Alamat IP |
| `user_agent` | User agent |
| `login_at` | Waktu percobaan/login |
| `logout_at` | Waktu logout, nullable |
| `status` | Misalnya `SUCCESS`, `FAILED`, `LOCKED_OUT`, `LOGGED_OUT` |

Rekomendasi tambahan: `guard`, `identifier_type`, `failure_reason_code`, dan `session_id_hash`. Simpan alasan kegagalan dalam bentuk kode umum, bukan password atau kredensial mentah. Karena voter menggunakan model `voters`, desain implementasi perlu memilih salah satu: menambah `voter_id` nullable sebagai relasi terpisah, atau menggunakan actor polymorphic (`authenticatable_type`, `authenticatable_id`). Relasi diagram inti di bawah mengikuti permintaan `USERS` sebagai actor admin.

### 3.3 Permission system

#### `roles`

| Kolom | Keterangan |
|---|---|
| `id` | Primary key |
| `name` | Unique: `super_admin`, `admin_kpu`, `saksi`, `voter` |
| `description` | Penjelasan role |
| `created_at`, `updated_at` | Timestamps |

#### `permissions`

| Kolom | Keterangan |
|---|---|
| `id` | Primary key |
| `name` | Unique permission, misalnya `candidate.update` atau `period.open` |
| `description` | Penjelasan permission |
| `created_at`, `updated_at` | Timestamps |

#### `role_permissions`

| Kolom | Keterangan |
|---|---|
| `role_id` | FK ke `roles.id` |
| `permission_id` | FK ke `permissions.id` |
| `created_at` | Waktu pemberian permission |

Gunakan primary key atau unique composite `(role_id, permission_id)`. Target desain `users` memiliki `role_id` sebagai FK ke `roles.id`; kolom legacy `users.role` perlu dimigrasikan secara terkontrol dan tidak dipakai sebagai sumber otorisasi ganda. Role minimum adalah `super_admin`, `admin_kpu`, `saksi`, dan `voter`.

Contoh boundary permission:

- `super_admin`: manajemen user, role, permission, DPT, dan seluruh konfigurasi.
- `admin_kpu`: kandidat, periode, kategori kontestasi, dan operasi pemilihan sesuai approval.
- `saksi`: monitoring partisipasi, hasil, dan verifikasi tanpa hak mengubah data inti.
- `voter`: melihat surat suara dan membuat satu partisipasi per periode/kategori.

## 4. Period Security

### 4.1 Single `OPEN`

Kolom `periodes.status` tetap diperlukan karena status tersebut merepresentasikan lifecycle (`DRAFT`, `OPEN`, `CLOSE`, `FINALIZE`, `PUBLISHED`). Namun status saja tidak cukup sebagai kontrol keamanan. Sistem membutuhkan:

- unique/single-active enforcement agar hanya satu baris dapat berstatus `OPEN`;
- validasi transisi status;
- scope eksplisit `periode_id` pada voting, landing page, dashboard, dan hasil;
- approval untuk membuka, menutup, finalize, atau publish bila kebijakan dua pihak diterapkan.

Pada MySQL, partial unique index untuk `status = 'OPEN'` tidak tersedia secara langsung seperti pada sebagian database lain. Implementasi database dapat memakai generated key yang hanya bernilai konstan saat `OPEN` lalu diberi unique index, atau tabel pointer single-row. Validasi aplikasi dan transaksi tetap diperlukan agar pemeriksaan dan perubahan status atomik.

### 4.2 `period_locks`

`period_locks` direkomendasikan karena status periode dan lock memiliki makna berbeda. Status menjawab “fase apa yang sedang berlangsung”, sedangkan lock menjawab “bagian apa yang tidak boleh diubah”.

| Kolom | Keterangan |
|---|---|
| `id` | Primary key |
| `periode_id` | FK ke `periodes.id`, unique jika satu konfigurasi lock per periode |
| `locked_at` | Waktu lock aktif |
| `locked_by` | FK ke `users.id` yang mengaktifkan lock |
| `scope` | Misalnya `CANDIDATES`, `BALLOT_CONFIG`, `PERIOD_DATA`, `ALL` |
| `reason` | Alasan penguncian |
| `released_at` | Nullable; idealnya release membutuhkan approval |
| `released_by` | FK ke `users.id`, nullable |
| `created_at`, `updated_at` | Timestamps |

Rekomendasi kebijakan:

- `OPEN`: kunci jadwal, kategori, scope, nomor urut, dan perubahan kandidat biasa. Voting tetap boleh membuat `votes` dan `voter_participations`.
- `CLOSE`: kunci penambahan suara dan perubahan kandidat.
- `FINALIZE`/`PUBLISHED`: kunci seluruh data pemilihan; koreksi hanya melalui approval dan record koreksi terpisah.
- Penghapusan kandidat, periode, kategori, atau suara tidak boleh menjadi operasi cascade administratif biasa. Gunakan archive/soft delete atau retention policy untuk data yang sudah direferensikan.

## 5. Vote Integrity

### 5.1 Audit `votes`

Desain lama sudah benar karena `votes` memiliki `candidate_id`, `periode_id`, dan `kategori_id`, tetapi tidak memiliki `voter_id`. Constraint berikut direkomendasikan:

- validasi bahwa `candidate_id`, `periode_id`, dan `kategori_id` benar-benar konsisten;
- foreign key yang tidak menghapus ballot secara cascade pada operasi admin biasa;
- `created_at` sebagai waktu masuknya ballot;
- penolakan update dan delete setelah ballot tercatat, kecuali proses koreksi resmi;
- index untuk agregasi berdasarkan `(periode_id, kategori_id, candidate_id)`;
- rekonsiliasi jumlah vote dengan jumlah partisipasi per periode/kategori tanpa menghubungkan identitas dengan kandidat.

### 5.2 Hash dan immutability

Hash atau HMAC pada record/batch suara **direkomendasikan sebagai kontrol deteksi**, bukan sebagai pengganti kontrol akses. Kolom opsional:

- `ballot_hash`: hash canonical dari field ballot dan metadata non-identitas;
- `previous_hash`: hash record sebelumnya dalam batch/periode untuk mendeteksi penghapusan atau penyisipan;
- `integrity_version`: versi canonicalization/hash;
- `sealed_at`: waktu batch/periode disegel.

Kunci HMAC tidak boleh disimpan di database yang sama dalam bentuk plaintext. Hash tidak boleh memasukkan `voter_id`, NIM, IP, user agent, session ID, atau data lain yang dapat menghubungkan ballot ke pemilih. Hash juga tidak membuat data otomatis immutable; enforcement tetap perlu berasal dari permission database, trigger/procedure bila sesuai, proses append-only, backup immutable, dan audit.

### 5.3 Perlindungan secret ballot

- **Jangan menambahkan `voter_id` ke `votes`.**
- Jangan menaruh identifier voter pada `ballot_hash`, `previous_hash`, metadata vote, atau approval yang merujuk langsung ke pilihan individual.
- `approval_requests` hanya menyetujui perubahan konfigurasi atau tindakan sensitif. Approval tidak boleh mengaitkan identitas pemilih dengan baris suara tertentu.
- Korelasi waktu antara login, partisipasi, dan vote harus diminimalkan dalam akses laporan dan retention policy. Operator tidak boleh mendapatkan pasangan identitas-pilihan dari join aplikasi.

## 6. Approval System

### `approval_requests`

Dipakai untuk perubahan kandidat, perubahan periode, penghapusan/arsip data sensitif, pembukaan atau penutupan periode, dan tindakan sensitif lain yang ditentukan kebijakan.

| Kolom | Keterangan |
|---|---|
| `id` | Primary key |
| `requester_id` | FK ke `users.id` yang mengajukan |
| `approver_id` | FK ke `users.id`, nullable sampai disetujui/ditolak |
| `periode_id` | FK ke `periodes.id`, nullable untuk tindakan global |
| `action` | Misalnya `CANDIDATE_UPDATE`, `PERIOD_OPEN`, `PERIOD_CLOSE`, `PERIOD_UNLOCK` |
| `status` | `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`, `EXPIRED` |
| `data_before` | JSON snapshot sebelum perubahan |
| `data_after` | JSON usulan perubahan |
| `created_at` | Waktu permintaan dibuat |

Rekomendasi tambahan: `approved_at`, `rejected_at`, `decision_reason`, `expires_at`, `module`, `entity_type`, dan `entity_id`. Terapkan separation of duties: requester tidak boleh menjadi approver untuk request yang sama. `data_before` dan `data_after` tidak boleh berisi password, token, atau data voter yang tidak diperlukan.

## 7. ERD Keamanan Lengkap

```mermaid
erDiagram
    USERS ||--o{ AUDIT_LOGS : creates
    USERS ||--o{ LOGIN_HISTORIES : has

    ROLES ||--o{ USERS : assigned
    ROLES ||--o{ ROLE_PERMISSIONS : has
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : contains

    FAKULTAS ||--o{ PRODIS : contains
    PRODIS ||--o{ VOTERS : enrolls
    VOTERS ||--o| USERS : promoted_to

    KATEGORIS ||--o{ CANDIDATES : groups
    PERIODES ||--o{ CANDIDATES : contains
    FAKULTAS ||--o{ CANDIDATES : scopes
    PRODIS ||--o{ CANDIDATES : scopes

    PERIODES ||--o{ VOTES : contains
    KATEGORIS ||--o{ VOTES : groups
    CANDIDATES ||--o{ VOTES : receives

    VOTERS ||--o{ VOTER_PARTICIPATIONS : records
    PERIODES ||--o{ VOTER_PARTICIPATIONS : tracks
    KATEGORIS ||--o{ VOTER_PARTICIPATIONS : tracks

    PERIODES ||--o{ PERIOD_LOCKS : locks
    USERS ||--o{ PERIOD_LOCKS : activates
    USERS ||--o{ PERIOD_LOCKS : releases

    PERIODES ||--o{ APPROVAL_REQUESTS : governs
    USERS ||--o{ APPROVAL_REQUESTS : requests
    USERS ||--o{ APPROVAL_REQUESTS : approves
```

## 8. Entitas dan Kolom Kunci ERD

```mermaid
erDiagram
    USERS {
        bigint id PK
        bigint voter_id FK "nullable, unique legacy link"
        bigint role_id FK "target role assignment"
        string name
        string email "unique"
        string password_hash
    }

    VOTERS {
        bigint id PK
        bigint prodi_id FK
        string nim "unique"
        string nama
        boolean is_active
    }

    FAKULTAS {
        bigint id PK
        string nama_fakultas
    }

    PRODIS {
        bigint id PK
        bigint fakultas_id FK
        string nama_prodi
    }

    KATEGORIS {
        bigint id PK
        string nama
        string level
    }

    PERIODES {
        bigint id PK
        string nama
        string status "DRAFT, OPEN, CLOSE, FINALIZE, PUBLISHED"
        date start_date
        date end_date
    }

    CANDIDATES {
        bigint id PK
        bigint periode_id FK
        bigint kategori_id FK
        bigint fakultas_id FK
        bigint prodi_id FK
        int nomor_urut
        string nama_paslon
    }

    VOTES {
        bigint id PK
        bigint candidate_id FK
        bigint periode_id FK
        bigint kategori_id FK
        string ballot_hash "optional, no voter identity"
        string previous_hash "optional"
        timestamp created_at
    }

    VOTER_PARTICIPATIONS {
        bigint id PK
        bigint voter_id FK
        bigint periode_id FK
        bigint kategori_id FK
        timestamp waktu_memilih
        string unique_voter_period_category
    }

    AUDIT_LOGS {
        bigint id PK
        bigint user_id FK
        string action
        string module
        json old_values
        json new_values
        string ip_address
        string user_agent
        timestamp created_at
    }

    LOGIN_HISTORIES {
        bigint id PK
        bigint user_id FK
        string ip_address
        string user_agent
        timestamp login_at
        timestamp logout_at
        string status
    }

    ROLES {
        bigint id PK
        string name "unique role"
        string description
    }

    PERMISSIONS {
        bigint id PK
        string name "unique permission"
        string description
    }

    ROLE_PERMISSIONS {
        bigint role_id FK
        bigint permission_id FK
        timestamp created_at
    }

    PERIOD_LOCKS {
        bigint id PK
        bigint periode_id FK
        bigint locked_by FK
        bigint released_by FK
        string scope
        timestamp locked_at
        timestamp released_at
        string reason
    }

    APPROVAL_REQUESTS {
        bigint id PK
        bigint requester_id FK
        bigint approver_id FK
        bigint periode_id FK
        string action
        string status
        json data_before
        json data_after
        timestamp created_at
    }
```

## 9. Keputusan Desain

| Area | Keputusan |
|---|---|
| Audit | Tambahkan `audit_logs`; actor, aksi, modul, before/after, IP, user agent, dan waktu wajib tersedia. |
| Login | Tambahkan `login_histories`; password dan token tidak pernah dicatat. |
| Permission | Tambahkan `roles`, `permissions`, dan `role_permissions`; jadikan `role_id` sebagai sumber otorisasi target. |
| Satu periode OPEN | Pertahankan `periodes.status`, tetapi tambahkan enforcement single-active melalui constraint/pointer dan transaksi. |
| Period lock | Tambahkan `period_locks`; status lifecycle saja tidak cukup untuk mengunci field dan scope perubahan. |
| Vote hash | Direkomendasikan untuk deteksi tampering, tanpa identitas voter; HMAC key disimpan di luar database. |
| Vote immutable | Terapkan append-only dan larangan delete/update biasa; gunakan archive/koreksi resmi, bukan edit ballot. |
| Secret ballot | `votes` tetap tidak memiliki `voter_id`; partisipasi dan pilihan tetap disimpan terpisah. |
| Approval | Tambahkan `approval_requests` dengan separation of duties dan snapshot JSON before/after. |
| DPT | Tahap lanjutan perlu tabel enrolment voter-periode karena `voters.is_active` global tidak cukup. |

## 10. Batasan Implementasi

Dokumen ini belum membuat migration dan belum mengubah kode aplikasi. Sebelum implementasi, perlu ditentukan detail teknis berikut:

- strategi single-active period yang sesuai dengan MySQL/MariaDB yang digunakan;
- apakah histori login memakai `user_id` terpisah untuk admin dan voter atau actor polymorphic;
- strategi migrasi dari `users.role` ke `roles`/`role_id`;
- retention, backup immutable, dan pengelolaan kunci HMAC;
- policy koreksi suara dan siapa yang boleh melakukan approval;
- tabel enrolment DPT per periode.

## Related Documents

- [[02-Database]]
- [[02.1-Migration-Analysis.md]]
- [[06-Database-Design]]
- [[10-Security-Migration-Plan]]
- [[16-DPT-Design]]
- [[18-Identity-DPT-Architecture]]
- [[00-Overview]]

