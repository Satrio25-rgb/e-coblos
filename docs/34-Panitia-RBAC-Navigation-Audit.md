# Audit & Perbaikan Navigasi RBAC Panitia (Admin KPU, Saksi, Bawaslu)

- **Tanggal:** 2026-10-26
- **Ruang Lingkup:** Investigasi dan perbaikan error `403 Forbidden` pada menu **Kelola Pemira** ketika login sebagai `admin_kpu`, serta penyelarasan hak akses UI/navigasi untuk `admin_kpu`, `saksi`, dan `bawaslu`.

---

## 1. Identifikasi Masalah (Root Cause Analysis)

### A. Mengapa Login sebagai Admin KPU lalu Klik "Kelola Pemira" Menghasilkan `403 Forbidden`?
1. **Ketidaksinkronan Permission Seeder vs Middleware Route:**
   - Pada `database/seeders/RolePermissionSeeder.php` dan `app/Models/User.php`, role `admin_kpu` sebelumnya diberikan permission `manage_period`.
   - Di sisi frontend (`AuthenticatedLayout.jsx` dan `Pages/Admin/Dashboard.jsx`), menu **Kelola Pemira** (`route('admin.periods.index')` / `/admin/periods`) ditampilkan kepada siapa saja yang memiliki `can('manage_period')`.
   - Namun di sisi backend (`routes/web.php`), seluruh grup route `/admin/periods` dilindungi oleh middleware `super_admin` (`EnsureSuperAdmin`), yang secara eksplisit melakukan `abort_unless($role === 'super_admin', 403)` sesuai spesifikasi [[11-RBAC-Implementation]], [[15-Pemira-Flow-Audit]], dan [[28-Pemira-Management-Super-Admin]].
2. **Menu Operasional Utama Admin KPU ("Kelola Kandidat" & "Manajemen DPT") Tidak Muncul:**
   - Sesuai [[31-Candidate-Management]] dan [[11-RBAC-Implementation]], tugas utama `admin_kpu` adalah mengelola pasangan calon (`/admin/candidates`) dengan permission `manage_candidate`. Namun, item navigasi **Kelola Kandidat** belum terdaftar di `AuthenticatedLayout.jsx`, `Sidebar.jsx`, maupun `Pages/Admin/Dashboard.jsx`.
   - Sesuai [[30-DPT-Management]], `admin_kpu` yang telah ditugaskan pada suatu periode (`periode_panitia`) memiliki akses operasional ke `/admin/dpt`, tetapi menu **Manajemen DPT** di UI hanya memeriksa `can('manage_voter')` yang sebelumnya hanya dimiliki `super_admin`.

### B. Apakah Masalah Ini Juga Berlaku untuk Role Lain (`Saksi` & `Bawaslu`)?
**Ya.** Hasil audit menemukan masalah serupa yang berdampak pada `admin_kpu`, `saksi`, dan `bawaslu`:
1. **Tombol `EmptyState` Menuju `/admin/periods` Tanpa Pengecekan Role:**
   - Pada `Pages/Admin/Dashboard.jsx`, `Pages/Admin/Results/Index.jsx`, dan `Pages/Admin/Dpt/Index.jsx`, ketika akun `admin_kpu`, `saksi`, atau `bawaslu` belum ditugaskan ke periode Pemira manapun (`selectedPeriod === null`), komponen `EmptyState` menampilkan tombol aksi **Kelola Pemira / Kelola Periode** (`route('admin.periods.index')`) secara tanpa syarat.
   - Saat **Saksi**, **Bawaslu**, atau **Admin KPU** menekan tombol tersebut, mereka langsung mendapatkan **HTTP 403 Forbidden**.
2. **Duplikasi Tautan "Monitoring" dan "Hasil":**
   - Pada `AuthenticatedLayout.jsx` dan `Pages/Admin/Dashboard.jsx`, menu **Monitoring** dan **Hasil** keduanya mengarah ke `route('admin.results.index')` (`/admin/results`), bukan memisahkan **Monitoring** ke `route('admin.monitoring.index')` (`/admin/monitoring`) sesuai [[33-Monitoring-Dashboard]].
3. **Visibilitas Suara Kandidat & Audit Log pada `/admin/monitoring`:**
   - `DashboardController@monitoring` sebelumnya menghitung `withCount('votes')` kandidat sebelum status periode mencapai `FINALIZE` dan mengirim log audit/login history tanpa memeriksa permission `view_audit_log`.
4. **Label Header Hardcoded "Super Admin":**
   - `Pages/Admin/Dashboard.jsx` dan `Pages/Admin/Dpt/Index.jsx` menampilkan judul statis `"Dashboard Super Admin"` / `"Super Admin"` meskipun pengguna yang login adalah `Admin KPU`, `Saksi`, atau `Bawaslu`.

