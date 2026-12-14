# Audit UI Authentication E-Coblos

Tanggal audit: 2026-09-29

## Ringkasan

Halaman `/login` menggunakan `Auth/Login` dengan tampilan turunan Laravel Breeze. Form sudah disesuaikan untuk login pemilih menggunakan NIM, tetapi layout masih menggunakan logo SVG Laravel dan gaya form standar Breeze. Halaman `/admin/login` menggunakan UI khusus E-Coblos yang terpisah.

## Route dan komponen yang dirender

| URL | Route | Controller | Inertia component | UI aktual |
| --- | --- | --- | --- | --- |
| `GET /login` | `login` (didefinisikan di `routes/auth.php`) | `AuthenticatedSessionController::create` | `Auth/Login` | Form NIM dan password bergaya Breeze di dalam `GuestLayout` |
| `POST /login` | route bernama `login` (POST, di `routes/auth.php`) | `AuthenticatedSessionController::store` | — | Memproses kredensial login pemilih; bukan halaman |
| `GET /admin/login` | `admin.login` (didefinisikan di `routes/web.php`) | `Admin\AuthController::create` | `Admin/Auth/Login` | Halaman login admin dengan branding E-Coblos/UNUSIDA |
| `POST /admin/login` | `admin.login.store` | `Admin\AuthController::store` | — | Memproses kredensial admin; bukan halaman |

### Bukti pemetaan Inertia

- `AuthenticatedSessionController::create()` render `Inertia::render('Auth/Login')`.
- `Admin\AuthController::create()` render `Inertia::render('Admin/Auth/Login')`.
- Implementasi front-end ditemukan di `resources/js/Pages/Auth/Login.jsx` dan `resources/js/Pages/Admin/Auth/Login.jsx`.

## File UI yang terkait

### UI lama yang terlihat di `/login`

- `resources/js/Pages/Auth/Login.jsx`: menggunakan `GuestLayout`, `InputLabel`, `TextInput`, `InputError`, `PrimaryButton`, dan `Checkbox`. Kolom identitasnya sudah NIM, namun bahasa, susunan, dan kontrol masih mengikuti form Breeze (termasuk teks “Remember me” dan tautan reset password).
- `resources/js/Layouts/GuestLayout.jsx`: membungkus halaman dengan latar abu-abu, kartu putih, serta menampilkan `ApplicationLogo`.
- `resources/js/Components/ApplicationLogo.jsx`: berisi SVG logo Laravel default. Ini sumber logo Laravel yang tampak di atas form `/login`.

File auth lain yang ditemukan di `resources/js/Pages/Auth/`: `Register.jsx`, `ForgotPassword.jsx`, `ResetPassword.jsx`, `ConfirmPassword.jsx`, dan `VerifyEmail.jsx`. Audit ini tidak mengubah file-file tersebut.

### UI admin saat ini

- `resources/js/Pages/Admin/Auth/Login.jsx`: tampilan khusus admin dengan branding UNUSIDA/E-Coblos, panel pengantar, input email/password, opsi ingat saya, dan submit.
- UI ini dirender untuk `/admin/login`, bukan `/login`.

## File UI baru yang diperlukan

Untuk menghilangkan tampilan Breeze hanya dari halaman login pemilih, diperlukan desain/implementasi login pemilih khusus di `resources/js/Pages/Auth/Login.jsx` dan layout auth bermerek yang khusus untuk login, misalnya `resources/js/Layouts/VoterLoginLayout.jsx` (nama dapat mengikuti konvensi proyek). Layout khusus menghindari perubahan tak sengaja pada halaman auth lain yang masih memakai `GuestLayout`.

Halaman baru sebaiknya mempertahankan kontrak form yang sudah ada: field `nim`, `password`, `remember`, submit ke route `login`, serta menampilkan error dan status yang diteruskan dari controller. Controller dan kontrak autentikasi tidak perlu diubah untuk pekerjaan UI tersebut. Halaman admin sudah memiliki UI khusus dan tidak membutuhkan penggantian berdasarkan temuan audit ini.

## Batasan audit

Audit ini hanya membaca route, controller sebagai bukti target render, dan komponen UI. Tidak ada perubahan pada guard, controller auth, middleware, database, atau permission.

## Related Documents

- [[13-Authentication-Architecture]]
- [[21-UI-Architecture]]
- [[25-Voter-Login-UI]]
- [[27-Brand-Identity-UI]]
- [[29-Design-System-Standardization]]
- [[00-Overview]]

