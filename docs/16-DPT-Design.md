# Desain DPT Per Periode

## Temuan Audit

`voters` adalah master mahasiswa global. `voters.is_active` merupakan status akun global, bukan hak pilih untuk Pemira tertentu. `voter_participations` merekam penggunaan hak suara, bukan daftar pemilih sebelum pemilihan.

Migration `2026_09_25_000001_create_voter_periods_table.php` telah menerapkan tabel enrolment per periode dengan unique constraint `(voter_id, periode_id)` dan index `(periode_id, status)`. Relasi ini mendukung komposisi DPT berbeda antarperiode tanpa menambahkan identitas pemilih ke tabel `votes`.

## Status Implementasi Manajemen DPT

- Super Admin mengelola enrolment melalui `/admin/dpt`; endpoint dilindungi `auth:web` dan middleware `super_admin`.
- Import Excel `.xlsx`/`.xls` dan CSV menerima header `NIM`, `Nama`, `Prodi` (wajib) serta `Email` (opsional). CSV mendukung delimiter koma, titik koma, dan tab.
- NIM yang sudah ada dipakai sebagai master tanpa menimpa profil mahasiswa. NIM baru membuat akun voter dengan password awal berupa NIM.
- Import berjalan atomik, maksimum 10.000 baris, dan mengaktifkan atau mengaktifkan kembali enrolment periode terpilih. Enrolment aktif yang diimpor ulang tidak diduplikasi.
- Perubahan DPT hanya tersedia selama periode `DRAFT`; periode dikunci dalam transaksi saat import atau perubahan status.
- Import dan perubahan status dicatat pada audit log tanpa NIM atau voter ID.
- Jalur login dan voting serta struktur tabel `votes` tidak diubah oleh manajemen ini.

## Rancangan Relasi

```mermaid
erDiagram
    VOTERS ||--o{ VOTER_PERIODS : enrolled
    PERIODES ||--o{ VOTER_PERIODS : contains
    PRODIS ||--o{ VOTERS : owns

    VOTERS {
        bigint id PK
        string nim UK
        string nama
        bigint prodi_id FK
        boolean is_active
    }

    PERIODES {
        bigint id PK
        string nama
        string status
    }

    VOTER_PERIODS {
        bigint id PK
        bigint voter_id FK
        bigint periode_id FK
        string status "ACTIVE or INACTIVE"
        timestamp created_at
    }
```

## Tabel `voter_periods`

| Kolom | Aturan |
|---|---|
| `id` | Primary key |
| `voter_id` | Foreign key ke `voters`, wajib |
| `periode_id` | Foreign key ke `periodes`, wajib |
| `status` | Enum atau string terbatas `ACTIVE` / `INACTIVE` |
| `created_at` | Waktu enrolment atau import DPT |
| `updated_at` | Waktu perubahan status, direkomendasikan |

Tambahkan unique constraint pada `(voter_id, periode_id)`. Index tambahan pada `(periode_id, status)` mendukung pengambilan DPT aktif.

## Aturan Bisnis

1. Voter dapat terdaftar pada banyak periode tanpa menduplikasi identitas master.
2. Satu voter hanya boleh memiliki satu baris enrolment untuk satu periode.
3. Hanya enrolment berstatus `ACTIVE` yang boleh login atau voting pada periode tersebut, sesuai kebijakan produk.
4. Perubahan status DPT setelah periode `OPEN` harus dibatasi, diaudit, dan idealnya memerlukan approval.
5. `voters.is_active = false` tetap menjadi kill switch akun global, sedangkan `voter_periods.status` menjadi hak pilih per periode.
6. `voter_participations` tetap dipertahankan sebagai bukti bahwa hak suara kategori tertentu sudah digunakan.
7. `votes` tetap anonim dan tidak boleh memiliki `voter_id` atau foreign key ke `voter_periods`.

## Batas Perubahan

Implementasi manajemen hanya membaca dan menulis `voters` serta `voter_periods` dan tidak mengubah tabel `votes` maupun proses voting. DPT dikunci saat periode meninggalkan `DRAFT`; approval workflow untuk perubahan setelah periode dibuka belum disediakan karena perubahan tersebut ditolak.

## Related Documents

- [[06-Database-Design]]
- [[09-Security-ERD]]
- [[15-Pemira-Flow-Audit]]
- [[17-Voting-Security-Audit]]
- [[18-Identity-DPT-Architecture]]
- [[00-Overview]]

