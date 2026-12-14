# Requirement E-Coblos

## 1. Latar Belakang

E-Coblos merupakan sistem pemilihan elektronik yang dibuat untuk mempermudah proses pemungutan suara secara digital.

Sistem ini dikembangkan ulang dari project sebelumnya dengan tujuan memperbaiki struktur aplikasi, keamanan, dan dokumentasi pengembangan.

---

# 2. Tujuan Sistem

- Mempermudah proses pemilihan.
- Mengurangi penggunaan proses manual.
- Memastikan setiap pemilih hanya dapat memberikan satu suara.
- Mempermudah pengelolaan data kandidat dan hasil pemilihan.

---

# 3. Aktor Sistem

## Admin

Admin memiliki akses:

- Login ke dashboard admin.
- Mengelola data pemilih.
- Mengelola kandidat.
- Mengatur periode pemilihan.
- Melihat hasil voting.

---

## Pemilih

Pemilih memiliki akses:

- Login.
- Melihat daftar kandidat.
- Melakukan voting.
- Mendapatkan konfirmasi setelah memilih.

---

# 4. Functional Requirement

## Authentication

Sistem harus memiliki:

- Login user.
- Hak akses berdasarkan role.
- Proteksi halaman.

---

## Candidate Management

Admin dapat:

- Menambah kandidat.
- Mengubah kandidat.
- Menghapus kandidat.
- Melihat daftar kandidat.

---

## Voter Management

Admin dapat:

- Mengelola data pemilih.
- Melihat status pemilih.

---

## Voting System

Sistem harus:

- Menampilkan kandidat.
- Menerima pilihan pemilih.
- Menyimpan suara.
- Mencegah pemilih memilih lebih dari satu kali.

---

## Result System

Sistem dapat:

- Menghitung jumlah suara.
- Menampilkan hasil voting.
- Membuat laporan.

---

# 5. Non Functional Requirement

## Security

- Password harus terenkripsi.
- User harus memiliki autentikasi.
- Voting harus tervalidasi.

## Performance

- Sistem mampu menangani banyak pengguna.
- Proses voting berjalan cepat.

## Maintainability

- Kode menggunakan struktur Laravel.
- Dokumentasi selalu diperbarui.

---

# Status

Draft - tahap analisis ulang project lama.

## Related Documents

- [[03-System-Flow.md]]
- [[04-System-Architecture]]
- [[05-User-Flow]]
- [[15-Pemira-Flow-Audit]]
- [[21-UI-Architecture]]
- [[00-Overview]]

