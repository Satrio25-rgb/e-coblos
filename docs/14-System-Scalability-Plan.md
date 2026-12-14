# System Scalability Plan

## Tujuan

Menilai kesiapan E-Coblos untuk pemira dengan 500+ pengguna bersamaan tanpa mengorbankan secret ballot, konsistensi suara, atau kontrol akses.

Penilaian ini berdasarkan schema dan kode yang berjalan pada 24 September 2026. Tidak ada migration baru atau perubahan database yang dibuat sebagai bagian dari audit ini.

## 1. Readiness Summary

| Area | Kondisi saat ini | Penilaian |
|---|---|---|
| Database engine | MySQL/InnoDB | Sesuai untuk transaksi voting |
| Anti double vote | Transaction, `lockForUpdate`, unique composite participation | Baik, perlu concurrency test |
| Foreign key | Tersedia pada core voting | Baik, tetapi cascade delete pada votes berisiko |
| Query indexes | FK indexes dan unique participation tersedia | Cukup untuk baseline, perlu composite indexes terukur |
| Cache | Default `file` | Tidak ideal untuk multi-instance |
| Queue | Default `sync` | Tidak cocok untuk export/report berat |
| Session | Default `file`, HttpOnly, SameSite Lax | Cukup single node; gunakan Redis/shared store untuk scale-out |
| Login security | Voter rate limit; admin rate limit ditambahkan | Baik sebagai baseline, perlu monitoring lockout |
| Observability | Belum ada dashboard health/active user/failed login | Gap operasional |

## 2. Database Optimization

### Kontrol yang sudah ada

- Primary key pada semua tabel inti.
- Foreign key dan index otomatis pada `candidate_id`, `periode_id`, `kategori_id`, `voter_id`, dan relasi akademik.
- Unique `(voter_id, periode_id, kategori_id)` pada `voter_participations` mencegah double voting.
- Transaksi pada submit voting.
- `lockForUpdate()` pada kandidat dan partisipasi untuk mencegah race condition.

### Temuan

- `periodes` belum memiliki index status. Query periode aktif memakai filter `status = OPEN` dan perlu dipantau dengan `EXPLAIN`.
- `candidates` belum memiliki composite index yang secara langsung mendukung filter periode/kategori/scope.
- `votes` hanya memiliki index FK terpisah; agregasi hasil per periode/kategori/kandidat dapat membutuhkan composite index.
- `voter_participations.kategori_id` masih nullable secara schema lama. Unique behavior dengan `NULL` perlu diuji pada database yang digunakan.
- Foreign key `votes` memakai cascade delete. Operasi admin tidak boleh menghapus kandidat/periode yang telah memiliki suara tanpa archive/approval policy.
- Dashboard menghitung agregat global dan perlu scoping periode sebelum data besar.

### Rekomendasi tanpa perubahan langsung

Ukur query nyata terlebih dahulu, kemudian siapkan migration terpisah hanya bila diperlukan:

```text
periodes(status, id)
candidates(periode_id, kategori_id, fakultas_id, prodi_id)
votes(periode_id, kategori_id, candidate_id)
voter_participations(periode_id, kategori_id, voter_id)
```

Jangan menambahkan index spekulatif pada production tanpa `EXPLAIN`, cardinality, dan pengujian beban.

## 3. Voting Concurrency

Alur voting saat ini sudah memakai transaction dan row lock:

1. Kandidat diambil dengan `lockForUpdate()`.
2. Status periode dan eligibilitas voter diperiksa.
3. Participation dicari dengan `lockForUpdate()`.
4. Vote anonim dan participation dibuat dalam transaksi yang sama.
5. Unique constraint menjadi lapisan terakhir terhadap request paralel.

Untuk 500+ concurrent users:

- Gunakan InnoDB dan connection pool yang terukur.
- Jaga transaksi tetap pendek; jangan melakukan upload, HTTP call, atau pekerjaan berat di dalam transaksi.
- Uji 2-10 request paralel untuk voter/kategori yang sama.
- Pantau deadlock, lock wait timeout, connection saturation, dan rollback rate.
- Jangan memasukkan voter identity ke tabel `votes`, cache key ballot, log aplikasi, atau telemetry.

## 4. Cache

### Kandidat untuk cache

- Periode aktif: cache singkat dengan key versi periode.
- Kategori: cache lebih lama karena master data jarang berubah.
- Kandidat publik: cache berdasarkan `periode_id` dan scope akademik.

Contoh strategi:

```php
Cache::remember(
    "periode:{$periodeId}:candidates:{$scopeKey}",
    now()->addSeconds(30),
    fn () => Candidate::query()->...->get()
);
```

### Aturan cache keamanan

- Jangan cache payload voting personal yang berisi voter identity.
- Jangan cache hasil query yang dapat menggabungkan identitas dengan pilihan.
- Invalidate cache saat kandidat/periode berubah melalui observer/event.
- Untuk multi-instance, gunakan Redis shared cache, bukan `file` atau `array` store.
- Cache hasil read-only; source of truth tetap database.

