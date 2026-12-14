# DPT Management

Modul DPT menyimpan mahasiswa pada `voters` dan keikutsertaan per periode pada `voter_periods`. Import Excel/CSV hanya boleh dilakukan ketika periode DRAFT oleh Super Admin atau Admin KPU yang diberi akses operasional. File divalidasi header, NIM, nama, prodi, email, dan duplikasi sebelum transaksi database dijalankan. Preview membaca maksimal 100 baris pertama tanpa menulis data. Setiap import dicatat pada `dpt_imports` beserta pengguna, jumlah berhasil/gagal, waktu, dan status.

Data DPT dikunci ketika periode OPEN. Hak akses administratif tetap mengikuti middleware permission yang sudah ada; voter tidak dapat mengakses modul ini.
