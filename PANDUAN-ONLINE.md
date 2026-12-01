# Panduan: Sistem Gaji dalam talian

Sekali sahaja, lebih kurang 15 minit. Semua percuma (pelan Spark Firebase).

## Langkah 1: Cipta projek Firebase
1. Buka https://console.firebase.google.com dan log masuk dengan akaun Google.
2. Tekan **Create a project** (atau **Add project**).
3. Beri nama, contohnya `sistem-gaji`. Google Analytics tidak perlu, jadi matikan.
4. Tekan **Create project**.

## Langkah 2: Hidupkan log masuk (Authentication)
1. Menu kiri: **Build → Authentication → Get started**.
2. Tab **Sign-in method** → pilih **Email/Password** → hidupkan suis pertama (**Enable**) → **Save**.

## Langkah 3: Cipta pangkalan data (Firestore)
1. Menu kiri: **Build → Firestore Database → Create database**.
2. Lokasi: **asia-southeast1 (Singapore)**.
3. Pilih **Start in production mode** → **Create**.

## Langkah 4: Tampal peraturan keselamatan
1. Masih dalam Firestore Database, buka tab **Rules**.
2. Padam semua teks yang ada.
3. Salin **semua** isi fail [`firestore.rules`](firestore.rules) dan tampal di situ.
4. Tekan **Publish**.

## Langkah 5: Dapatkan tetapan web app
1. Tekan ikon gear ⚙ di sebelah **Project Overview** → **Project settings**.
2. Di bawah **Your apps**, tekan ikon **`</>`** (Web).
3. Beri nama, contohnya `gaji-web`. **Firebase Hosting tidak perlu ditanda.** Tekan **Register app**.
4. Salin bahagian `firebaseConfig` yang keluar, contohnya:
   ```js
   const firebaseConfig = {
     apiKey: "AIza....",
     authDomain: "sistem-gaji-xxxx.firebaseapp.com",
     projectId: "sistem-gaji-xxxx",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "1:...:web:..."
   };
   ```
5. Hantar kepada Claude, atau tampal sendiri dalam [`firebase-config.js`](firebase-config.js), menggantikan `null`.
   Tetapan ini **bukan rahsia**. Keselamatan data dikawal oleh peraturan di Langkah 4.

## Langkah 6: Hidupkan GitHub Pages
1. Buka https://github.com/ALFAZ-7777/alfaz → **Settings** → **Pages**.
2. **Source:** Deploy from a branch.
3. **Branch:** `ccr-2e109c53-krgefx`, folder `/ (root)` → **Save**.
4. Selepas 1 hingga 2 minit, sistem boleh dibuka di **https://alfaz-7777.github.io/alfaz/**.

## Langkah 7: Cipta akaun pemilik (SEGERA)
1. Buka pautan sistem.
2. Di bahagian **Kali pertama? Cipta akaun pemilik**, isi emel dan kata laluan yang kuat.
3. Akaun pertama yang dicipta menjadi pemilik. Buat langkah ini **sebaik sahaja** pautan boleh dibuka, supaya tiada orang lain menuntutnya.

## Langkah 8: Pindah data lama
1. Di pautan lama (claude.ai), tekan **Simpan Backup** → **Salin**.
2. Di sistem baru, tekan **Muat Backup** → tampal → **Ganti data dengan backup**.

## Langkah 9: Akaun staff
1. Tab **Pekerja** → kotak **Akaun staff** → **Cipta akaun** pada setiap pekerja.
2. Beri staff: pautan sistem, **ID** dan **PIN 6 digit** mereka.
3. Staff log masuk dan hanya nampak: punch masuk / keluar, baki cuti, mohon cuti, dan jam kerja sendiri.

---

### Nota
- **Punch kad:** masa diambil dari pelayan Google, jadi staff tidak boleh menipu dengan menukar jam telefon.
- **Rehat:** rehat ditolak secara automatik jika bekerja 5 jam atau lebih (tetapkan minit dalam **Tetapan**). Pemilik boleh edit setiap rekod.
- **Lupa PIN:** pemilik tekan **Tukar PIN**. Untuk menghalang staff yang berhenti, tekan **Buang akses**.
- **Kata laluan pemilik:** jaga baik-baik. Sesiapa yang tahu kata laluan ini boleh nampak semua data gaji.
