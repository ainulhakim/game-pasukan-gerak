# Pasukan Gerak

Game Pasukan dengan kontrol Kamera dan gerakan manusia
<img width="731" height="776" alt="Screenshot 2026-12-26 at 11 28 43" src="https://github.com/user-attachments/assets/ca6e58c7-34bc-4f10-90e1-90044430eb1f" />

Game perang 3D di browser yang dikendalikan gerakan badan lewat kamera. Situs statis: tidak perlu backend, database, atau proses build.

## Kendali

| Aksi | Kamera | Sentuhan | Papan tombol |
| --- | --- | --- | --- |
| Arahkan pasukan | Geser badan | Geser jari | Panah kiri/kanan |
| Serangan udara | Angkat dua tangan | Tombol pesawat | Spasi |
| Perisai | Jongkok | Tahan tombol perisai | Panah bawah |
| Gabung unit | Tahan satu tangan di atas unit, bawa ke unit kembar | Seret | - |

## Kuis matematika

Setiap menang babak, pemain menjawab 3 soal sesuai kelas yang dipilih di menu (kelas 1 sampai 6). Jawaban benar menambah koin, dan 3 benar mendapat satu unit Bazoka. Jawaban salah tidak mengurangi apa pun dan pembahasannya ditampilkan. Soal dibuat acak di `public/quiz.js`.

## Jalankan di komputer

```bash
cd public
python3 -m http.server 8080
```

Buka http://localhost:8080. Jangan membuka `index.html` langsung dari folder, karena model pelacak harus dimuat lewat server.

## Deploy

**Kamera hanya bekerja lewat HTTPS** (kecuali di `localhost`). Pasang sertifikat di server, misalnya dengan Let's Encrypt.

### Docker

```bash
docker build -t pasukan-gerak .
docker run -d --restart unless-stopped -p 8080:80 pasukan-gerak
```

Arahkan reverse proxy HTTPS ke port 8080.

### Nginx tanpa Docker

Salin isi `public/` ke folder web server, pakai `nginx.conf` sebagai contoh (ubah `root` dan tambahkan `server_name`), lalu jalankan `certbot --nginx -d domainmu`.

### GitHub Pages, Netlify, Vercel, Cloudflare Pages

Pilih `public` sebagai folder publikasi, tanpa perintah build. GitHub Pages butuh GitHub Actions untuk menerbitkan folder `public`. HTTPS sudah otomatis.

## Isi

- `public/index.html`: tampilan dan gaya
- `public/game.js`: aturan main, babak, senjata, kotak misteri, markas
- `public/quiz.js`: pembuat soal matematika
- `public/models.js`: model 3D
- `public/pose.js`: kamera dan pembacaan gerakan
- `public/three.min.js`: Three.js 0.147 (MIT)
- `public/vision*`, `public/pose_lite.task`: MediaPipe Tasks Vision 0.10.14 dan model Pose Landmarker Lite (Apache 2.0)

Progres disimpan di browser pemain. Video kamera diproses di perangkat dan tidak dikirim ke server. Font dimuat dari Google Fonts.

## Lisensi

Kode game: GNU GPL v3, lihat `LICENSE`. Pustaka pihak ketiga memakai lisensinya sendiri, lihat folder `licenses`.
