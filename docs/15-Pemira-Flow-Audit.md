# Audit Flow Pemira End-to-End

## Ringkasan

Audit ini membandingkan flow pada `docs/05-User-Flow.md` dengan route, controller, middleware, dan model yang aktif. Tidak ada UI atau migration yang dibuat sebagai bagian dari audit.

## Flow Yang Sudah Berjalan

### Authentication

- Admin login melalui `/admin/login` dengan guard `web`.
- Voter login melalui `/login` dengan guard `voter` dan NIM.
- Voter nonaktif ditolak oleh `LoginRequest`.
- Session diregenerasi setelah login dan di-invalidate saat logout.
- Route `/dashboard`, `/pemilihan`, dan profile memakai `auth:voter`.
- Route admin memakai `auth:web`, `verified`, dan permission atau `super_admin`.

### Voting

- `VotingController` adalah jalur voting aktif.
- Kandidat disaring berdasarkan status periode `OPEN`, fakultas, dan prodi voter.
- Submit memakai transaction, `lockForUpdate()`, validasi eligibilitas, dan unique participation.
- `votes` tidak menyimpan identitas voter.

### Lifecycle Periode

Super Admin mengelola periode melalui `/admin/periods`. Status bergerak satu tahap per aksi: `DRAFT -> OPEN -> CLOSE -> FINALIZE -> PUBLISHED`. Service lifecycle mengunci baris periode dalam transaksi, menolak lebih dari satu periode `OPEN`, dan mensyaratkan kandidat serta minimal satu Admin KPU yang ditugaskan sebelum periode dibuka.

Penugasan panitia disimpan pada pivot `periode_panitia` dan hanya dapat diubah selama `DRAFT`. Admin KPU hanya dapat melihat dan mengelola kandidat pada periode yang ditugaskan selama `DRAFT`; dashboard operator menghitung data dari periode yang ditugaskan. Super Admin tetap memiliki akses global.

Transisi memperbarui `period_locks`: kandidat terkunci mulai `OPEN`, voting terkunci mulai `CLOSE`, dan hasil terkunci mulai `FINALIZE`. Endpoint kandidat menolak perubahan pada periode yang bukan `DRAFT`, serta mencegah penghapusan kandidat yang sudah memiliki suara.

Dashboard monitoring dan Result Management kini memilih periode secara eksplisit dan membatasi operator ke periode assignment. Partisipasi tampil sepanjang lifecycle tanpa membuka kandidat pilihan; agregat hasil tersedia untuk admin mulai `FINALIZE`, diekspor dengan permission `export_result`, dan tersedia untuk publik hanya pada `PUBLISHED` melalui `/hasil`.

## Gap Yang Ditemukan

| Area | Gap | Dampak |
|---|---|---|
| Period management | Lifecycle dan assignment tersedia bagi Super Admin | Approval workflow belum tersedia |
| Single active period | Lifecycle menolak membuka periode jika periode lain masih `OPEN` | Aturan perlu dipertahankan pada seluruh jalur administratif |
| Period lock | Lifecycle memperbarui `period_locks`; endpoint kandidat membatasi perubahan ke `DRAFT` | Data suara tidak diubah oleh penguncian ini |
| Admin scope | Kandidat dan dashboard operator dibatasi ke periode assignment | Endpoint laporan/export tambahan harus mengikuti scope yang sama |
| Export | CSV hasil tersedia untuk periode final dan role `export_result` | Format ekspor agregat; tidak memuat identitas voter |
| DPT | Enrolment voter per periode tersedia melalui `voter_periods` dan dikelola Super Admin | Perubahan enrolment dikunci setelah periode meninggalkan `DRAFT` |
| Legacy controller | `PemilihanController` masih menyimpan jalur voting alternatif | Risiko aturan berbeda jika route legacy diaktifkan kembali |

## Matriks Role

| Role | Saat ini | Kesenjangan |
|---|---|---|
| Super Admin | Kelola user, periode, assignment, dan lifecycle | Approval workflow belum tersedia |
| Admin KPU | Kelola kandidat pada periode assignment berstatus `DRAFT`; monitoring dan hasil ter-scope | Memiliki permission ekspor hasil final |
| Saksi | Dashboard monitoring dan hasil dibatasi ke periode assignment | Memiliki permission ekspor hasil final |
| Voter | Login, lihat kandidat, dan voting tersedia | Belum diverifikasi terhadap DPT periode tertentu |

## Rekomendasi Berurutan

1. Terapkan scope assignment yang sama pada endpoint laporan/export saat modul tersebut ditambahkan.
2. Lengkapi approval workflow dan kebijakan perubahan DPT untuk periode non-DRAFT.
3. Hapus atau isolasi controller legacy setelah test jalur aktif lengkap.

## Related Documents

- [[03-System-Flow.md]]
- [[05-User-Flow]]
- [[13-Authentication-Architecture]]
- [[16-DPT-Design]]
- [[17-Voting-Security-Audit]]
- [[18-Identity-DPT-Architecture]]
- [[20-Result-Management-Monitoring]]
- [[28-Pemira-Management-Super-Admin]]
- [[00-Overview]]

