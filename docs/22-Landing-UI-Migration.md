# Landing UI Migration

## Halaman lama

Route `/` sebelumnya ditangani `Public\LandingController@index`, tetapi controller mengembalikan `Inertia::render('Welcome')`. Vite lalu memuat `resources/js/Pages/Welcome.jsx`.

## Halaman baru

Landing sekarang dirender melalui `resources/js/Pages/Landing.jsx`. Isi desain yang sudah ada dipindahkan apa adanya; tidak ada desain baru yang dibuat. Referensi ke `Welcome.jsx` sudah dihapus.

## Perubahan route

`routes/web.php` tetap menggunakan `Route::get('/', [LandingController::class, 'index'])->name('home')`. Perubahan dilakukan pada page name yang dikembalikan controller:

```php
Inertia::render('Landing', [...])
```

## Data yang digunakan

Controller tetap mengirim:

- `activePeriod`
- `candidates`
- `categories`
- `hasPublishedResults`
- `statistics.totalDpt`
- `statistics.votesIn`
- `statistics.participationRate`

Statistik dihitung sebagai agregat dan tidak mengubah proses voting atau isi tabel `votes`.

## Validasi

- `php artisan optimize:clear` berhasil.
- `npm.cmd run build` berhasil.
- `php artisan route:list --except-vendor` mengonfirmasi `/` → `Public\LandingController@index`.
- Tidak ada referensi aktif ke `Pages/Welcome.jsx`.
- Migration, authentication, voting controller, dan security layer tidak diubah.

## Related Documents

- [[21-UI-Architecture]]
- [[23-Landing-Redesign]]
- [[27-Brand-Identity-UI]]
- [[29-Design-System-Standardization]]
- [[00-Overview]]

