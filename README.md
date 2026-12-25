# Hollowtide

RPG koleksi makhluk berbasis browser: battle turn-based tiga lawan tiga, lima pulau untuk dijelajahi, gacha yang sepenuhnya gratis, misi, duel, dan menara tanpa akhir.

<img src="./docs/images/harbour.png" width="640" alt="Pelabuhan Hollowtide di malam hari, dengan tiga makhluk di sekitar api"/>

<img src="./docs/images/battle.png" width="640" alt="Battle di arena, tiga lawan tiga, dengan urutan giliran di atas"/>

## Untuk mulai

Butuh Node 22 atau lebih baru. PostgreSQL tidak perlu diinstall, server menjalankan versi lokalnya sendiri.

```
npm install
npm run dev
```

Buka `http://localhost:5300`. Server game berjalan di `http://localhost:3101`, data lokal tersimpan di `apps/api/.data`.

## Isi repo

| Folder | Isi |
|---|---|
| `apps/api` | Server: aturan battle, hadiah, progres. Express, Drizzle, Postgres |
| `apps/web` | Game di browser: React, Vite, dan `art` yang memahat semua gambar dari kode |
| `packages/contracts` | Tipe yang dipakai bersama oleh server dan browser |
| `docs` | [Dunia](docs/WORLD.md), [desain game](docs/GAME_DESIGN.md), [arsitektur](docs/ARCHITECTURE.md) |

## Perintah

| Perintah | Fungsi |
|---|---|
| `node scripts/check.mjs` | Semua cek dan test, berjalan bersamaan. Bisa pilih: `types-api`, `types-web`, `lint`, `unit`, `web`, `integration` |
| `npm run e2e` | Test di browser. Server harus menyala dengan `npm run dev:api` |
| `npm run build` | Build production |
| `npm run art` | Bangun ulang semua gambar. `npm run art -- brinepup` untuk satu makhluk |
| `npm run seed -- demo long-enough-1 30 2` | Pemain demo: semua makhluk di sekitar level 30, dua pulau sudah selesai |
| `npm run bots -- 4 60` | Bot memainkan seluruh game dan melaporkan keseimbangan |

Perintah khusus server ada di [apps/api/README.md](apps/api/README.md), cara memahat makhluk di [apps/web/art/README.md](apps/web/art/README.md).

## Aset dan lisensi

Makhluk, tokoh, dunia, gambar, musik, dan suara adalah karya asli untuk Hollowtide. Font: [Jersey 25](https://fonts.google.com/specimen/Jersey+25) dan [Nunito](https://fonts.google.com/specimen/Nunito), keduanya berlisensi SIL Open Font License.
