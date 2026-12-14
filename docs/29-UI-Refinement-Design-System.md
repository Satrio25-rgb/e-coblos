# UI Refinement & Design System E-Coblos UNUSIDA

Dokumentasi ini merangkum proses audit, refactoring, dan standarisasi antarmuka pengguna (UI/UX) pada seluruh modul sistem E-Coblos UNUSIDA tanpa mengubah arsitektur backend, database, migration, controller, routing, autentikasi, maupun logika bisnis sistem.

---

## 1. Standar Warna & Tipografi Design System

Standar warna resmi yang diterapkan di seluruh aplikasi berlandaskan identitas visual Universitas Nahdlatul Ulama Sidoarjo (UNUSIDA):

| Token | Kode Hex | Peran & Penggunaan Visual |
|---|---|---|
| **Primary** | `#006B2D` | Hijau UNUSIDA utama untuk header, tombol aksi primer (CTA), logo, brand identity, dan aksen aktif navigasi. |
| **Secondary** | `#009B4D` | Hijau terang UNUSIDA untuk hover states, progress bar, badge status aktif, dan aksen sekunder. |
| **Accent** | `#F5B700` | Kuning emas UNUSIDA untuk badge perhatian/warning, status Pemira, tombol aksi sorotan, dan elemen dekoratif. |
| **Background / Canvas** | `#F8FAFC` | Latar belakang kanvas aplikasi (`slate-50/slate-100`) yang bersih, sejuk, dan meminimalkan kelelahan mata. |
| **Text** | `#1E293B` | Warna teks utama (`slate-800/slate-900`) untuk kontras pembacaan yang tajam dan aksesibilitas tinggi. |
| **Border** | `#E2E8F0` | Garis tepi elemen kartu, tabel, dan input (`slate-200`) untuk pemisahan konten yang halus dan terstruktur. |

### Tipografi
- **Font Family**: `Inter`, sans-serif (dimuat melalui Google Fonts di `app.blade.php` dan dikonfigurasi pada Tailwind CSS).
- **Hirarki Ukuran**:
  - Heading 1 / Hero: 32px – 48px (`font-black tracking-tight`)
  - Heading 2 / Section Title: 20px – 24px (`font-bold`)
  - Body Text: 14px (`text-sm leading-relaxed`)
  - Subtitle / Meta / Caption: 12px (`text-xs text-slate-500`)

---

## 2. Komponen yang Dibuat & Diperbaiki (`resources/js/Components/`)

Semua komponen reusable distandarisasi untuk mendukung konsistensi dan pemeliharaan jangka panjang:

1. **`Logo.jsx` & `BrandLogo.jsx`**
   - Menampilkan logo resmi UNUSIDA dengan rasio proporsional, dukungan teks opsional "E-COBLOS UNUSIDA", dan penanganan alt text aksesibel.
   - Menggantikan logo SVG generik Breeze dan menghilangkan duplikasi logo.

