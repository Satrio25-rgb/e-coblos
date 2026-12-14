# Audit Log Implementation

## Tujuan

Menjelaskan sistem pencatatan aktivitas E-Coblos secara otomatis melalui model event dan observer Laravel. Implementasi ini memakai tabel `audit_logs` yang sudah tersedia dan tidak membuat migration baru atau mengubah struktur database.

Audit ditujukan untuk aktivitas administratif dan perubahan konfigurasi penting, bukan untuk menghubungkan identitas pemilih dengan pilihan suara.

## Arsitektur

```text
User Action
    |
    v
Controller / Model
    |
    v
Observer
    |
    v
Audit Logger
    |
    v
audit_logs
```

Komponen:

- `App\Models\AuditLog`: model tabel audit dengan cast JSON ke array dan relasi `belongsTo(User)`.
- `App\Services\AuditLogger`: satu pintu pencatatan actor, action, module, snapshot, IP, dan user agent.
- `App\Traits\Auditable`: kontrak/helper module untuk model yang masuk cakupan audit.
- `CandidateObserver`: audit create, update, delete kandidat.
- `PeriodeObserver`: audit create, update, delete periode dan memberi action khusus ketika status berubah.
- `UserObserver`: audit create, update, delete user, perubahan role, dan password reset.
- `RoleObserver` dan `PermissionObserver`: audit perubahan entitas role/permission.
- `Role::grantPermission()` dan `Role::revokePermission()`: API terpusat untuk audit perubahan akses pada pivot `role_permissions`.
- `AppServiceProvider`: mendaftarkan seluruh observer ketika aplikasi bootstrap.

Tidak ada observer pada `Vote` atau `VoterParticipation`. Flow voting tetap tidak berubah.

## Data yang Dicatat

| Modul | Aktivitas |
|---|---|
| Candidate | `CREATE_CANDIDATE`, `UPDATE_CANDIDATE`, `DELETE_CANDIDATE` |
| Periode | `CREATE_PERIODE`, `UPDATE_PERIODE`, `CHANGE_PERIODE_STATUS`, `DELETE_PERIODE` |
| User | `CREATE_USER`, `UPDATE_USER`, `CHANGE_USER_ROLE`, `RESET_USER_PASSWORD`, `DELETE_USER` |
| Role | `CREATE_ROLE`, `UPDATE_ROLE`, `DELETE_ROLE` |
| Permission | `CREATE_PERMISSION`, `UPDATE_PERMISSION`, `DELETE_PERMISSION` |
| RolePermission | `GRANT_PERMISSION`, `REVOKE_PERMISSION` |

Untuk update, observer menyimpan hanya field yang berubah pada `old_values` dan `new_values`. Untuk create/delete, observer menyimpan snapshot yang relevan sebelum atau sesudah operasi.

`AuditLogger` otomatis mengisi:

- `user_id` dari guard `web` yang sedang login;
- `ip_address` dari request;
- `user_agent` dari request;
- `action` dalam format uppercase;
- `module` dari observer.

Pada proses console/seeder, IP dan user agent bernilai `null`.

## Perlindungan Secret Ballot

Audit log tidak menyimpan hubungan voter dengan pilihan kandidat.

Perlindungan yang diterapkan:

- `Vote` tidak memakai trait audit dan tidak memiliki observer.
- `VoterParticipation` tidak memakai trait audit dan tidak memiliki observer.
- `votes` tetap tidak memiliki `voter_id`.
- `voter_id`, `nim`, `selections`, dan `candidate_id` disaring dari snapshot audit.
- `password`, `password_confirmation`, `remember_token`, token, dan API token disaring.
- Audit tidak mencatat payload voting, pasangan pemilih-kandidat, atau informasi yang menyimpulkan pilihan individu.

Contoh yang benar:

```text
Vote transaction created
```

Contoh yang dilarang:

```text
Budi memilih Paslon A
```

Implementasi saat ini tidak membuat audit untuk pembuatan `Vote`; audit administratif tidak boleh menjadi kanal korelasi identitas dan pilihan.

## Contoh Log

```text
User:
Admin KPU

Action:
UPDATE_CANDIDATE

Module:
Candidate

Before:
{
  "nama_paslon": "Paslon Lama",
  "visi": "Visi lama"
}

After:
{
  "nama_paslon": "Paslon Baru",
  "visi": "Visi baru"
}
```

Kolom database:

- `user_id`: actor admin, nullable untuk aktivitas tanpa actor.
- `action`: jenis tindakan.
- `module`: area sistem.
- `old_values`: snapshot sebelum perubahan.
- `new_values`: snapshot sesudah perubahan.
- `ip_address`: alamat request, nullable.
- `user_agent`: user agent request, nullable.
- `created_at`: timestamp database.

## Penggunaan Role Permission

Perubahan akses harus melalui API model berikut agar audit tercatat:

```php
$role->grantPermission($permission);
$role->revokePermission($permission);
```

Operasi langsung pada pivot menggunakan `DB::table('role_permissions')` tidak memicu observer model. Kode aplikasi yang mengubah akses harus memakai API tersebut atau memanggil `AuditLogger` melalui service yang setara.

## Pengujian

Pengujian pada `tests/Feature/AuditLogTest.php` mencakup:

1. Admin membuat, mengubah, dan menghapus kandidat: tiga audit tercatat.
2. User mengganti role dan password: perubahan role/password tercatat; password tidak masuk JSON audit.
3. Role memberikan permission: `GRANT_PERMISSION` tercatat.
4. Pembuatan vote: tidak membuat audit module `Vote` atau `VoterParticipation`.

Validasi yang dijalankan:

```bash
php artisan test
php artisan route:list
```

Test audit terfokus lulus. Test suite penuh tetap harus dibaca bersama test autentikasi existing yang sebelumnya telah memiliki kegagalan environment/configuration.

## Batasan

- Login history belum dicatat oleh observer ini karena login bukan lifecycle model administratif; pencatatan login membutuhkan event listener authentication terpisah.
- Audit controller periode belum ada karena route/controller manajemen periode belum tersedia pada codebase saat ini; perubahan model `Periode` tetap diaudit.
- Audit tidak menggantikan approval workflow, period lock, policy, atau permission middleware.
- Snapshot tidak boleh diperluas dengan data voter atau payload ballot.

## Related Documents

- [[11-RBAC-Implementation]]
- [[15-Pemira-Flow-Audit]]
- [[17-Voting-Security-Audit]]
- [[20-Result-Management-Monitoring]]
- [[28-Pemira-Management-Super-Admin]]
- [[00-Overview]]

