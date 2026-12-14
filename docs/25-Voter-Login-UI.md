# Redesign UI Login Pemilih

## Kondisi sebelum

`GET /login` merender `resources/js/Pages/Auth/Login.jsx`. Halaman menggunakan `GuestLayout` Laravel Breeze yang menampilkan `ApplicationLogo` (SVG Laravel) dan kartu form standar. Form sudah memakai NIM, password, dan remember; logika autentikasi tersebut dipertahankan.

## Desain baru

- Desktop memakai split screen: panel informasi berwarna primary `#00450d` di kiri dan card login di kanan.
- Panel informasi menampilkan identitas E-Coblos UNUSIDA, judul “Portal Pemilihan Umum Raya”, deskripsi, dan ringkasan keamanan voting.
- Card menampilkan judul “Masuk Sebagai Pemilih”, field NIM/password, opsi “Ingat saya”, dan tombol “Masuk Pemilihan”.
- Mobile menyederhanakan tampilan menjadi satu card dengan identitas E-Coblos di atasnya.
- Palet memakai primary `#00450d`, secondary `#1b5e20`, dan accent `#00a878`. Font menggunakan Inter melalui konfigurasi `font-sans` proyek.
- Tidak menggunakan `GuestLayout`, logo Laravel, atau tautan Forgot Password.

## Route

- Halaman: `GET /login` (route bernama `login`).
- Submit form: `POST /login`, melalui `post(route('login'))` yang sudah digunakan sebelumnya.
- Backend, guard, middleware, validasi, dan alur voting tidak diubah.

## Component

- Inertia page: `resources/js/Pages/Auth/Login.jsx`.
- UI menggunakan `Button`, `Card`, `TextInput`, `InputLabel`, `InputError`, dan `Checkbox` yang tersedia.
- Kontrak form tetap `nim`, `password`, `remember`; status, error validasi, state processing, dan reset password setelah unmount dipertahankan.

## Screenshot checklist

- [ ] Desktop lebar: split screen seimbang; panel hijau dan card form sejajar di tengah.
- [ ] Desktop tinggi/pendek: konten panel dan form tidak terpotong; halaman dapat discroll bila perlu.
- [ ] Mobile 320–430 px: satu kolom, tanpa overflow horizontal, semua field dan tombol terlihat.
- [ ] Status dan error validasi muncul jelas di card.
- [ ] Tombol disabled dan label “Memproses...” terlihat saat submit berlangsung.
- [ ] Tidak ada logo Laravel maupun tautan Forgot Password di halaman login pemilih.

## Related Documents

- [[21-UI-Architecture]]
- [[24-Authentication-UI-Audit]]
- [[27-Brand-Identity-UI]]
- [[29-Design-System-Standardization]]
- [[00-Overview]]

