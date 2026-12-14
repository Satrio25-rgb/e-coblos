# UI Architecture E-Coblos

## Design System

- Primary: `#00450d`; secondary: `#1b5e20`.
- Typography: Inter, with Tailwind utility classes.
- Shared primitives: `Navbar`, `Sidebar`, `Card`, `Button`, `Modal`, `Table`, `Badge`, `Countdown`, and `StatusBanner`.

## Page Structure

The existing Inertia route contracts remain the source of truth. Public landing is rendered by `Welcome`; voter voting is `Voting/Index`; administration uses `Admin/Dashboard`, `Admin/Dpt/Index`, `Admin/Candidates/*`, and `Admin/Results/Index`.

## Role Based UI

`AuthenticatedLayout` builds menu entries from the authenticated role and available permissions. Backend middleware remains authoritative for access; menu visibility is only a navigation aid.

## Component Mapping

Cards and banners use `Card` and `StatusBanner`; state labels use `Badge`; tabular data can use `Table`; actions use `Button`; time windows use `Countdown`.

## Admin Sidebar

Sidebar dashboard admin menggunakan tema putih dengan background `#F8FAFC`, border kanan `#E2E8F0`, dan bayangan halus agar terpisah dari area konten. Header branding berupa card `#ECFDF5` menampilkan logo UNUSIDA, nama E-Coblos, dan teks UNUSIDA Admin Panel.

Menu dikelompokkan menjadi Menu Utama, Administrasi, dan Monitoring. Item memiliki tinggi, radius, padding horizontal, serta alignment ikon yang konsisten. State default memakai teks `#475569` dan ikon `#64748B`; hover memakai `#F1F5F9`. Item aktif memakai background `#DCFCE7`, teks dan ikon `#047857`, serta border kiri `#10B981`.

Menu tetap mengikuti item dan permission yang diberikan `AuthenticatedLayout`. Sidebar tetap statis pada desktop dan memakai drawer pada mobile. Header kanan menampilkan avatar, nama pengguna, dan label role; badge role tambahan pada header halaman dihilangkan agar role tidak ditampilkan dua kali.

## Fixed Application Shell

`AuthenticatedLayout` menggunakan shell tetap dengan tinggi viewport:

- Navbar fixed di bagian atas dengan tinggi 56px dan z-index tertinggi.
- Sidebar fixed dari bawah navbar sampai bawah viewport, dengan `overflow-y-auto` untuk menu panjang.
- Area konten memiliki `margin-left` selebar sidebar pada desktop dan `padding-top` setinggi navbar.
- Hanya area konten yang memiliki `overflow-y-auto`; sidebar dan header tidak ikut bergeser ketika halaman admin di-scroll.
- Pada layar mobile, sidebar tetap menjadi drawer dengan backdrop dan tombol menu yang sudah ada.

Semua halaman admin menggunakan shell yang sama melalui `AuthenticatedLayout`, termasuk Dashboard, Kelola Pemira, Manajemen DPT, Kelola Panitia, Audit Log, Monitoring, dan Hasil.

## User Flow

Public landing → voter login → dashboard → ballot selection → confirmation/submit. Admin roles enter the protected dashboard and use only routes allowed by their existing middleware.

## Voter Authentication UI Alignment

The voter login uses the same responsive, two-column card layout and form styling as Admin Login, with shared spacing, input sizing, and primary button treatment. It uses the `BrandLogo` component and keeps voter-specific copy and authentication behavior.

## Screenshot checklist

- Desktop sidebar and responsive mobile drawer.
- Public candidate grid and status treatment.
- DPT table horizontal scrolling on small screens.
- Voting selection and confirmation states.
- Role badge and permission filtered navigation.

## Future Improvement

Add backend props for public DPT/turnout statistics, an XLSX preview endpoint or parser contract, and dedicated Bawaslu audit/login-history routes before exposing those screens as live navigation.

## Related Documents

- [[22-Landing-UI-Migration]]
- [[23-Landing-Redesign]]
- [[24-Authentication-UI-Audit]]
- [[25-Voter-Login-UI]]
- [[26-Super-Admin-Dashboard-UI]]
- [[27-Brand-Identity-UI]]
- [[28-Pemira-Management-Super-Admin]]
- [[29-Design-System-Standardization]]
- [[00-Overview]]
