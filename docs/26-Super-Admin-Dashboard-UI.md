# UI Dashboard Super Admin

## Implementasi

Halaman `resources/js/Pages/Admin/Dashboard.jsx` diperbarui menjadi dashboard pusat kendali Super Admin dengan Tailwind dan design system E-Coblos.

- Header menyapa user dari prop `auth.user` dan menampilkan status periode terpilih.
- Empat statistik memakai data backend yang tersedia: total DPT aktif, sudah memilih, belum memilih, dan status Pemira.
- Menu cepat difilter melalui role/permission yang sudah dikirim ke user. Tidak ada guard atau permission backend yang diubah.
- Panel aktivitas menampilkan login terakhir, aktivitas sistem, dan status import terakhir. Jika detail belum dikirim backend, UI menyatakan keterbatasan tersebut tanpa membuat data fiktif.
- Ringkasan hasil tetap mengikuti `resultsReady` dan data hasil dari controller.

## Route dan data

Halaman tetap menggunakan route `admin.dashboard` dan props `periods`, `selectedPeriod`, `statistics`, serta `results` dari `DashboardController`. Selector periode mempertahankan query `periode_id`.

Sidebar utama tetap berasal dari `AuthenticatedLayout`; item navigasi yang ditampilkan mengikuti role dan permission existing.

## Checklist screenshot

- [ ] Desktop: header gradient, empat stat card, menu cepat, dan activity panel tersusun dalam grid.
- [ ] Mobile: satu kolom, selector periode dan card tidak overflow.
- [ ] Role non-Super Admin hanya melihat menu cepat sesuai permission.
- [ ] Periode kosong menampilkan status yang jelas.
- [ ] Hasil belum muncul sebelum finalisasi.

## Related Documents

- [[20-Result-Management-Monitoring]]
- [[21-UI-Architecture]]
- [[28-Pemira-Management-Super-Admin]]
- [[29-Design-System-Standardization]]
- [[00-Overview]]

