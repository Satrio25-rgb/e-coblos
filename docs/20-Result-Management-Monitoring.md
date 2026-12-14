# Result Management & Dashboard Monitoring

## Tujuan

Modul menyediakan monitoring partisipasi per periode, rekapitulasi suara agregat, ekspor CSV hasil final, dan arsip hasil publik. Fitur membaca lifecycle periode yang sudah ada dan tidak menyediakan edit atau penghapusan suara.

## Aturan Visibilitas

| Status periode | Dashboard admin | Hasil admin | Ekspor CSV | Hasil publik |
|---|---|---|---|---|
| `DRAFT` | DPT, kandidat, partisipasi yang tersedia | Ditahan | Ditolak | Tidak tersedia |
| `OPEN` | DPT dan partisipasi | Ditahan | Ditolak | Tidak tersedia |
| `CLOSE` | DPT dan partisipasi | Menunggu finalisasi | Ditolak | Tidak tersedia |
| `FINALIZE` | Metrik periode dan hasil agregat | Tersedia | Tersedia bagi role berizin | Tidak tersedia |
| `PUBLISHED` | Metrik periode dan hasil agregat | Tersedia | Tersedia bagi role berizin | Tersedia |

Publikasi hasil tetap dilakukan melalui transisi lifecycle `FINALIZE -> PUBLISHED` di manajemen periode. Endpoint hasil hanya membaca status; tidak ada endpoint alternatif yang dapat melewati transisi tersebut.

## Endpoint dan Scope

- `GET /admin/dashboard?periode_id={id}` menampilkan satu periode. Super Admin dapat memilih seluruh periode; Admin KPU, Saksi, dan Bawaslu hanya melihat periode yang ditugaskan.
- `GET /admin/results?periode_id={id}` menampilkan tabel agregat setelah `FINALIZE`, dengan scope assignment yang sama.
- `GET /admin/results/export?periode_id={id}` menghasilkan CSV agregat. Endpoint memerlukan `export_result`, periode yang ditugaskan (kecuali Super Admin), dan status `FINALIZE` atau `PUBLISHED`.
- `GET /hasil?periode_id={id}` hanya menerima periode `PUBLISHED`. Tanpa parameter, halaman memilih periode publik terbaru.

## Perhitungan dan Secret Ballot

Suara dihitung dari `votes` dengan agregasi `COUNT(*)` per `candidate_id`, dibatasi oleh `periode_id`. Kandidat mengelompokkan hasil ke kategori; persentase menggunakan total suara kategori. Hasil tertinggi ditampilkan sebagai pemenang perolehan, sedangkan nilai maksimum yang sama ditandai seri.

Partisipasi dashboard dihitung terpisah dari `voter_participations` menggunakan jumlah voter unik. Query agregat hasil tidak membaca `voter_participations` dan tidak melakukan join ke identitas pemilih.

Tidak ada perubahan schema `votes`, penambahan `voter_id`/NIM, koreksi ballot, atau payload pilihan pada log. Ekspor CSV hanya berisi kategori, nomor urut, pasangan calon, jumlah suara, persentase, dan status hasil.

## Validasi

Feature test mencakup:

- hasil disembunyikan sebelum `FINALIZE` dan dihitung setelah finalisasi;
- monitoring serta hasil operator dibatasi ke periode assignment;
- publik hanya dapat membaca periode `PUBLISHED`;
- ekspor memerlukan permission dan lifecycle final;
- props hasil tidak membawa identitas voter.

Jalankan dengan `php artisan test --filter=ResultManagementTest`. Seluruh suite juga perlu dijalankan sebelum rilis.

## Related Documents

- [[11-RBAC-Implementation]]
- [[12-Audit-Log-Implementation]]
- [[14-System-Scalability-Plan]]
- [[15-Pemira-Flow-Audit]]
- [[17-Voting-Security-Audit]]
- [[28-Pemira-Management-Super-Admin]]
- [[00-Overview]]

