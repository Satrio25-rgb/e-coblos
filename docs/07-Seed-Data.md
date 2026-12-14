# Seed Data System

## 1. Tujuan

Seed data digunakan untuk menyediakan data awal sistem E-Coblos tanpa melakukan input manual melalui database.

Sistem dirancang untuk mendukung multi-periode. Data pemilihan lama tidak perlu dihapus ketika periode baru dibuat, karena kandidat dan suara terikat pada `periode_id` masing-masing.

Seeder menggunakan operasi `firstOrCreate` dan `updateOrCreate`. Seeder tidak menjalankan penghapusan data dan dapat dijalankan kembali untuk memperbarui data contoh yang sama.

## 2. Struktur Data Awal

### Periode

Seeder membuat atau memperbarui periode berikut:

- **Nama periode**: `Pemira UNUSIDA 2026`
- **Status periode**: `OPEN`
- **Tanggal mulai**: `2026-09-01`
- **Tanggal selesai**: `2026-09-30`

Aturan status periode:

- `OPEN` = pemilihan sedang berjalan
- `PUBLISHED` = hasil diumumkan
- `CLOSE` = pemilihan selesai
- `FINALIZE` = rekap final
- `DRAFT` = persiapan

Satu kandidat selalu memiliki `periode_id`, sehingga kandidat dari periode 2026 dapat tetap tersimpan ketika periode 2027 dibuat.

### Kategori

Seeder menggunakan kategori yang sudah ditentukan oleh enum migration dan dipakai oleh alur voting:

- `PRESMA` = Presiden Mahasiswa
- `DPM` = Dewan Perwakilan Mahasiswa
- `BEM_FAKULTAS` = BEM Fakultas
- `HIMA_PRODI` = HIMA Program Studi

Kategori berasal dari tabel `kategoris` dan bukan hardcoded di frontend. Halaman publik menerima daftar kategori dari `LandingController` untuk membentuk filter kandidat.

Catatan: permintaan kategori bebas seperti “Wakil Presiden Mahasiswa” tidak dapat disimpan sebagai nilai `nama` baru karena migration membatasi kolom tersebut pada enum `PRESMA`, `DPM`, `BEM_FAKULTAS`, dan `HIMA_PRODI`. Migration tidak diubah; kategori yang tersedia tetap mengikuti kontrak database dan controller voting.

### Fakultas dan Program Studi

Seeder membuat contoh data:

- Fakultas Teknik
  - Teknik Informatika
  - Sistem Informasi
- Fakultas Ekonomi
  - Manajemen

Hubungan data:

```text
Fakultas
    |
    v
Program Studi
    |
    +--> Voter
    |
    +--> Kandidat
```

### Kandidat

Seeder membuat beberapa kandidat contoh dengan field:

- `nama_paslon`
- `nomor_urut`
- `foto`
- `visi`
- `misi`
- `periode_id`
- `kategori_id`
- `fakultas_id` untuk kandidat `BEM_FAKULTAS`
- `prodi_id` untuk kandidat `HIMA_PRODI`

Foto awal bernilai `null`, sehingga frontend dapat menampilkan fallback ketika file foto belum diunggah.

Kandidat terikat pada satu periode pemilihan melalui `periode_id`. Dengan demikian, periode lama dan seluruh kandidatnya tetap tersimpan ketika periode baru dibuat.

### Voter

Seeder juga membuat satu akun voter contoh untuk pengujian:

- NIM: `202612345`
- Password: `password123`
- Program studi: Teknik Informatika
- Status: aktif

Password disimpan menggunakan hash Laravel. Seeder tidak membuat akun admin karena pembuatan admin bukan kebutuhan data kandidat dan periode awal.

## 3. Relasi Database

```mermaid
erDiagram

    PERIODES ||--o{ CANDIDATES : memiliki
    KATEGORIS ||--o{ CANDIDATES : mengelompokkan
    FAKULTAS ||--o{ PRODIS : memiliki
    PRODIS ||--o{ VOTERS : memiliki
    FAKULTAS ||--o{ CANDIDATES : membatasi
    PRODIS ||--o{ CANDIDATES : membatasi

    PERIODES {
        bigint id PK
        string nama
        enum status
        date start_date
        date end_date
    }

    KATEGORIS {
        bigint id PK
        enum nama
        string level
    }

    FAKULTAS {
        bigint id PK
        string nama_fakultas
    }

    PRODIS {
        bigint id PK
        bigint fakultas_id FK
        string nama_prodi
    }

    CANDIDATES {
        bigint id PK
        bigint periode_id FK
        bigint kategori_id FK
        bigint fakultas_id FK
        bigint prodi_id FK
        int nomor_urut
        string nama_paslon
        string foto
        text visi
        text misi
    }

    VOTERS {
        bigint id PK
        bigint prodi_id FK
        string nim
        string nama
        boolean is_active
    }
```

## 4. File Seeder

Seeder utama berada di:

`database/seeders/DatabaseSeeder.php`

Seeder dipanggil oleh command Laravel standar:

```bash
php artisan db:seed
```

Untuk menjalankan hanya seeder utama secara eksplisit:

```bash
php artisan db:seed --class=Database\\Seeders\\DatabaseSeeder
```

Perintah di atas tidak menjalankan `migrate:fresh` dan tidak menghapus data existing.

## 5. Catatan Multi-Periode

- Periode baru dapat ditambahkan tanpa menghapus periode sebelumnya.
- Kandidat baru harus menggunakan `periode_id` periode yang sesuai.
- Kandidat dari periode berbeda tidak boleh dicampur dalam satu landing page atau surat suara.
- Status `OPEN` digunakan oleh proses voting untuk menentukan periode pemilihan yang sedang berjalan.
- Pencegahan beberapa periode `OPEN` sekaligus tetap merupakan tanggung jawab validasi aplikasi atau aturan database; migration saat ini tidak diubah oleh seeder.

## Related Documents

- [[02-Database]]
- [[06-Database-Design]]
- [[09-Security-ERD]]
- [[00-Overview]]

