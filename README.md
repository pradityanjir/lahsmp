# LAH SMP — Website Pendaftaran + Discord Bot

Project ini memakai HTML, CSS, JavaScript, Node.js, Express, dan Discord.js.
Tidak memakai PHP.

## Cara kerja
1. Pemain mengisi formulir pada website.
2. Website mengirim data ke endpoint Node.js `/api/applications`.
3. Bot mengirim embed ke channel Discord yang ditentukan.
4. Admin dengan izin Manage Server atau role admin yang dikonfigurasi menekan Approve / Reject.
5. Status embed diperbarui dan tombol dinonaktifkan. Data disimpan di `data/applications.json`.

## Persiapan Discord
1. Buka https://discord.com/developers/applications
2. Buat aplikasi baru, lalu buka tab **Bot** dan buat bot.
3. Salin token bot. Jangan bagikan token kepada siapa pun.
4. Di OAuth2 → URL Generator, pilih scope `bot`.
5. Berikan permission minimal: View Channels, Send Messages, Embed Links, Read Message History.
6. Undang bot ke server Discord LAH SMP.
7. Buat channel khusus, misalnya `#pendaftaran`.
8. Salin ID channel: aktifkan Developer Mode di Discord, klik kanan channel → Copy Channel ID.
9. Jika ingin membatasi ke role tertentu, salin ID role admin juga.

## Menjalankan di komputer
1. Install Node.js versi 18.18 atau lebih baru.
2. Ekstrak project.
3. Salin `.env.example` menjadi `.env`.
4. Isi `DISCORD_TOKEN`, `APPLICATION_CHANNEL_ID`, dan opsional `ADMIN_ROLE_ID`.
5. Buka terminal di folder project, jalankan:
   ```bash
   npm install
   npm start
   ```
6. Buka `http://localhost:3000`.

## Deploy online
Deploy project Node.js ke hosting yang mendukung aplikasi Node.js (VPS, PaaS, atau egg Node.js di Pterodactyl).
Atur startup command `npm start`, install command `npm install`, dan environment variables sesuai `.env`.
Pastikan domain/HTTPS diarahkan ke port aplikasi. Jangan mengunggah file `.env` ke GitHub atau membagikan token.

## Catatan keamanan dan privasi
- Jangan pernah menaruh token bot di `public/script.js`, HTML, atau CSS.
- Channel Discord pendaftaran sebaiknya privat dan hanya bisa dilihat staf yang berwenang karena berisi data pemain.
- Data umur hanya ditampilkan pada channel staf; jangan publikasikan data pendaftar ke channel umum.
- Ini starter project. Untuk produksi, tambahkan rate limiting, CAPTCHA/anti-spam, backup data, dan kebijakan retensi/penghapusan data.
- Data lokal disimpan dalam file JSON. Untuk banyak pendaftar atau multi-instance, pindahkan ke database.
- Admin harus memiliki izin Manage Server, kecuali `ADMIN_ROLE_ID` diatur ke role yang benar.
