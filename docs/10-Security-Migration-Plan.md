# Security Migration Plan

## Tujuan

Menambahkan security layer E-Coblos tanpa merusak database lama, menghapus data existing, atau mengubah migration yang sudah pernah dijalankan.

Implementasi ini kompatibel dengan Laravel 10 dan menggunakan migration baru. Migration dijalankan secara incremental setelah validasi; tidak ada `migrate:fresh` atau penghapusan data.

## Keputusan Keamanan

- Secret ballot dipertahankan: tabel `votes` tidak ditambah `voter_id`.
- Audit dan histori login tidak boleh hilang ketika akun user dihapus. Foreign key `user_id` menggunakan `nullOnDelete()`.
- Request approval menyimpan requester dengan `restrictOnDelete()` agar histori permintaan tidak kehilangan actor utama. Approver nullable dan menggunakan `nullOnDelete()`.
- `period_locks` menggunakan `restrictOnDelete()` pada `periode_id` agar periode yang memiliki konfigurasi lock tidak terhapus secara tidak sengaja.
- Tabel pivot `role_permissions` memakai cascade hanya untuk relasi pivot ketika role atau permission dihapus.
- Kolom legacy `users.role` tidak dihapus dan tetap tersedia selama masa transisi.

## Migration yang dibuat

### 1. `create_roles_table`

File: `database/migrations/2026_09_23_000000_create_roles_table.php`

Fungsi: menyimpan role pengguna.

Data awal:

- `super_admin`
- `admin_kpu`
- `saksi`
- `voter`

Kolom utama: `id`, `name` unique, `description`, timestamps.

---

### 2. `create_permissions_table`

File: `database/migrations/2026_09_23_000001_create_permissions_table.php`

Fungsi: menyimpan hak akses granular.

Permission awal:

- `manage_period`
- `manage_candidate`
- `manage_voter`
- `manage_user`
- `reset_password`
- `view_monitoring`
- `export_result`
- `approve_request`

Kolom utama: `id`, `name` unique, `description`, timestamps.

---

### 3. `create_role_permissions_table`

File: `database/migrations/2026_09_23_000002_create_role_permissions_table.php`

Relasi:

```text
roles
  |
  +-- role_permissions --+ 
                          |
                     permissions
```

Primary key gabungan: `(role_id, permission_id)`.

Foreign key role dan permission menggunakan cascade pada baris pivot saja. Penghapusan pivot tidak menghapus user atau data pemilihan.

---

### 4. `create_audit_logs_table`

File: `database/migrations/2026_09_23_000003_create_audit_logs_table.php`

Kolom:

- `id`
- `user_id` nullable
- `action`
- `module`
- `old_values` JSON nullable
- `new_values` JSON nullable
- `ip_address` nullable
- `user_agent` nullable
- `created_at`

`user_id` menggunakan foreign key `nullOnDelete()`, sehingga audit tetap tersimpan ketika user dihapus. Password, token, dan secret autentikasi tidak boleh ditulis ke JSON audit.

---

### 5. `create_login_histories_table`

File: `database/migrations/2026_09_23_000004_create_login_histories_table.php`

Kolom:

- `id`
- `user_id` nullable
- `ip_address` nullable
- `user_agent` nullable
- `login_at`
- `logout_at` nullable
- `status`

`user_id` dibuat nullable agar histori login tetap ada ketika user dihapus; foreign key menggunakan `nullOnDelete()`. Kegagalan login sebelum actor dikenali juga dapat dicatat.

---

### 6. `create_approval_requests_table`

File: `database/migrations/2026_09_23_000005_create_approval_requests_table.php`

Kolom:

- `id`
- `requester_id`
- `approver_id` nullable
- `action`
- `module`
- `status`
- `old_data` JSON nullable
- `new_data` JSON nullable
- `approved_at` nullable
- `created_at`

Status awal: `pending`, `approved`, `rejected`. Kolom dapat menerima status tambahan seperti `cancelled` atau `expired` pada tahap berikutnya.

`requester_id` menggunakan `restrictOnDelete()` agar request tidak kehilangan actor pengaju. `approver_id` nullable dan menggunakan `nullOnDelete()` karena approval belum tentu terjadi dan histori tetap harus bertahan bila approver dihapus.

---

### 7. `create_period_locks_table`

File: `database/migrations/2026_09_23_000006_create_period_locks_table.php`

Kolom:

- `id`
- `periode_id`
- `lock_candidate` boolean
- `lock_voting` boolean
- `lock_result` boolean
- `locked_by` nullable
- `locked_at`

