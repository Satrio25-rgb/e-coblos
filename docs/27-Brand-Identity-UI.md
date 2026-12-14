# Brand Identity UI

## Asset resmi

Logo resmi UNUSIDA disimpan di `resources/images/unusida-logo.png` dan digunakan melalui komponen `resources/js/Components/BrandLogo.jsx`. Asset dipakai apa adanya sehingga bentuk dan warnanya tidak diubah; PNG mempertahankan transparansi.

## Area penggunaan

Logo diterapkan pada:

- login voter (`resources/js/Pages/Auth/Login.jsx`), desktop dan mobile;
- login admin (`resources/js/Pages/Admin/Auth/Login.jsx`);
- navbar landing/public melalui `resources/js/Components/Navbar.jsx`;
- sidebar dashboard melalui `resources/js/Components/Sidebar.jsx`.

Ukuran menggunakan kelas responsif Tailwind dengan `object-contain`, sehingga logo tetap proporsional di desktop, tablet, dan mobile.

## Konsistensi brand

Warna antarmuka tetap mengikuti E-Coblos: primary `#00450d`, secondary `#1b5e20`, dan accent `#00a878`. Teks UI menggunakan Inter dari konfigurasi Tailwind proyek. Placeholder “EC” tidak lagi digunakan di area yang tercantum di atas.

## Related Documents

- [[21-UI-Architecture]]
- [[22-Landing-UI-Migration]]
- [[24-Authentication-UI-Audit]]
- [[25-Voter-Login-UI]]
- [[29-Design-System-Standardization]]
- [[00-Overview]]