## 5. Queue

Pekerjaan yang cocok dipindah ke Laravel Queue:

- Export PDF.
- Export Excel/CSV besar.
- Laporan rekapitulasi.
- Rekonsiliasi agregat per periode.
- Pengiriman notifikasi administratif.
- Backup atau integrity verification batch.

Konfigurasi saat audit masih `QUEUE_CONNECTION=sync`, sehingga pekerjaan berat menahan request HTTP. Production sebaiknya menggunakan Redis atau database queue dengan worker terpisah, retry policy, failed job monitoring, dan idempotent job.

Jangan memasukkan pilihan individual atau relasi voter-kandidat ke payload queue. Export hasil hanya boleh membawa agregat anonim sesuai permission.

## 6. Session, Cache, dan Deployment

Baseline saat ini:

- Session driver: `file`.
- Cache default: `file`.
- Queue default: `sync`.
- Cookie HttpOnly: aktif.
- SameSite: `lax`.
- Secure cookie: bergantung environment.

Untuk lebih dari satu application node:

- Redis untuk session, cache, dan queue.
- Sticky session hanya sebagai fallback, bukan desain utama.
- Shared storage untuk upload kandidat atau object storage.
- HTTPS terminasi di load balancer dan `SESSION_SECURE_COOKIE=true`.
- Health check database, Redis, queue worker, disk, dan latency.

## 7. Security Readiness

- Rate limit voter: 5 percobaan berdasarkan NIM + IP.
- Rate limit admin: 5 percobaan per menit berdasarkan email + IP.
- Session regenerate setelah login.
- Session invalidate dan CSRF token regenerate saat logout.
- Password menggunakan hashing Laravel.
- Public registration ditutup karena DPT dan role harus dikelola admin.
- Voter nonaktif ditolak.
- Permission middleware membatasi route admin.
- Audit log menyaring password, token, voter identity, selections, dan candidate identity dari konteks sensitif.

Rekomendasi lanjutan:

- MFA untuk admin.
- Account lockout policy yang tercatat di `login_histories`.
- Password reset yang tidak kembali ke password NIM secara permanen.
- Security headers dan HTTPS enforcement.
- Secret rotation untuk application key/integrations.
- Dependency scanning dan backup restore drill.

## 8. Monitoring Dashboard

Dashboard Super Admin yang direkomendasikan:

| Metric | Sumber/indikator |
|---|---|
| Active user | Session/Redis presence atau heartbeat anonim |
| Failed login | `login_histories` status failed/locked out |
| Vote rate | Jumlah vote per menit, agregat periode saja |
| System health | DB latency, Redis, queue depth, disk, error rate |
| Lock contention | Deadlock, lock wait timeout, transaction rollback |
| Queue health | Pending, failed, retry count |
| Audit volume | Jumlah audit per module tanpa data sensitif |

Monitoring tidak boleh menampilkan pasangan voter dan candidate. Rate vote hanya boleh agregat per periode/kategori atau interval waktu yang tidak mengungkap pilihan individual.

## 9. Load Test Plan

Sebelum pemira:

1. Baseline 50, 100, 250, dan 500 concurrent sessions.
2. Campurkan read landing/candidate, login, dashboard, dan voting submit.
3. Ukur p95/p99 latency, throughput, error rate, DB CPU, connection count, lock wait, dan queue lag.
4. Uji burst login pada awal pemilihan.
5. Uji concurrent vote pada kategori berbeda dan satu voter/kategori yang sama.
6. Verifikasi jumlah participation tetap unik dan jumlah vote tetap konsisten secara anonim.
7. Pastikan audit tidak menyimpan `voter_id`, NIM, selections, atau hubungan voter-kandidat.

Kriteria minimum harus disepakati dengan kapasitas server, tetapi error rate voting harus mendekati nol dan setiap error harus dapat dibedakan antara validation, duplicate participation, deadlock retry, dan infrastructure failure.

## 10. Prioritas Tindak Lanjut

### P0 sebelum production

- Selaraskan test auth dengan guard voter/admin yang sebenarnya.
- Tambahkan listener login history untuk admin dan voter.
- Uji concurrency voting dan deadlock retry.
- Scope dashboard dan hasil dengan `periode_id`.
- Jalankan load test 500 concurrent users.
- Aktifkan HTTPS dan secure session cookie.

### P1

- Redis untuk session/cache/queue.
- Composite indexes berdasarkan hasil `EXPLAIN`.
- Queue worker untuk export/report.
- Monitoring Super Admin dan alert failed login/queue/deadlock.

### P2

- MFA admin.
- DPT enrolment per periode.
- Immutable backup dan restore drill.
- Vote integrity verification batch.

## Related Documents

- [[04-System-Architecture]]
- [[06-Database-Design]]
- [[17-Voting-Security-Audit]]
- [[20-Result-Management-Monitoring]]
- [[00-Overview]]