`periode_id` unique agar satu periode memiliki satu konfigurasi lock aktif. Foreign key ke `periodes` menggunakan `restrictOnDelete()`.

`locked_by` menggunakan `nullOnDelete()` untuk mempertahankan konfigurasi lock walaupun akun actor sudah tidak tersedia.

---

### 8. `add_role_id_to_users_table`

File: `database/migrations/2026_09_23_000007_add_role_id_to_users_table.php`

Migration transisi yang aman untuk schema `users` yang sudah memiliki kolom legacy `role`.

Strategi:

1. Menambahkan `role_id` nullable dan foreign key ke `roles`.
2. Tidak menghapus atau mengubah kolom `users.role`.
3. Setelah role tersedia, mengisi `role_id` dari nilai `users.role` yang cocok.
4. User dengan role legacy yang tidak dikenal dibiarkan `role_id`-nya nullable untuk ditinjau secara manual.
5. Aplikasi dapat beralih bertahap ke `role_id`; kolom `role` baru boleh dihapus pada migration terpisah setelah seluruh kode dan data tervalidasi.
6. Foreign key `role_id` menggunakan `nullOnDelete()` agar penghapusan role tidak menghapus user.

Urutan migration memastikan `roles` dibuat lebih dahulu daripada foreign key `users.role_id`.

## Security Seeder

File: `database/seeders/SecuritySeeder.php`

Seeder menggunakan `firstOrCreate()` untuk roles dan permissions sehingga aman dijalankan ulang tanpa membuat duplikasi. Relasi role-permission menggunakan primary key gabungan dan `insertOrIgnore()`.

Mapping:

### SUPER ADMIN

Semua permission.

### ADMIN KPU

- `manage_candidate`
- `view_monitoring`
- `export_result`

### SAKSI

- `view_monitoring`
- `export_result`

### VOTER

Tidak memiliki permission admin.

`SecuritySeeder` dipanggil oleh `DatabaseSeeder`. Seeder juga mengisi `users.role_id` untuk user existing yang memiliki nilai legacy `users.role` dan `role_id` masih null. Nilai `users.role` tidak ditimpa.

## Implementasi Status

Checklist:

- [x] roles migration
- [x] permissions migration
- [x] role permissions migration
- [x] audit logs migration
- [x] login history migration
- [x] approval request migration
- [x] period lock migration
- [x] users role transition migration
- [x] security seeder
- [x] SecuritySeeder terdaftar pada DatabaseSeeder
- [x] menjalankan migration pada database lokal
- [x] memverifikasi schema dan data security pada database lokal
- [ ] memverifikasi data production/staging setelah migration
- [ ] menerapkan middleware/policy permission pada route
- [ ] menerapkan event listener audit dan login history

## Diagram

```mermaid
erDiagram

    USERS ||--o{ AUDIT_LOGS : creates
    USERS ||--o{ LOGIN_HISTORIES : has

    ROLES ||--o{ USERS : assigns
    ROLES ||--o{ ROLE_PERMISSIONS : has
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : contains

    USERS ||--o{ APPROVAL_REQUESTS : requests
    USERS ||--o{ APPROVAL_REQUESTS : approves

    PERIODES ||--o{ PERIOD_LOCKS : has
```

## Verifikasi Aman

Perintah yang telah dijalankan setelah coding:

```bash
php -l database/migrations/2026_09_23_*.php
php -l app/Models/Role.php
php -l app/Models/Permission.php
php -l database/seeders/SecuritySeeder.php
php artisan migrate:status
```

`migrate:status` digunakan sebelum dan sesudah penerapan. Migration yang dijalankan hanya migration security baru dengan `php artisan migrate`; tidak ada `migrate:fresh` atau perintah penghapusan data yang dijalankan.

## Langkah Berikutnya

Sebelum mengaktifkan security layer pada aplikasi, perlu dilakukan secara terpisah:

1. Jalankan migration setelah backup dan verifikasi koneksi database.
2. Jalankan `php artisan db:seed --class=Database\\Seeders\\SecuritySeeder`.
3. Tambahkan relasi `role` pada model `User`.
4. Terapkan middleware/policy berdasarkan permission.
5. Tambahkan listener untuk audit log, login history, approval workflow, dan period lock.
6. Uji concurrency voting, foreign key, retensi audit, dan separation of duties.

## Related Documents

- [[06-Database-Design]]
- [[08-Security-Design]]
- [[09-Security-ERD]]
- [[11-RBAC-Implementation]]
- [[12-Audit-Log-Implementation]]
- [[13-Authentication-Architecture]]
- [[00-Overview]]

