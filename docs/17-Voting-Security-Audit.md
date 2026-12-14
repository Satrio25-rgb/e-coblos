# Final Voting Security Audit

## Kesimpulan

Jalur voting aktif memiliki baseline keamanan yang baik untuk double voting dan secret ballot, tetapi belum siap disebut final sebelum period scoping, period lock, dan perlindungan penghapusan suara diperkuat.

## Hasil Pemeriksaan

| Kontrol | Status | Bukti / Catatan |
|---|---|---|
| Double voting | Baik | Unique `(voter_id, periode_id, kategori_id)`, transaction, dan row lock |
| Vote modification | Sebagian | Tidak ada endpoint update/delete vote, tetapi FK `cascadeOnDelete` dapat menghapus vote secara tidak langsung |
| Secret ballot | Baik | `votes` hanya menyimpan candidate/periode/kategori; tidak ada `voter_id` atau NIM |
| Audit log ballot | Baik | `Vote` dan `VoterParticipation` tidak diaudit sebagai entity pilihan |
| Concurrent voting | Baik sebagai baseline | Transaction dan `lockForUpdate()` tersedia; belum ada load/concurrency test 500 user |
| Candidate consistency | Sebagian | Controller mengunci candidate, tetapi belum menjamin satu periode `OPEN` secara global |
| Period isolation | Risiko | Query index mengambil semua candidate pada status `OPEN` |
| DPT eligibility | Belum cukup | Hanya memakai `voters.is_active`, belum ada DPT per periode |

## Analisis Double Voting

Unique index yang diinginkan adalah:

```text
(voter_id, periode_id, kategori_id)
```

Migration tambahan saat ini sudah membuat index tersebut. `kategori_id` masih nullable pada schema lama; seluruh record voting sah harus selalu mengisinya. Desain DPT tidak mengubah constraint ini.

## Analisis Concurrent Voting

Flow aktif menjalankan satu transaction, mengunci kandidat, memeriksa status periode dan eligibilitas, lalu mengunci participation sebelum membuat vote anonim dan participation. Jika request paralel mengenai voter, periode, dan kategori yang sama, unique index menjadi lapisan terakhir terhadap race condition.

Simulasi 500 voter belum dijalankan karena membutuhkan load-test harness dan lingkungan database yang representatif. Rekomendasi pengujian: 500 voter berbeda, burst login, kategori sama, kategori berbeda, deadlock, lock wait timeout, rollback, dan rekonsiliasi jumlah vote versus participation secara agregat.

## Risiko Prioritas

### Tinggi

- Lebih dari satu periode `OPEN` dapat mencampur ballot.
- Penghapusan kandidat/periode/kategori dengan cascade dapat menghapus vote.
- Tidak ada period lock yang memblokir perubahan kandidat dan konfigurasi ketika voting berjalan.

### Sedang

- DPT belum terdaftar per periode.
- Index agregasi hasil belum diukur dengan `EXPLAIN`.
- Dashboard dan hasil belum selalu menerima `periode_id`.
- Queue, cache, dan session masih single-node defaults.

## Kontrol Yang Harus Dipertahankan

- Jangan menambahkan `voter_id`, NIM, IP, user agent, session ID, atau metadata identitas ke `votes`.
- Jangan mencatat payload pilihan pada audit log, cache, queue, atau telemetry.
- Jangan mengedit atau menghapus vote untuk koreksi biasa.
- Gunakan aggregate reconciliation per periode/kategori tanpa join identitas ke kandidat.

## Rekomendasi Tahap Berikutnya

1. Implementasikan single active period dan validasi lifecycle atomik.
2. Terapkan period lock dan kebijakan archive/non-cascade untuk data yang sudah memiliki suara.
3. Implementasikan `voter_periods` sebelum migration DPT production.
4. Tambahkan feature test cross-guard, permission, period isolation, inactive DPT, and duplicate voting.
5. Tambahkan concurrency/load test dengan target 500 concurrent users.
6. Ukur `EXPLAIN` sebelum menambahkan composite index untuk `periodes`, `candidates`, `votes`, dan `voter_participations`.

## Update Implementasi Hasil (2026-09-28)

Dashboard monitoring, Result Management, ekspor CSV agregat, dan arsip publik sekarang mengikuti lifecycle Pemira. Admin melihat hasil sejak `FINALIZE`; publik hanya melihat hasil `PUBLISHED`. Dashboard serta hasil operator dibatasi pada periode assignment.

Agregasi membaca `votes` per periode dan kandidat. Partisipasi dibaca terpisah untuk metrik turnout; tidak ada korelasi antara voter dan pilihan. Implementasi ini tidak mengubah tabel `votes`, route voting, maupun aturan partisipasi anonim. Lihat [[20-Result-Management-Monitoring]] untuk matriks akses dan endpoint.

## Related Documents

- [[08-Security-Design]]
- [[09-Security-ERD]]
- [[13-Authentication-Architecture]]
- [[15-Pemira-Flow-Audit]]
- [[16-DPT-Design]]
- [[18-Identity-DPT-Architecture]]
- [[20-Result-Management-Monitoring]]
- [[00-Overview]]

