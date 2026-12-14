# Panitia Management

## Tujuan

Super Admin dapat membuat dan menetapkan pengguna sebagai panitia Pemira dengan role RBAC yang sudah tersedia.

## Role panitia

Dropdown **Jenis Panitia** memakai role existing berikut:

- `admin_kpu` — Admin KPU
- `saksi` — Saksi
- `bawaslu` — Bawaslu

Tidak ada role baru yang dibuat oleh fitur ini. Permission tetap dibaca dari relasi `role_id` ke tabel role dan permission.

## Halaman dan alur

Halaman aktif berada di `resources/js/Pages/Admin/Users/Index.jsx` dan tetap menggunakan route `admin.users.*` yang sudah ada. Super Admin dapat:

1. Membuka menu Kelola Panitia.
2. Mencari pengguna berdasarkan nama, NIM, atau email.
3. Memfilter tabel berdasarkan role panitia.
4. Membuka modal Tambah Pengguna.
5. Mengisi nama, NIM, email, program studi, dan jenis panitia.
6. Menyimpan pengguna baru.

Saat disimpan, sistem membuat akun voter dan akun `users` terkait. Kolom `users.role_id` diisi dengan ID role yang dipilih, sedangkan `users.role` tetap disimpan sebagai nilai kompatibilitas legacy.

## Tabel panitia

Tabel menampilkan:

- Nama dan NIM
- Email
- Role
- Status voter (`Aktif` atau `Nonaktif`)
- Aksi ubah role dan reset password

Filter dan pencarian diterapkan pada query server dan mempertahankan query string saat berpindah halaman.

## Batasan perubahan

Fitur ini tidak mengubah authentication flow, permission system, migration, route, atau voting logic. Authorization tetap berada pada middleware dan permission RBAC yang sudah aktif.
