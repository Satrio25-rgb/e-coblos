# System Flow E-Coblos

## Overview

System Flow menjelaskan alur kerja sistem E-Coblos mulai dari pengelolaan pemilihan oleh admin sampai proses pemungutan suara oleh pemilih.

Aktor utama:

1. Admin
2. Pemilih
3. Sistem

---

# 1. High Level System Flow

```
Admin
 |
 |
Mengatur Sistem Pemilihan
 |
 |
+----------------+
|                |
Data Kandidat    Data Pemilih
|                |
+----------------+
        |
        |
   Periode Aktif
        |
        |
Pemilih Login
        |
        |
Validasi Hak Pilih
        |
        |
Menampilkan Kandidat
        |
        |
Pemilih Memilih
        |
        |
Validasi Voting
        |
        |
Simpan Suara
        |
        |
Rekap Hasil
```

---

# 2. Admin Flow

## 2.1 Admin Login

Flow:

```
Admin
 |
Input Email & Password
 |
Validasi Authentication
 |
Cek Role
 |
Masuk Dashboard Admin
```

Admin menggunakan sistem autentikasi khusus untuk mengakses halaman administrasi.

---

## 2.2 Mengelola Data Master

Admin dapat mengelola:

- Fakultas
- Program Studi
- Kategori Pemilihan
- Periode Pemilihan
- Data Kandidat
- Data Pemilih

---

# 3. Candidate Management Flow

## Input Kandidat

```
Admin
 |
Tambah Kandidat
 |
Pilih Kategori
 |
Pilih Periode
 |
Input Nomor Urut
 |
Input Nama Paslon
 |
Upload Foto
 |
Input Visi Misi
 |
Simpan Data
```

Data kandidat digunakan sebagai pilihan pada halaman voting.

---

# 4. Election Period Flow

## Periode Pemilihan

Status periode:

```
DRAFT
 |
 |
OPEN
 |
 |
CLOSE
 |
 |
FINALIZE
 |
 |
PUBLISHED
```

Penjelasan:

## DRAFT

Periode dibuat tetapi belum aktif.

## OPEN

Pemilih dapat melakukan voting.

## CLOSE

Voting telah selesai.

## FINALIZE

Proses validasi dan finalisasi hasil.

## PUBLISHED

Hasil dapat ditampilkan.

---

# 5. Voter Flow

## Login Pemilih

```
Pemilih
 |
Input NIM & Password
 |
Validasi Data
 |
Cek Status Aktif
 |
Masuk Dashboard Pemilih
```

---

# 6. Voting Flow

## Membuka Halaman Voting

```
Pemilih Login
 |
Masuk Halaman Pemilihan
 |
Sistem Mengecek Periode OPEN
 |
Ambil Kandidat Aktif
 |
Tampilkan Surat Suara
```

---

## Validasi Kandidat

Sistem melakukan pengecekan:

- Kandidat sesuai kategori.
- Kandidat sesuai periode.
- Kandidat sesuai cakupan pemilih.

Contoh:

```
BEM Fakultas
        |
        |
Cek Fakultas Pemilih
```

```
HIMA Prodi
        |
        |
Cek Program Studi Pemilih
```

---

# 7. Proses Submit Voting

Flow:

```
Pemilih Memilih Kandidat
 |
Klik Submit
 |
Sistem Validasi
 |
Cek Sudah Memilih?
 |
Jika belum
 |
Simpan Vote
 |
Simpan Participation
 |
Tampilkan Berhasil
```

---

# 8. Vote Storage Flow

Data yang disimpan:

## votes

Menyimpan:

- Kandidat pilihan.
- Periode.
- Kategori.


## voter_participations

Menyimpan:

- Pemilih.
- Periode.
- Kategori.
- Waktu memilih.


Hubungan:

```
Voter

 |
 |
Voter Participation

 |
 |
Vote

 |
 |
Candidate
```

---

# 9. Prevent Double Voting

Sistem mencegah voting ulang dengan:

1. Mengecek tabel voter_participations.
2. Membatasi satu pemilih dalam satu kategori dan periode.
3. Menggunakan transaksi database.

Flow:

```
Pemilih Submit
 |
 |
Cek Participation
 |
 |
Sudah Ada?
 |
 +---- Ya ----> Tolak Voting
 |
 |
Tidak
 |
 |
Simpan Vote
```

---

# 10. Result Flow

## Perhitungan Suara

```
votes
 |
 |
Kelompok berdasarkan kandidat
 |
 |
Hitung Jumlah
 |
 |
Tampilkan Hasil
```

---

# 11. Future Improvement Flow

Rencana pengembangan:

## Audit Log

Mencatat:

- Admin yang melakukan perubahan.
- Waktu perubahan.
- Aktivitas sistem.


## Security Enhancement

- Role permission lebih detail.
- Proteksi perubahan suara.
- Backup database.
- Monitoring aktivitas.

---

# Summary

Alur utama E-Coblos:

```
Admin Setup
      |
      |
Election Open
      |
      |
Voter Authentication
      |
      |
Voting Process
      |
      |
Vote Storage
      |
      |
Result Calculation
      |
      |
Publication
```

---

# Status

Dokumentasi alur sistem selesai.

Tahap berikutnya:

- Membuat System Architecture.
- Membuat ERD visual.
- Menentukan desain rebuild E-Coblos.

## Related Documents

- [[01-Requirement]]
- [[04-System-Architecture]]
- [[05-User-Flow]]
- [[15-Pemira-Flow-Audit]]
- [[17-Voting-Security-Audit]]
- [[20-Result-Management-Monitoring]]
- [[00-Overview]]

