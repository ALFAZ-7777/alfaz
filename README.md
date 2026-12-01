# Sistem Gaji

Aplikasi gaji satu fail (`index.html`) — buka terus dalam browser, tak perlu server.

- **Pekerja** — jenis gaji: bulanan (gaji pokok) atau per jam; kadar sejam, jam normal sehari, elaun, hak cuti
- **Rekod Jam & OT** — masuk/keluar/rehat; jam lebih dari jam normal = OT; had OT min/max (jam sehari, sebulan, kadar sejam); butang Salin (satu rekod) dan Salin semua jam (1–15, 16–akhir atau sebulan) ke pekerja lain
- **Cuti** — tahunan, sakit, kecemasan, tanpa gaji; lulus/tolak; baki automatik
- **Gaji** — bayaran setiap 15 hari (1–15, 16–akhir) atau sebulan sekali ikut pekerja; tanda "Dibayar" dengan amaran jika jumlah berubah; kasar, KWSP/PERKESO/SIP, PCB, bonus, potongan, slip gaji (cetak), CSV
- **Kalender** — paparan bulanan: cuti umum, hari rehat, pekerja bercuti
- **Tetapan** — cuti umum Kedah / Kelantan / Terengganu 2026–2027 (siap dengan cuti ganti), gandaan OT (biasa 1.5x, hari rehat 2x, cuti umum 3x), kadar caruman, cuti umum

Data disimpan dalam browser (localStorage). Guna "Simpan Backup" selalu.
