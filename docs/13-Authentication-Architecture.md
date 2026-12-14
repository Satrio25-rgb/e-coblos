# Authentication Architecture

## Tujuan

Dokumen ini menjelaskan arsitektur authentication dan authorization E-Coblos setelah audit menyeluruh. Sistem memisahkan akun panitia dari akun pemilih dan mencegah user dari satu area masuk ke area guard lain.

## 1. Guard Flow

```mermaid
flowchart TD
    Visitor[Visitor] --> AdminLogin[/admin/login]
    Visitor --> VoterLogin[/login]

    AdminLogin --> WebGuard[web guard]
    WebGuard --> Users[(users)]
    Users --> AdminRoles[super_admin / admin_kpu / saksi]

    VoterLogin --> VoterGuard[voter guard]
    VoterGuard --> Voters[(voters)]
    Voters --> ActiveCheck{is_active?}
    ActiveCheck -->|Yes| VoterArea[Voter dashboard and voting]
    ActiveCheck -->|No| Reject[Authentication rejected]
```

| Area | Route | Guard | Provider | Actor |
|---|---|---|---|---|
| Admin | `/admin/login` | `web` | `users` | `super_admin`, `admin_kpu`, `saksi` |
| Voter | `/login` | `voter` | `voters` | Mahasiswa/voter |

`users.role_id` dan `role_permissions` menjadi sumber authorization RBAC. Kolom legacy `users.role` tetap ada untuk transisi data, tetapi tidak boleh menjadi pemeriksaan permission baru.

## 2. Login Flow

### Admin

1. Request masuk ke `/admin/login`.
2. `guest:web` mencegah user web yang sudah login membuka halaman login admin.
3. `throttle:admin-login` membatasi lima percobaan per menit berdasarkan email dan IP.
4. `Admin\AuthController` melakukan `Auth::guard('web')->attempt()`.
5. Session diregenerasi setelah berhasil.
6. `super_admin` dan `admin_kpu` diarahkan ke `admin.dashboard`.
7. `saksi` diarahkan ke `admin.saksi.dashboard`, yang memakai dashboard monitoring yang sudah ada.

### Voter

1. Request masuk ke `/login`.
2. `guest:voter` mencegah voter yang sudah login membuka login ulang.
3. `LoginRequest` memvalidasi NIM/password dan memakai `Auth::guard('voter')`.
4. Rate limit voter memakai kombinasi NIM dan IP, maksimum lima percobaan.
5. Voter dengan `is_active = false` langsung logout dan ditolak.
6. Session diregenerasi setelah berhasil.
7. Voter diarahkan ke `/dashboard`.

## 3. Middleware Flow

```mermaid
flowchart TD
    Request[Request] --> Guard{Guard middleware}
    Guard -->|auth:web| AdminSession[Admin session]
    Guard -->|auth:voter| VoterSession[Voter session]
    AdminSession --> Permission{Permission middleware}
    Permission -->|Allowed| AdminController[Admin controller]
    Permission -->|Denied| Forbidden[403]
    VoterSession --> VoterController[Voter controller]
```

Boundary aktif:

- Kandidat: `auth:web`, `verified`, `permission:manage_candidate`.
- Admin dashboard: `auth:web`, `verified`, `permission:view_monitoring`.
- User management: `auth:web`, `verified`, `permission:manage_user`.
- Voter dashboard/pemilihan/profile/password: `auth:voter`.
- Voter management: `auth:web`, `verified`, `super_admin`.

Voter tidak memiliki akses `web` dan admin tidak memiliki akses `voter` hanya karena memiliki session pada guard lain. Route tetap harus menyebut guard secara eksplisit.

## 4. Password dan Session Security

- Password diproses sebagai hash melalui model Laravel.
- Reset password voter memakai broker `voters`, bukan broker `users`.
- Session diregenerasi setelah login dan di-invalidate saat logout.
- Cookie memakai `http_only = true` dan `same_site = lax`.
- `SESSION_SECURE_COOKIE` masih bergantung pada environment; production wajib mengaktifkan HTTPS dan secure cookie.
- Voter tidak memakai middleware email verification karena schema `voters` tidak memiliki `email_verified_at` dan model tidak mengimplementasikan `MustVerifyEmail`.
- Registrasi publik dihapus dari route. DPT/voter dibuat melalui manajemen admin agar tidak ada pembuatan akun `users` dengan default role administratif.

## 5. Temuan dan Status

| Temuan | Status |
|---|---|
| Guard `web` dan `voter` tersedia | Diterapkan |
| Login admin dan voter memiliki route berbeda | Diterapkan |
| Admin rate limit | Diterapkan |
| Voter rate limit | Diterapkan |
| Voter nonaktif dapat login | Diperbaiki |
| Password reset memakai provider yang tepat | Diperbaiki ke broker `voters` |
| Public registration berpotensi membuat admin | Ditutup |
| Email verification voter | Belum tersedia, sengaja tidak dipaksakan tanpa schema |
| Login history otomatis | Belum tersedia; membutuhkan listener authentication |
| Role `saksi` dashboard khusus | Route memakai dashboard monitoring yang ada |
| Admin login fallback role tidak dikenal | Ditolak dengan 403 |

## 6. Test Readiness

Test lama berbasis Breeze membuat `User` lalu login ke `/login`. Kontrak aplikasi sekarang adalah `/login` untuk `Voter`, sehingga test tersebut bukan representasi arsitektur produksi dan perlu diselaraskan dengan fixture voter. Test email verification juga tidak cocok karena voter tidak memakai `MustVerifyEmail`.

Test yang wajib dipertahankan sebelum production:

- Admin login dengan `web` dan role valid.
- Voter login dengan `voter` dan NIM valid.
- Voter nonaktif ditolak.
- User web tidak dapat mengakses route voter.
- Voter tidak dapat mengakses route admin.
- Permission yang hilang menghasilkan 403.
- Rate limit login bekerja untuk admin dan voter.
- Logout hanya menghapus session guard yang sesuai.

## 7. Rekomendasi

- Tambahkan event listener untuk login berhasil, gagal, logout, dan lockout ke `login_histories`.
- Tambahkan factory/test fixture voter yang membuat relasi prodi secara valid.
- Gunakan `SESSION_SECURE_COOKIE=true` pada HTTPS production.
- Tambahkan MFA untuk akun `super_admin` dan admin KPU.
- Jangan mengaktifkan kembali public registration tanpa desain DPT dan role assignment yang aman.

## Related Documents

- [[04-System-Architecture]]
- [[08-Security-Design]]
- [[11-RBAC-Implementation]]
- [[15-Pemira-Flow-Audit]]
- [[17-Voting-Security-Audit]]
- [[18-Identity-DPT-Architecture]]
- [[24-Authentication-UI-Audit]]
- [[00-Overview]]

