# E-Coblos Design System Standardization

## Audit scope

Audit dilakukan pada `Navbar`, `Sidebar`, `Card`, `Button`, `Badge`, login pemilih, login admin, dashboard, landing page, dan wrapper authenticated. Backend, route, authentication, database, permission, dan flow voting tidak diubah.

## Design tokens

| Token | Value | Penggunaan |
|---|---|---|
| Primary | `#006B2D` | CTA utama, heading penting, navigasi aktif, identitas brand |
| Secondary | `#00A86B` | hover, highlight, progress, status aktif |
| Accent | `#F59E0B` | perhatian, status peringatan, indikator yang memerlukan tindakan |
| Background | `#F8FAFC` | canvas seluruh halaman |
| Card | `#FFFFFF` | panel, form, tabel, dan kartu statistik |

Token tersedia melalui Tailwind sebagai `primary`, `secondary`, `accent`, `canvas`, dan `card`. Alias `unusida-*` dipertahankan agar halaman legacy tetap kompatibel, tetapi nilainya sekarang mengikuti token standar.

## Hasil audit dan perubahan

- Navbar dan Sidebar memakai permukaan putih, border slate, state aktif secondary, dan breakpoint mobile dengan drawer.
- Card memakai radius `rounded-2xl`, border halus, background `card`, dan shadow ringan.
- Button memakai tinggi, radius, focus ring, disabled state, dan hover yang konsisten; varian primary, secondary, danger, dan subtle tetap tersedia.
- Badge memakai semantic tone yang konsisten: success/active, info, warning, danger, dan neutral.
- Landing, Voter Login, Admin Login, dan Dashboard memakai primary/secondary yang sama.
- Identitas role Super Admin, Admin KPU, Saksi, Bawaslu, dan Voter mengikuti komponen layout yang sama. Label role tetap berasal dari data backend.
- Layout menggunakan grid/flex responsif, drawer Sidebar mobile, dan panel yang dapat melipat pada lebar kecil.

## Validasi visual

Jalankan `npm run build` untuk memeriksa bundling frontend dan `php artisan test` untuk memastikan perubahan presentasi tidak memengaruhi perilaku aplikasi.

## Related Documents

- [[21-UI-Architecture]]
- [[22-Landing-UI-Migration]]
- [[23-Landing-Redesign]]
- [[24-Authentication-UI-Audit]]
- [[25-Voter-Login-UI]]
- [[26-Super-Admin-Dashboard-UI]]
- [[27-Brand-Identity-UI]]
- [[00-Overview]]

