# Database Design E-Coblos

## Database Information

Database yang digunakan:

**Database Name:**  
`e_coblos_v2`

**Database Engine:**  
MySQL

**Server Development:**  
Laragon

---

# Database Overview

Database E-Coblos digunakan untuk menyimpan seluruh data yang berhubungan dengan sistem pemilihan elektronik.

Data utama yang dikelola:

- Data pengguna sistem.
- Data pemilih.
- Data kandidat.
- Data periode pemilihan.
- Data suara.
- Data akademik pemilih.

---

# Entity Relationship Overview

```
users
  |
  |
voters
  |
  |
votes
  |
  |
candidates
```

Relasi utama:

- User memiliki data pemilih.
- Pemilih memberikan suara.
- Suara terhubung dengan kandidat yang dipilih.

---

# Database Tables

## 1. users

### Fungsi

Menyimpan data akun pengguna sistem.

Pengguna dapat berupa:

- Admin
- Pemilih


### Data utama

| Field | Keterangan |
|---|---|
| id | Primary key |
| name | Nama pengguna |
| email | Email pengguna |
| password | Password terenkripsi |
| role | Hak akses pengguna |


---

# 2. voters

### Fungsi

Menyimpan data pemilih yang memiliki hak suara.


### Relasi

```
users
 |
 |
voters
```


### Data yang disimpan

- Identitas pemilih.
- Nomor identitas mahasiswa.
- Status pemilih.
- Hubungan dengan akun pengguna.

---

# 3. candidates

### Fungsi

Menyimpan data kandidat yang mengikuti pemilihan.


### Data yang disimpan

- Nama kandidat.
- Foto kandidat.
- Informasi kandidat.
- Kategori kandidat.


### Relasi

```
candidates
     |
     |
    votes
```

---

# 4. votes

### Fungsi

Menyimpan data suara yang diberikan oleh pemilih.


### Relasi

```
voters
 |
 |
votes
 |
 |
candidates
```


### Aturan sistem

- Satu pemilih hanya dapat memberikan satu suara.
- Setiap suara harus memiliki kandidat tujuan.
- Data suara tidak boleh berubah setelah voting selesai.

---

# 5. voter_participations

### Fungsi

Menyimpan status partisipasi pemilih.


Digunakan untuk:

- Mengecek apakah pemilih sudah melakukan voting.
- Mencegah pemilih melakukan voting ulang.
- Melihat tingkat partisipasi pemilih.

---

# 6. periods

### Fungsi

Menyimpan periode pemilihan.


Contoh data:

- Nama pemilihan.
- Tahun pemilihan.
- Tanggal mulai.
- Tanggal selesai.
- Status aktif/nonaktif.


---

# 7. fakultas

### Fungsi

Menyimpan data fakultas.


Contoh:

- Fakultas Teknik.
- Fakultas Ekonomi.
- Fakultas Ilmu Komputer.


---

# 8. prodis

### Fungsi

Menyimpan data program studi.


### Relasi

```
fakultas
 |
 |
prodis
```


Satu fakultas dapat memiliki beberapa program studi.

---

# 9. kategoris

### Fungsi

Menyimpan kategori dalam sistem pemilihan.


Digunakan untuk:

- Mengelompokkan kandidat.
- Mengatur jenis pemilihan.

---

# 10. Laravel Migration

Struktur database berasal dari:

```
database/migrations
```

Setiap perubahan database harus dilakukan menggunakan Laravel Migration agar struktur database tetap terdokumentasi.

---

# Database Security

Perhatian khusus:

- Password disimpan menggunakan hashing.
- Hak akses pengguna menggunakan role.
- Voting harus memiliki validasi.
- Pemilih tidak boleh melakukan voting lebih dari satu kali.
- Data suara harus memiliki audit yang jelas.

---

# Database Improvement Plan

Rencana pengembangan ulang:

1. Review seluruh tabel lama.
2. Membuat Entity Relationship Diagram (ERD).
3. Mengevaluasi tabel yang masih diperlukan.
4. Menambahkan keamanan voting.
5. Membuat dokumentasi setiap perubahan database.

---

# Status

Database lama berhasil dipetakan.

Tahap selanjutnya:

- Analisis migration Laravel.
- Membuat ERD.
- Mendesain database versi baru E-Coblos.

## Related Documents

- [[02.1-Migration-Analysis.md]]
- [[06-Database-Design]]
- [[07-Seed-Data]]
- [[09-Security-ERD]]
- [[10-Security-Migration-Plan]]
- [[16-DPT-Design]]
- [[18-Identity-DPT-Architecture]]
- [[00-Overview]]

