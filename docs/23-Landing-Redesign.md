# Landing Redesign

## Desain lama

Landing sebelumnya merupakan salinan halaman Welcome dengan struktur panjang dan komponen lokal. Data tetap berasal dari `LandingController`, tetapi design system bersama belum dipakai secara konsisten.

## Desain baru

Landing sekarang memakai layout yang lebih fokus:

- Navbar dengan logo dan tombol Masuk Pemilih.
- Hero dengan status periode dan countdown.
- Tiga kartu statistik Pemira.
- Grid kartu kandidat yang responsif.
- Panduan tiga langkah.
- CTA hasil Pemira ketika hasil sudah dipublikasikan.
- Footer ringkas.

## Component yang digunakan

`Navbar`, `Card`, `Button`, `Badge`, `Countdown`, dan `StatusBanner` dari `resources/js/Components`.

## Perubahan UI

- Warna utama menggunakan `#00450d`, sekunder `#1b5e20`, dan aksen `#00a878`.
- Font tetap Inter melalui design system Tailwind.
- Layout memakai grid responsive untuk desktop, tablet, dan mobile.
- Kandidat, periode, statistik, dan hasil tetap menggunakan props backend yang sama.

## Screenshot checklist

- Navbar dan tombol login pada mobile serta desktop.
- Hero dengan status dan countdown.
- Statistik dalam tiga kartu.
- Kartu kandidat dengan foto, kategori, visi, dan tombol detail.
- CTA hasil hanya saat hasil published tersedia.
- Footer dan kontras warna pada layar kecil.

## Validasi

`npm.cmd run build` berhasil setelah redesign. Tidak ada perubahan pada controller, route, database, authentication, atau voting flow.

## Related Documents

- [[21-UI-Architecture]]
- [[22-Landing-UI-Migration]]
- [[27-Brand-Identity-UI]]
- [[29-Design-System-Standardization]]
- [[00-Overview]]

