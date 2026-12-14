# Voting Flow

Voter aktif pada DPT periode OPEN melihat kandidat yang sesuai kategori, fakultas, dan prodi, lalu memilih satu kandidat per kategori dan mengonfirmasi pengiriman. Transaksi mengunci kandidat serta partisipasi voter. Identitas hanya dicatat pada `voter_participations`; tabel `votes` tetap anonim dan hanya menyimpan kandidat, periode, dan kategori. Unique constraint dan pemeriksaan transaksi mencegah double voting.
