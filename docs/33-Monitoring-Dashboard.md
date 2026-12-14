# Monitoring Dashboard

Dashboard monitoring mengambil DPT aktif dari `voter_periods`, partisipasi dari `voter_participations`, hasil agregat dari `votes`, dan aktivitas dari `audit_logs` serta `login_histories`. Super Admin melihat seluruh periode, Admin KPU melihat periode yang ditugaskan, Saksi/Bawaslu bersifat read-only melalui permission `view_monitoring`, dan voter tidak memiliki akses. Visualisasi mencakup turnout, suara kandidat, serta partisipasi fakultas/prodi.