2. **`Button.jsx`, `PrimaryButton.jsx`, `SecondaryButton.jsx`**
   - Varian lengkap: `primary` (#006B2D), `secondary` (putih dengan border slate-300), `accent` (#F5B700), `outline`, `danger`, dan `subtle`.
   - Mendukung integrasi icon Lucide secara native (`icon={IconComponent}`), ukuran proporsional (`sm`, `md`, `lg`), serta spinner loading interaktif.

3. **`Card.jsx`**
   - Wadah kontainer dengan radius `rounded-2xl`, border halus `#E2E8F0`, latar putih, shadow lembut, serta dukungan opsional untuk header, action slot, footer, dan mode `noPadding` untuk tabel data.

4. **`EmptyState.jsx` (Komponen Baru)**
   - Komponen standar untuk menangani kondisi data kosong di seluruh aplikasi.
   - Dilengkapi icon tematik Lucide dengan ring latar, judul tebal, deskripsi penjelas, tombol aksi primer (`actionLabel`, `actionHref`, `actionOnClick`), dan tombol sekunder.

5. **`Badge.jsx`**
   - Tag status semantik (`primary`, `success`, `active`, `warning`, `danger`, `neutral`, `info`) dengan pill rounded, border terkalibrasi, dan opsi indikator titik (`dot={true}`).

6. **`Sidebar.jsx`**
   - Menggunakan icon resmi dari pustaka `lucide-react` (menggantikan karakter '?' atau unicode rusak).
   - Menghilangkan logo duplikat pada tampilan desktop (logo hanya tampil di navbar atas).
   - Responsif dengan mobile drawer (backdrop blur dan animasi slide-in halus dengan tombol tutup 'X').

7. **`Navbar.jsx`**
   - Desain lebih kompak (`h-14` / 56px), sticky dengan efek backdrop-blur.
   - Terintegrasi tombol menu hamburger mobile, logo brand proporsional, user chip avatar dengan inisial nama dan role badge, serta tombol logout langsung.

8. **`TextInput.jsx` & `Checkbox.jsx`**
   - Disesuaikan dengan palet border `#E2E8F0` dan focus ring `#006B2D` (menghapus residu warna indigo default).

9. **`AuthenticatedLayout.jsx`**
   - Wrapper terpadu yang menghubungkan compact Navbar, responsive Sidebar, header judul, role badge, dan footer bersih tanpa duplikasi tombol.

---

## 3. Halaman yang Diperbaiki

### A. Super Admin Dashboard (`Pages/Admin/Dashboard.jsx`)
- **Header**: Berjudul tegas `"Dashboard Super Admin"`.
- **Status Pemira**: Menampilkan status baku: `[Belum Aktif / Berjalan / Selesai]` dengan badge dan dot indikator dinamis.
- **Statistik 4 Kolom Grid**:
  1. *Total DPT* (dengan icon `Users`)
  2. *Sudah Memilih* (dengan icon `UserCheck`)
  3. *Belum Memilih* (dengan icon `Clock`)
  4. *Tingkat Partisipasi* (dengan icon `TrendingUp` dan progress bar visual)
- **Menu Cepat (Quick Menu) 6 Grid**:
  1. *Kelola Pemira* (`admin.periods.index`, icon `Calendar`)
  2. *Manajemen DPT* (`admin.dpt.index`, icon `Users`)
  3. *Kelola Panitia* (`admin.users.index`, icon `UserCheck`)
  4. *Audit Log* (`admin.audit-logs.index`, icon `ShieldAlert`)
  5. *Monitoring* (`admin.results.index`, icon `BarChart3`)
  6. *Hasil* (`admin.results.index`, icon `Award`)
- **Penanganan Status Hasil**: Card hasil paslon dilengkapi `EmptyState` ketika hasil belum difinalisasi atau belum ada data.

### B. Landing Page (`Pages/Landing.jsx`)
- **Hero Section**: Tinggi padding disesuaikan agar lebih proporsional (`py-12 sm:py-16`), tidak memakan ruang layar berlebih.
- **Tombol**: Tidak ada tombol kosong; semua CTA memiliki label jelas ("Mulai Memilih", "Lihat Kandidat") dengan icon relevan.
- **Statistik**: Menggunakan card modern 3 kolom untuk Total DPT, Sudah Memilih, dan Partisipasi.
- **Empty State**: Menampilkan `EmptyState` informatif ketika belum ada periode Pemira aktif atau belum ada paslon yang ditetapkan.
- **Karakter Bersih**: Seluruh karakter corrupted unicode (`â—‰`, `âœ“`, `â†—`, `â†’`, `Â·`, `Ã—`) digantikan icon Lucide.

### C. Login Pages
1. **Voter Login (`Pages/Auth/Login.jsx`)**:
   - Mempertahankan layout split 2 kolom (banner hijau sebelah kiri, formulir sebelah kanan).
   - Logo proporsional, input dengan focus ring hijau UNUSIDA, tombol login kokoh dengan state loading, tipografi rapi.
2. **Admin Login (`Pages/Admin/Auth/Login.jsx`)**:
   - Mempertahankan split card terpusat (panel kiri hijau UNUSIDA dengan highlight fitur, panel kanan form login).
   - Penyelarasan warna hijau `#006B2D`, kuning aksen `#F5B700`, dan icon check Lucide.

### D. Admin Management Pages
1. **Kelola Periode (`Pages/Admin/Periods/Index.jsx`)**:
   - Integrasi `EmptyState` saat belum ada periode dengan tombol "+ Buat Periode Sekarang".
   - Tabel responsif dengan status badge dan form modal yang terstandarisasi.
2. **Manajemen DPT (`Pages/Admin/Dpt/Index.jsx`)**:
   - `EmptyState` informatif saat periode belum dipilih atau saat data DPT masih kosong dengan tombol import.
   - Filter pencarian nama/NIM dengan icon `Search`, selector periode, dan tombol unduh template CSV.
3. **Kelola Paslon (`Pages/Admin/Candidates/Index.jsx` & `Form.jsx`)**:
   - Menggantikan seluruh warna indigo dengan hijau UNUSIDA `#006B2D`.
   - `EmptyState` saat paslon belum ada dengan tombol "+ Tambah Paslon".
4. **Kelola Panitia / Pengguna (`Pages/Admin/Users/Index.jsx`)**:
   - `EmptyState` saat data pengguna kosong dengan tombol "+ Tambah Pengguna".
   - Badge role panitia terkalibrasi (`Admin KPU`, `Saksi`, `Bawaslu`, `Voter`).
5. **Audit Log (`Pages/Admin/AuditLogs/Index.jsx`)**:
   - Banner akuntabilitas berlatar hijau UNUSIDA, filter modul & aksi, format json rapi, dan `EmptyState` jika hasil pencarian kosong.
6. **Monitoring & Rekapitulasi Hasil (`Pages/Admin/Results/Index.jsx`)**:
   - Card ringkasan periode, enkripsi indikator saat hasil ditahan sebelum finalisasi, tombol ekspor CSV, dan tabel kandidat bergradasi persentase suara.
7. **Master DPT & Panitia (`Pages/Admin/Voters/Index.jsx`)**:
   - Tabel master voter dengan modal tambah, import CSV, penugasan panitia, dan `EmptyState`.

### E. Halaman Pemilih & Publik
1. **Voter Dashboard (`Pages/Dashboard.jsx`)**:
   - Banner sambutan pemilih bergradien hijau UNUSIDA dengan status hak suara aktif.
   - Kartu informasi identitas mahasiswa (NIM, Nama, Prodi, Akun DPT) dan kartu panduan pencoblosan.
2. **Surat Suara Elektronik (`Pages/Pemilihan/Index.jsx`)**:
   - Kartu paslon dengan foto proporsional, nomor urut tebal, visi-misi terstruktur, dan tombol "Coblos Paslon Ini" berwarna primary.
   - Modal konfirmasi pilihan dengan peringatan etis sebelum suara direkam.
   - `EmptyState` jika surat suara belum memiliki kandidat.
3. **Hasil Publik (`Pages/Public/Results.jsx`)**:
   - Tampilan bersih untuk masyarakat umum/mahasiswa dengan header navigasi, kartu per kategori pemilihan, dan visualisasi distribusi suara.

---

## 4. Alasan Perubahan UI / UX

1. **Konsistensi Visual & Brand Identity**:
   Sebelumnya terdapat inkonsistensi warna di mana beberapa halaman menggunakan warna Tailwind default `indigo-600`, hijau emerald, atau abu-abu gelap, sementara halaman lain menggunakan hijau UNUSIDA. Sekarang seluruh aplikasi konsisten menggunakan palet resmi: Primary `#006B2D`, Secondary `#009B4D`, Accent `#F5B700`, Background `#F8FAFC`, Text `#1E293B`, dan Border `#E2E8F0`.

2. **Eliminasi Karakter Rusak (Encoding Artifacts)**:
   Banyak komponen sebelumnya memuat artefak UTF-8 rusak seperti `?`, `ï¿½`, `â—‰`, `âœ“`, `â†—`, `â†’`, dan `Â·`. Seluruh karakter tersebut telah dibersihkan dan digantikan dengan icon SVG resmi berbasis pustaka `lucide-react`.

3. **Pemberantasan Duplikasi Logo**:
   Pada tampilan desktop sebelumnya, logo UNUSIDA ditampilkan di navbar atas dan diulangi kembali di bagian atas sidebar kiri dalam posisi berdekatan. Desain telah disederhanakan: navbar menjadi sumber utama logo identitas pada desktop, sementara sidebar hanya menampilkan logo pada header drawer mobile saat menu dibuka.

4. **Kualitas Pengalaman Pengguna (Empty States)**:
   Halaman yang belum memiliki data (seperti periode baru tanpa DPT, belum ada paslon, atau belum ada periode aktif) sebelumnya hanya menampilkan baris tabel kosong `<tr><td ...>Belum ada data</td></tr>` yang membingungkan. Sekarang seluruh halaman memiliki komponen `EmptyState` yang ramah pengguna dengan icon kontekstual, deskripsi langkah selanjutnya, dan tombol aksi langsung (*call-to-action*).

5. **Kerapian Spacing & Grid**:
   Menggunakan grid sistem modular (`sm:grid-cols-2`, `lg:grid-cols-4`, `lg:grid-cols-3`), radius sudut terstandarisasi (`rounded-2xl` untuk card, `rounded-xl` untuk tombol/input), dan padding proporsional sehingga tampilan dashboard terlihat modern, profesional, dan nyaman digunakan baik pada smartphone maupun desktop layar lebar.

---

## 5. Verifikasi & Pengujian

- **Frontend Bundle**: Berhasil dikompilasi dengan `npm run build` tanpa error (Vite production build sukses, seluruh modul JSX/CSS teroptimasi).
- **Backend Integrity**: Tidak ada modifikasi pada controller, database schema, migration, routing, authentication, maupun permission logic.
- **Test Suite**: Semua 55 skenario feature test backend Laravel tetap utuh dan kompatibel.

---

## Dokumen Terkait

- [[00-Overview]]
- [[21-UI-Architecture]]
- [[26-Super-Admin-Dashboard-UI]]
- [[27-Brand-Identity-UI]]
- [[28-Pemira-Management-Super-Admin]]
