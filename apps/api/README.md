# Hollowtide API

Server untuk Hollowtide. Jalankan perintah di bawah dari folder ini. Semua perhitungan battle, gacha, dan hadiah dilakukan di server.

Butuh Node 24.7 atau lebih baru. PostgreSQL tidak perlu diinstall untuk development, server menjalankan versi lokalnya sendiri.

## Menjalankan

```
npm install
npm run dev
```

Server berjalan di `http://localhost:3101`. Data lokal tersimpan di folder `.data`.

## Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm test` | Semua test |
| `npm run typecheck` | Cek tipe |
| `npm run build` | Build production ke `dist` |
| `npm run seed -- demo long-enough-1 30 2` | Buat pemain demo: semua makhluk di sekitar level 30, dua pulau sudah selesai |
| `npm run seed -- scenes` | Pemain siap pakai untuk melihat evolusi dan Almanac: `evolver`, `seeker`, `reader`, `newcomer` |
| `npm run skip-guide -- demo` | Selesaikan panduan untuk satu pemain. `npm run skip-guide -- demo wishes` berhenti tepat sebelum langkah itu |
| `npm run bots -- 4 60` | Empat bot memainkan seluruh game (60 battle per bot) di database sementara, lalu melaporkan keseimbangan dan kebocoran data |
| `npm run sim` | Simulasi keseimbangan battle arena |
| `npm run sim -- growth` | Arena untuk tim yang bintang dan skill-nya sudah naik |
| `npm run sim -- newcomers` | Battle pertama untuk pemain baru |
| `npm run sim:tower` | Simulasi menara |
| `npm run sim:catching` | Peluang menangkap per tier untuk pemula, tangan yang baik, terlatih, dan sempurna, sebelum dan sesudah semua percobaan |
| `npm run sim -- teams` | Bandingkan susunan tim |
| `npm run sim -- species` | Bandingkan semua makhluk |
| `npm run sim -- islands` | Simulasi keseimbangan pulau di mode Adventure |
| `npm run sim -- duels 1500` | Keseimbangan duel antar pemain |
| `npm run sim -- lines 400` | Kekuatan tiap keluarga makhluk pada kondisi setara |
| `npm run sim -- forms 600` | Kekuatan tiap bentuk (sebelum dan sesudah evolusi) pada kondisi setara |
| `npm run sim -- abilities 600` | Seberapa berguna tiap kemampuan (hasil saat kemampuan itu dimatikan) |
| `npm run sim -- leanings 600` | Apakah AI terlalu sering atau terlalu jarang memakai suatu kemampuan |
| `npm run sim -- synergy 1200` | Tim dengan strategi melawan tim acak |

Untuk menjalankan server kedua di komputer yang sama, isi port lain untuk server dan database: `PORT` dan `LOCAL_DB_PORT`.

## Production

Semua nama variabel ada di [.env.example](.env.example). Cara memasang di server, memperbarui, backup, dan kembali ke versi sebelumnya ada di [docs/DEPLOYMENT.md](../../docs/DEPLOYMENT.md).
