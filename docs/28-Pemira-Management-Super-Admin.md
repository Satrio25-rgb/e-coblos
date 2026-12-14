# Super Admin Pemira Management

## Cakupan

Modul ini mengintegrasikan UI Inertia dan backend untuk siklus pengelolaan Pemira:

1. membuat periode baru;
2. mengubah detail selama status `DRAFT`;
3. menugaskan panitia pada periode `DRAFT`;
4. membuka voting (`OPEN`), menutup (`CLOSE`), finalisasi (`FINALIZE`), dan publikasi (`PUBLISHED`);
5. menampilkan catatan audit administratif.

## Route dan komponen

- `GET /admin/periods` → `Admin\\Periods\\Index`.
- `POST /admin/periods` → membuat periode `DRAFT`.
- `PUT /admin/periods/{periode}` → mengubah detail draft.
- `PUT /admin/periods/{periode}/panitia` → sinkronisasi panitia.
- `POST /admin/periods/{periode}/transition` → kontrol status melalui `PeriodeLifecycleService`.
- `GET /admin/audit-logs` → `Admin\\AuditLogs\\Index`, difilter permission `view_audit_log`.

Semua route administrasi tetap menggunakan guard `web`, middleware `verified`, dan permission existing. Pembukaan periode tetap memvalidasi kandidat, minimal satu Admin KPU, dan larangan dua periode `OPEN` bersamaan.

## Audit log

`PeriodeObserver` mencatat pembuatan, perubahan detail, dan perubahan status periode. `AuditLogger` menyimpan actor, modul, aksi, perubahan sebelum/sesudah, waktu, IP, dan user agent; field sensitif disanitasi. Halaman Audit Log menyediakan filter modul/aksi dan pagination.

## Obsidian checklist

- [ ] Buat periode dari tombol **Buat periode**.
- [ ] Lengkapi kandidat dan Admin KPU sebelum membuka voting.
- [ ] Gunakan transisi status satu tahap pada satu waktu.
- [ ] Verifikasi aksi `CREATE_PERIODE`, `UPDATE_PERIODE`, dan `CHANGE_PERIODE_STATUS` di Audit Log.
- [ ] Pastikan hasil hanya dibuka setelah `FINALIZE`/`PUBLISHED`.

## Related Documents

- [[11-RBAC-Implementation]]
- [[12-Audit-Log-Implementation]]
- [[15-Pemira-Flow-Audit]]
- [[16-DPT-Design]]
- [[20-Result-Management-Monitoring]]
- [[26-Super-Admin-Dashboard-UI]]
- [[00-Overview]]