---

## 2. Perbaikan yang Diterapkan (2026-10-26)

1. **Penyelarasan Permission `admin_kpu` (`RolePermissionSeeder.php` & `User.php`):**
   - Menghapus `manage_period` dari daftar permission `admin_kpu` agar konsisten dengan `SecuritySeeder.php` dan [[11-RBAC-Implementation]] (`manage_candidate`, `view_monitoring`, `export_result`).
   - Menambahkan pemberian permission `manage_voter` secara dinamis pada `User::permissionNames()` untuk `admin_kpu` yang telah memiliki penugasan periode (`assignedPeriodes()->exists()`), sehingga menu **Manajemen DPT** otomatis muncul ketika Admin KPU sudah ditugaskan ke periode Pemira.
2. **Perbaikan Navigasi Sidebar & Quick Menu Dashboard (`AuthenticatedLayout.jsx`, `Sidebar.jsx`, `Admin/Dashboard.jsx`):**
   - Membatasi menu **Kelola Pemira** (`/admin/periods`) hanya untuk `super_admin`.
   - Menambahkan menu **Kelola Kandidat** (`/admin/candidates`) untuk role dengan permission `manage_candidate` (`super_admin` dan `admin_kpu`).
   - Memisahkan tautan menu **Monitoring** ke `route('admin.monitoring.index')` (`/admin/monitoring`) dan **Hasil** ke `route('admin.results.index')` (`/admin/results`).
   - Menyesuaikan judul Dashboard dan badge DPT secara dinamis berdasarkan role pengguna yang sedang login (`Super Admin`, `Admin KPU`, `Saksi`, `Bawaslu`).
3. **Proteksi Tombol `EmptyState` & Endpoint DPT/Monitoring:**
   - Menyembunyikan tombol aksi menuju `admin.periods.index` pada `EmptyState` di `Admin/Dashboard.jsx`, `Admin/Results/Index.jsx`, dan `Admin/Dpt/Index.jsx` bagi seluruh role non-Super Admin (`admin_kpu`, `saksi`, `bawaslu`) serta menampilkan pesan instruksi untuk menghubungi Super Admin terkait penugasan periode.
   - Memperketat `DptManagementController` (`import`, `updateStatus`, `template`) agar memverifikasi cakupan periode penugasan `admin_kpu`.
   - Memastikan `DashboardController@monitoring` menahan perolehan suara kandidat sebelum status `FINALIZE`/`PUBLISHED` dan hanya menampilkan panel audit bagi pemilik permission `view_audit_log`.

---

## 3. Matriks Akses Menu Setelah Perbaikan

| Menu / Modul | Route | Super Admin | Admin KPU | Saksi | Bawaslu |
|---|---|---|---|---|---|
| **Dashboard** | `/admin/dashboard` | ✅ Semua periode | ✅ Periode tugas | ✅ Periode tugas | ✅ Periode tugas |
| **Kelola Pemira** | `/admin/periods` | ✅ Akses penuh | ❌ Disembunyikan | ❌ Disembunyikan | ❌ Disembunyikan |
| **Kelola Kandidat** | `/admin/candidates` | ✅ Semua periode | ✅ Periode tugas (`DRAFT`) | ❌ Disembunyikan | ❌ Disembunyikan |
| **Manajemen DPT** | `/admin/dpt` | ✅ Semua periode | ✅ Jika ditugaskan ke periode | ❌ Disembunyikan | ❌ Disembunyikan |
| **Kelola Panitia** | `/admin/users` | ✅ Akses penuh | ❌ Disembunyikan | ❌ Disembunyikan | ❌ Disembunyikan |
| **Audit Log** | `/admin/audit-logs` | ✅ Akses penuh | ❌ Disembunyikan | ❌ Disembunyikan | ✅ Read-only |
| **Monitoring** | `/admin/monitoring` | ✅ Semua periode | ✅ Periode tugas | ✅ Periode tugas | ✅ Periode tugas |
| **Hasil** | `/admin/results` | ✅ Semua periode | ✅ Periode tugas + Ekspor | ✅ Periode tugas + Ekspor | ✅ Periode tugas |

---

## Related Documents

- [[00-Overview]]
- [[11-RBAC-Implementation]]
- [[15-Pemira-Flow-Audit]]
- [[20-Result-Management-Monitoring]]
- [[21-UI-Architecture]]
- [[28-Pemira-Management-Super-Admin]]
- [[29-Panitia-Management]]
- [[29-UI-Refinement-Design-System]]
- [[30-DPT-Management]]
- [[31-Candidate-Management]]
- [[33-Monitoring-Dashboard]]
- [[99-Notes/Initial-System-Setup]]
