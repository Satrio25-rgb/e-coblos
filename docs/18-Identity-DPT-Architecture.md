# Identity & DPT Architecture

## Identity

`users` adalah identity penyelenggara: super admin, Admin KPU, Bawaslu, dan Saksi. Mereka login di `/admin/login` memakai email kampus. Role menentukan kewenangan sistem melalui RBAC.

## Voter Identity

`voters` adalah identity mahasiswa. Login voting di `/login` memakai NIM dan password voter. Satu mahasiswa dapat memiliki satu akun `users` dan satu profil `voters`; keduanya tetap merupakan sesi dan guard yang berbeda.

## Hak Pilih

Role tidak menentukan hak pilih. Hak pilih ditentukan oleh baris `voter_periods` untuk periode tertentu dengan status `ACTIVE`, serta `voters.is_active` sebagai kill switch akun global. Tanpa enrolment DPT aktif, login dan voting ditolak.

## DPT Per Periode

`voter_periods` menghubungkan voter ke periode, memiliki status `ACTIVE` atau `INACTIVE`, dan unik per kombinasi voter-periode. Ini memungkinkan komposisi pemilih berbeda pada setiap Pemira.

## Secret Ballot

Tabel `votes` hanya menyimpan `candidate_id`, `periode_id`, dan `kategori_id`. Identitas pemilih dicatat terpisah pada `voter_participations` untuk mencegah double voting; tidak ada `voter_id`, `user_id`, atau NIM pada `votes`.

## Contoh

Admin KPU login admin menggunakan `admin@kampus.ac.id`. Jika orang yang sama terdaftar sebagai voter, ia masuk voting secara terpisah menggunakan NIM `20260001` dan password voter, setelah terdaftar aktif pada DPT periode tersebut.

## Related Documents

- [[06-Database-Design]]
- [[09-Security-ERD]]
- [[13-Authentication-Architecture]]
- [[16-DPT-Design]]
- [[17-Voting-Security-Audit]]
- [[00-Overview]]

