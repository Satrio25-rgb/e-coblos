# RBAC Implementation

Dokumen ini menjelaskan integrasi RBAC database E-Coblos ke Laravel. Implementasi ini hanya menyentuh model, middleware, policy, route protection, dan dokumentasi. Tidak ada migration atau perubahan database pada tahap ini.

## 1. Struktur RBAC

Relasi utama:

```text
User
  |
  +-- belongsTo --> Role
                         |
                         +-- belongsToMany --> Permission
```

Implementasi model:

- `App\Models\User::role()` mengarah ke `roles` melalui `users.role_id`.
- `App\Models\Role::permissions()` memakai pivot `role_permissions`.
- `App\Models\User::hasPermission($permission)` memeriksa apakah role user memiliki permission dengan nama tersebut.
- Kolom legacy `users.role` tetap dipertahankan untuk kompatibilitas. Authorization RBAC menggunakan relasi `role_id` dan pivot permission.

Method permission:

```php
if ($user->hasPermission('manage_candidate')) {
    // Aksi diizinkan.
}
```

Jika role tidak tersedia atau permission tidak terhubung pada role tersebut, hasilnya `false`.

## 2. Permission Middleware

Class: `App\Http\Middleware\PermissionMiddleware`

Alias Laravel:

```php
'permission' => \App\Http\Middleware\PermissionMiddleware::class,
```

Penggunaan pada route:

```php
Route::middleware(['auth:web', 'permission:manage_candidate'])
    ->group(/* protected routes */);
```

Alur middleware:

```mermaid
flowchart TD
    Request[HTTP Request] --> Auth{Authenticated?}
    Auth -->|No| AuthError[Authentication response]
    Auth -->|Yes| LoadRole[Load User Role]
    LoadRole --> CheckPermission{Role has permission?}
    CheckPermission -->|Yes| Controller[Continue to controller]
    CheckPermission -->|No| Forbidden[HTTP 403 Forbidden]
```

Middleware menerima satu atau lebih nama permission. Semua permission yang dikirim harus dimiliki user. Route tetap harus memasang `auth:web` atau guard yang sesuai sebelum middleware permission.

## 3. Policy Rules

Policy terdaftar pada `App\Providers\AuthServiceProvider`:

| Model | Policy | Permission |
|---|---|---|
| `Candidate` | `CandidatePolicy` | `manage_candidate` |
| `Periode` | `PeriodePolicy` | `manage_period` |
| `User` | `UserPolicy` | `manage_user` |

Setiap policy menyediakan `viewAny`, `view`, `create`, `update`, dan `delete`. Semua operasi model terkait hanya diizinkan jika user memiliki permission pada tabel `permissions` melalui role-nya.

Policy dimaksudkan untuk dipakai pada controller atau route authorization, misalnya:

```php
$this->authorize('update', $candidate);
```

Middleware route tetap dipakai sebagai boundary awal untuk seluruh endpoint dalam satu kelompok.

## 4. Route Protection Aktif

| Route area | Protection |
|---|---|
| `admin/candidates/*` | `auth:web`, `verified`, `permission:manage_candidate` |
| `admin/dashboard` | `auth:web`, `verified`, `permission:view_monitoring` |
| `admin/users/*` | `auth:web`, `verified`, `permission:manage_user` |
| `admin/voters/*` | `auth:web`, `verified`, `super_admin` |
| `admin/periods/*` | `auth:web`, `verified`, `super_admin` |
| `admin/candidates/*` | Periode assignment dan status `DRAFT` enforced di controller |

Route logout tetap berada di group authenticated admin dan tidak membutuhkan permission operasional tambahan.

Permission berikut belum mempunyai route/controller aktif pada codebase saat ini:

- `manage_period`: route periode dibatasi melalui middleware `super_admin`.
- `export_result`: belum ada route export hasil.
- `approve_request`: belum ada route approval request.

Permission tersebut sudah tersedia untuk dipakai ketika modul terkait ditambahkan. Tidak ada route baru yang dibuat oleh implementasi ini.

## 5. Contoh Permission Tiap Role

| Role | Permission |
|---|---|
| `super_admin` | Semua permission yang tersedia |
| `admin_kpu` | `manage_candidate`, `view_monitoring`, `export_result` |
| `saksi` | `view_monitoring`, `export_result` |
| `voter` | Tidak memiliki permission admin |

Daftar permission:

- `manage_period`
- `manage_candidate`
- `manage_voter`
- `manage_user`
- `reset_password`
- `view_monitoring`
- `export_result`
- `approve_request`

## 6. Batasan Keamanan

- Permission middleware tidak menggantikan autentikasi; selalu gunakan `auth:web` atau guard yang benar.
- `users.role` legacy tidak boleh dipakai sebagai pemeriksaan permission baru. Sumber authorization adalah `role_id` dan `role_permissions`.
- Voter tetap menggunakan guard `voter` untuk proses pemilihan dan tidak memperoleh akses route admin dari RBAC admin.
- Secret ballot tidak disentuh. Integrasi RBAC tidak menambahkan `voter_id` ke `votes`.
- Policy hanya menentukan authorization. Period lock, approval workflow, audit event, dan single active period masih membutuhkan integrasi lanjutan pada service/controller terkait.

## 7. Validasi

Perintah validasi yang dijalankan:

```bash
php artisan route:list
php artisan test
```

`route:list` berhasil memuat route protection. Test suite dijalankan setelah perubahan RBAC; hasilnya perlu dibaca bersama catatan test existing pada laporan pekerjaan karena sebagian test autentikasi dasar project masih gagal pada environment saat ini.

## Related Documents

- [[08-Security-Design]]
- [[10-Security-Migration-Plan]]
- [[12-Audit-Log-Implementation]]
- [[13-Authentication-Architecture]]
- [[20-Result-Management-Monitoring]]
- [[28-Pemira-Management-Super-Admin]]
- [[00-Overview]]

