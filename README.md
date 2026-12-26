# Hollowtide

RPG koleksi makhluk berbasis browser: 95 Familiar yang masing-masing punya sifat, suara, dan cara bergerak sendiri, battle turn-based tiga lawan tiga dengan 57 ultimate yang semuanya berbeda, lima pulau untuk dijelajahi, lima bos raksasa di bawahnya, minigame menangkap yang sepenuhnya gratis, misi, duel, dan menara tanpa akhir.

Pemain baru mulai di the Cove, pantai tempat Familiar tinggal, berjalan, dan dirawat. Pemandu membuka fitur satu per satu, dan empat latihan bertarung mengajarkan caranya langsung di dalam battle. Semakin akrab dengan satu Familiar, semakin banyak yang terbuka: kostum, aksesori, suara, gerakan, dan cerita. Tidak ada yang menambah kekuatan, dan tidak ada yang hilang kalau absen.

<img src="./docs/images/cove.png" width="640" alt="The Cove saat Lantern Night: pemain berdiri di antara enam Familiar, lentera mengapung di laut"/>

<img src="./docs/images/harbour.png" width="640" alt="Pelabuhan Hollowtide di malam hari, dengan Familiar di sekitar api"/>

<img src="./docs/images/battle.png" width="640" alt="Battle di arena: Cupidkodok membidik Shiveryak, urutan giliran di atas, kartu skill dan captain di bawah"/>

<img src="./docs/images/ultimate.png" width="640" alt="Ultimate Cupidkodok, Every Letter, Delivered: surat-surat membentuk hati di atas arena yang meredup"/>

Di bawah setiap pulau tidur seekor **Sleeper**, sepuluh kali lebih besar dari tim. Masing-masing punya satu aturan sendiri, tiga fase, dan tiga kedalaman. Yang pertama kali dikalahkan mengirim satu Familiar yang tidak bisa didapat dengan cara lain.

<img src="./docs/images/undertow.png" width="640" alt="The Undertow: lonceng selam turun melewati gua Harrowhull, Axolullaby menunggu di bawahnya"/>

<img src="./docs/images/sleeper.png" width="640" alt="Melawan Tempesteel, belut badai yang memenuhi layar, di atas atap-atap yang basah"/>

<img src="./docs/images/approach.png" width="640" alt="Encounter: sentuhan Perfect pada Loominous, lingkaran berikutnya sudah mengecil ke arahnya"/>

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
| `docs` | [Dunia](docs/WORLD.md), [desain game](docs/GAME_DESIGN.md), [perombakan gameplay](docs/OVERHAUL.md), [bos, latihan, dan tangkapan](docs/DEEP_WATER.md), [cara membuat Sleeper](docs/SLEEPERS.md), [arsitektur](docs/ARCHITECTURE.md), [Familiar baru](docs/ROSTER.md) |

## Perintah

| Perintah | Fungsi |
|---|---|
| `node scripts/check.mjs` | Semua cek dan test, berjalan bersamaan. Bisa pilih: `types-api`, `types-web`, `lint`, `unit`, `web`, `integration` |
| `npm run e2e` | Test di browser. Server harus menyala dengan `npm run dev:api`. Isi `E2E_REUSE=1` untuk memakai preview yang sudah berjalan di port 5310 |
| `npm run build` | Build production |
| `npm run art` | Bangun ulang semua gambar. `npm run art -- brinepup` untuk satu makhluk |
| `npm run seed -- demo long-enough-1 30 2` | Pemain demo: semua makhluk di sekitar level 30, dua pulau sudah selesai |
| `npm run bots -- 4 60` | Bot memainkan seluruh game dan melaporkan keseimbangan |

Perintah khusus server ada di [apps/api/README.md](apps/api/README.md), cara memahat makhluk di [apps/web/art/README.md](apps/web/art/README.md).

## Kontrol

Seluruh game bisa dimainkan dengan keyboard, mouse, atau sentuhan. Tekan `?` di layar mana pun untuk daftar lengkapnya.

| Tombol | Fungsi |
|---|---|
| Panah, `Enter`, `Esc` | Pindah, pilih, kembali |
| Panah atau `WASD`, `L` | Di the Cove: berjalan, daftar semua yang ada di sekitar |
| `1` sampai `5`, `F` | Di battle: Attack, Knack, Element, Signature, Guard, Ultimate |
| `C`, `6` sampai `9` | Di battle: panel captain, keempat perintah captain |
| `Q` dan `E`, `I` | Di battle: lihat makhluk lain, baca detailnya |
| `R`, `P` | Di battle: kecepatan, menu |
| `R`, `B` | Di Encounter: cari tamu, tebar umpan |
| `1` sampai `4`, `F` | Di Encounter: pilih umpan, serahkan pada Familiar terdepan |
| `Space` atau `Enter` | Saat mendekati tamu: sentuh lingkaran |
| `1` sampai `3`, `U` | Di Collection dan pemilihan tim: ganti anggota, batalkan perubahan |
| `O`, `V` | Di Encounter: peluang, daftar tamu |

## Aset dan lisensi

Makhluk, tokoh, dunia, gambar, musik, dan suara adalah karya asli untuk Hollowtide. Font: [Jersey 25](https://fonts.google.com/specimen/Jersey+25) dan [Nunito](https://fonts.google.com/specimen/Nunito), keduanya berlisensi SIL Open Font License.
