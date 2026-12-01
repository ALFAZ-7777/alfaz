# Sistem Gaji

Aplikasi gaji (`index.html`). Boleh digunakan **dalam talian** (Firebase + GitHub Pages, dengan log masuk pemilik & staff) atau **luar talian** dalam browser.

- **Pekerja** — jenis gaji: bulanan (gaji pokok) atau per jam; kadar sejam, jam normal sehari, elaun, hak cuti
- **Rekod Jam & OT** — masuk/keluar/rehat; jam lebih dari jam normal = OT; had OT min/max (jam sehari, sebulan, kadar sejam); butang Salin (satu rekod) dan Salin semua jam (1–15, 16–akhir atau sebulan) ke pekerja lain
- **Cuti** — tahunan, sakit, kecemasan, tanpa gaji; lulus/tolak; baki automatik
- **Gaji** — bayaran setiap 15 hari (1–15, 16–akhir) atau sebulan sekali ikut pekerja; tanda "Dibayar" dengan amaran jika jumlah berubah; kasar, KWSP/PERKESO/SIP, PCB, bonus, potongan, slip gaji (cetak), CSV
- **Kalender** — paparan bulanan: cuti umum, hari rehat, pekerja bercuti
- **Tetapan** — cuti umum Kedah / Kelantan / Terengganu 2026–2027 (siap dengan cuti ganti), gandaan OT (biasa 1.5x, hari rehat 2x, cuti umum 3x), kadar caruman, cuti umum

- **Dalam talian** (`online.js`) — log masuk pemilik (sistem penuh) & staff (ID + PIN): punch masuk/keluar ikut masa pelayan, mohon cuti, baki cuti, jam sendiri. Staff tidak nampak gaji. Peraturan keselamatan dalam `firestore.rules`.

**Slip gaji PDF:** `pdf.js` — butang Hantar PDF dalam slip & Hantar semua slip (kongsi ke WhatsApp).

**Pasang sebagai app (PWA):** `manifest.webmanifest`, `sw.js`, `pwa.js`, ikon dalam `icons/` (logo Alfaz House Dungun).

**Sediakan dalam talian:** ikut [PANDUAN-ONLINE.md](PANDUAN-ONLINE.md), kemudian isi `firebase-config.js`.
Selagi `firebase-config.js` belum diisi, sistem berjalan dalam mod luar talian (data dalam browser sahaja, guna "Simpan Backup").
