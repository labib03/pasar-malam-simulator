# Peta fitur

Baca sebelum menambah atau mengubah fitur (lihat `AGENTS.md`). Kalau mengubah satu baris, periksa semua yang disebut di **Bersinggungan dengan**.

## Alur permainan

Siang: belanja bahan, bangun, atur harga. 17.00–23.00: pasar buka, pembeli datang. Tutup: laporan, biaya, EXP, lalu hari berganti (`tick` → `closeNight`). Game ditutup: waktu dikejar saat dibuka lagi.

## Fitur

| Fitur | Aturan | Tampilan | Bersinggungan dengan |
| --- | --- | --- | --- |
| Waktu, pembeli, peluang beli, ramalan | `src/rules/simulation.js` (`crowdPerHour`, `stallWeights`, `visit`) | `src/ui/core.js`, `src/game/queue.js` | semua pengali keramaian (kondisi, cuaca, acara, event pasar, fitur unik, dekorasi, pangkat); ramalan di `insights.js` memakai fungsi yang sama |
| Bahan, belanja, ongkir, langganan | `src/rules/economy.js`, `src/rules/offline.js` | `src/ui/sheets.js`, `src/game/market.js`, `src/ui/hud.js` | event pasar, potongan pangkat, "belanja untuk besok", peringatan stok, kirim otomatis saat offline, basi semalam |
| Bangunan: daftar, biaya, level, layanan | `src/rules/constants.js`, `src/rules/stalls.js` | `src/ui/sheets.js`, `src/game/stall-views.js` | Balai dan tukang, fitur unik, lahan, sprite, misi, pencapaian, saran, harga wajar |
| Lahan bebas: taruh, pindah (juga antar komplek, `moveStall` dan `moveEffects`), putar 4 arah (`ROTATABLE`, `rotateStall`, `frontCells`), jalur | `src/rules/land.js`, `src/rules/places.js` | `src/game/world.js`, `src/game/routes.js` | rute NPC, antrean, migrasi simpanan, ukuran bangunan, sewa, syarat buka komplek, tukang dan Koin Lentera, karyawan dan petugas (nomor petak berubah), daya tarik dan bising |
| Bangunan pemasukan | `GOODS[*].income`, `incomeOf` di `economy.js`, `INCOME_SHARE` | `src/game/stall-views.js`, `src/game/queue.js` (mampir) | batas 25% di `night.js`, fitur unik `untung`, misi, laporan |
| Fitur unik Lv5/Lv10 | `src/rules/perks.js` | lembar bangunan | setiap bangunan di `GOODS` wajib punya entri (dites); kunci efek dipakai di `stalls.js`, `simulation.js`, `night.js`, `conditions.js`, `progress.js` |
| Pos pendukung: Bengkel, Pos Promosi, Pos Air Minum (efek hanya sekomplek) | `officers.js` (`WORKERS`, `promoBoost`, `drinkRelief`) | `patrol.js`, lembar pos; gambar `art/clay/support.js`, pembantu di `cast.png` | `stallWeights`, `factors`, lelah dan tenaga karyawan, peringatan wahana, Balai (terbuka), fitur unik |
| Petugas keliling: kebersihan, satpam, medis, manajer stok; peningkatan pos 3× biaya, 2× lama | `src/rules/officers.js` (`officersTick`, `sendGuard`, `DISPATCH`), `GOODS[*].aktif` | `src/game/patrol.js` (termasuk keliling menyapu saat `bersih` < `SWEEP_BELOW`), lembar pos | `tick` (juga offline), `job` di pos, `guard` di kejadian, `autoStock` (simpanan), kejadian copet dan pingsan, kurir dan ongkir, `stockTargets`, peringatan lapak kotor, `upgradeCost`/`upgradeTime` |
| Fasilitas bertingkat: Pos Karyawan, Pangkalan Kurir | `GOODS` (`max`, `balaiPer`, `unik`, `plate`), `staffBoost`, `deliveryMinutes` | lembar fasilitas, `movement.js` (rupa kurir) | layanan dan lelah, waktu antar dan ongkir (juga kirim otomatis offline), `dur` di simpanan |
| Hubungan warga: bising, peredam, Balai Warga, ambang | `wargaChange`, `noiseOf`, `WARGA` di `conditions.js` | `src/ui/panels.js` (Kelola) | genset Lv2 senyap, Taman Peredam per komplek, biaya izin, kebersihan, tamu istimewa |
| Balai Pasar, tukang, Koin Lentera | `src/rules/balai.js` | `src/ui/career.js`, `world.js` | level maksimal bangunan, bangunan terbuka, syarat komplek dan kota, pangkat, percepatan |
| Level, pangkat, EXP, Malam Ujian, target, pencapaian, dekorasi, ulasan, latih karyawan | `src/rules/progress.js` | `src/ui/career.js`, `src/ui/hud.js`, `src/ui/views/report.js` | penutupan malam, offline (ujian menunggu), koin, fitur yang terbuka per pangkat |
| Ikon Dunia: satu per kota, miniatur (koin) lalu bangunan besar (uang), pangkat 3 | `src/rules/landmarks.js` (urutan `LANDMARKS` sama dengan `CITIES`) | `src/ui/career.js`, `src/game/landmark-park.js` (komplek khusus `ICON_PARK`); gambar `src/assets/tier/ikon_*.png` (`art/clay/landmarks.js`, set `ikon`) | `decorBonus` (keramaian dan ramalan), pindah kota, `ikon`/`megah` di simpanan, komplek di barat Balai, teks pangkat 3 |
| Parkiran motor dan mobil, 3 tingkat | `src/rules/parking.js` | lembar parkiran (`sheets.js`), `src/game/lot.js`, gambar `src/assets/tier/mobil*.png` dan `atap_parkir.png` | keramaian (`parkingCrowd`), uang parkir di `night.js` (tambahan ikut batas 25%), tukang dan koin (`motorWork`/`mobilWork`), tarif, hubungan warga, pindah kota, misi |
| Kota khas: 4 jualan sendiri, bonus dan tantangan, skenario, 2 kejadian, set gambar (semua datanya di `khas.js`) | `src/rules/khas.js`, `balai.js` (`sold`), `economy.js` (`cityCost`); pengali kota di `conditions.js`, `simulation.js`, `night.js`, tagihan | daftar bangun, `src/game/base.js`; gambar `src/assets/kota1/` | belanja, basi, permintaan cuaca, saran, fitur unik, putar |
| Skenario kota: 3 tujuan, batas malam, hadiah | `src/rules/scenario.js` | lembar Juragan, peringatan pindah | penutupan malam, pindah kota, koin, dekorasi hadiah |
| Penumpang wahana: pembeli naik, ikut bergerak, turun, pulang (tontonan) | tidak memengaruhi aturan | `src/game/riders.js` | antrean (`queue.js` `served`), `spin` di `stall-views.js`, tutup pasar |
| Obrolan (balon dan celoteh) dan deru kendaraan (tontonan) | tidak memengaruhi aturan | `src/game/chatter.js`, `engine`/`voice` di `audio.js` | antrean (`queue.js`), penjual di `stall-views.js`, kendaraan `movement.js` dan `lot.js` (4 jenis motor `MOTOR_KINDS`, gambar `art/clay/render.py 64 motor`, tiap jenis punya bunyi di `MOTORS` `audio.js`), tombol dan volume efek |
| Saran (belanja, harga, bangunan, "cuma lihat") | `src/rules/insights.js`, `advice` di `night.js` | `src/ui/career.js`, `report.js` | peluang beli, biaya bangun, lahan kosong, harga kios dan antar |
| Penutupan malam, biaya (`bills`; upah per level `upkeep` hanya untuk lapak yang laku), laporan, riwayat | `src/rules/night.js`, `economy.js` | `src/ui/views/report.js`, `src/ui/views/history.js` | hampir semua; field baru di `night` harus masuk `TALLY` atau `loadNight` |
| Kondisi: kebersihan, warga, listrik, izin, bising, keramaian | `src/rules/conditions.js` | `src/ui/hud.js`, `src/ui/panels.js` | fasilitas, kebijakan, faktor pembeli, kejadian |
| Acara terjadwal: hari raya di tanggalnya, lainnya tiap 6 hari | `src/rules/events.js` | `src/ui/views/agenda.js`, `src/game/effects.js` | pakaian 17 Agustus, hadiah, syarat ujian, stok, kalender, spanduk |
| Kalender dan spanduk acara | `src/rules/calendar.js` (diturunkan, tidak disimpan) | `src/ui/views/calendar.js` (tab Kalender di lonceng), `inbox.js` (`banner`), tanggal di papan jam | acara, event pasar (hanya sampai besok), izin, kontrak penyewa, ujian, tanggal muda/tua (bulan 30 hari) |
| Tamu istimewa (dan VIP pangkat 5) | `src/rules/guests.js`, `visit` di `simulation.js` | `src/ui/core.js`, `src/ui/panels.js` (Kelola) | kebersihan, warga, reputasi, kabar mulut ke mulut; dihitung sebagai `vip` untuk EXP; `night.guests` di `loadNight` |
| Promo malam ini, kabar mulut ke mulut | `promo`, `factors` di `conditions.js`; `nextBuzz` di `night.js` | `src/ui/panels.js`, saran laporan | ramalan (lewat `factors`), harga di `visit`, direset tiap tutup / pindah kota |
| Pesanan khusus: tawaran ±tiap 3 hari (dari hari ke-4, 2 lapak makanan), porsi diambil dari sisa gudang saat tutup | `src/rules/pesanan.js` | tumpukan Perlu tindakan (`hud.js`), laporan | `settleOrder` di `night.js` (sebelum bahan basi), `demand` dan `stockTargets`, simpanan `pesanan`, pindah kota, Koin Lentera, selera |
| Selera pembeli harian (dari hari ke-3): dua dugaan, satu laris satu lesu | `market-events.js` (`tasteOf`, `tasteEffect`, `known` hanya di `visit`), `tasteHint` di `insights.js` | lonceng (Hari ini, Koran Pagi, kabar pagi), lembar Saran, laporan | `stallWeights`, peluang beli dan `pricey` di `visit`, `demand`/`shoppingList` (hanya petunjuk), jualan khas lewat `TWIN`; jualan baru harus masuk `TASTES` |
| Event pasar (harga, daya beli, keramaian) | `src/rules/market-events.js` | `hud.js`, lembar Saran | harga grosir, peluang beli, keramaian; ditentukan dari nomor hari |
| Kejadian mendadak: 1–3 per malam, peluang dan masalah | `src/rules/incidents.js` (`planNight`, `pickIncident`) | `hud.js`, `effects.js` | kondisi, uang, stok (borongan), kelaikan wahana, QRIS, posko, pakaian saat hujan; jadwal tersimpan di `night.plan` |
| Karyawan | `src/rules/staff.js` | `src/ui/panels.js`, `world.js` | layanan, kelelahan, upah, level karyawan |
| Misi | `src/rules/missions.js` | kartu di tumpukan kiri (`src/ui/hud.js`) dan lonceng tab Kabar (`src/ui/inbox.js`) | urutan tersimpan di `s.mission`: **tambahkan di akhir**, jangan disisipkan |
| Kota, cabang (setoran paling banyak 25% laba lapak, di `night.js`), warisan, Festival | `src/rules/places.js`, `state.js`, `src/rules/legacy.js` | `panels.js`, `src/ui/views/screens.js` | target, harga komplek, modal bawaan, syarat pangkat |
| Suara: efek dan musik latar (tombol terpisah) | `src/score.js` (per suasana: siang, pasar buka, dan 4 jenis kejadian lewat `moodOf`) | `src/audio.js`, `#music` dan `#mute` di `index.html`, geser volume di lembar Kelola (`src/ui/panels.js`) | jam buka pasar (`setNight` di `core.js`), pilihan tersimpan di localStorage, di luar simpanan permainan |
| Dipasang di HP, main tanpa internet | tidak punya aturan | `public/sw.js`, `public/manifest.webmanifest`, ikon di `public/` | `server.js` (daftar berkas yang disajikan); berkas baru hasil build di luar `assets/` harus ditambahkan di keduanya |
| Simpan, muat, offline, cadangan | `src/rules/state.js`, `offline.js` | `src/ui/persistence.js`, `src/store.js`, `server.js` | semua field state |
| Penyewa Kios Sewa: pelamar, tawar-menawar, kontrak, cerita | `src/rules/tenants.js` | `src/ui/lease.js`, `hud.js` (Perlu tindakan) | sewa dibatasi `RENT_SHARE` di `night.js`, `incomeOf` (kios berpenyewa dilewati), keramaian (`tenantBonus`), validasi di `state.js`, Koran Pagi |
| Bursa Pasar (saham fiktif) | `src/rules/stocks.js` | `src/ui/bursa.js` | event pasar, pangkat 4, batas modal ikut Balai, tombol menu bawah tersembunyi sebelum pangkat 4 (`hud.js`), `today.sahamBeli/sahamJual` di laporan, dividen di `night.js`, dicairkan saat pindah kota |
| Koran Pagi | `src/rules/news.js` (diturunkan, tidak disimpan) | `src/ui/inbox.js` | event pasar, acara, bursa, cerita penyewa |
| HUD: Perlu tindakan, lonceng, Sedang berjalan, menu bawah | tidak punya aturan | `index.html`, `src/ui/hud.js`, `src/ui/inbox.js`, `core.js` (`tabs`) | setiap lembar baru harus punya tempat di menu bawah atau tab; teks bantuan yang menyebut nama menu |
| Pesan (toast kiri bawah) dan ringkasan "Hari ini" | `today` di `insights.js` | `src/ui/inbox.js` (`toast`, `notify`, tab Hari ini), baris cuaca di `hud.js` | `say` = petunjuk (tidak disimpan), `notify` = kabar (masuk lonceng); cuaca, tanggal, event pasar, acara, `factors` |
| Adegan: penjual datang saat buka, pelaku kejadian, petugas | tidak memengaruhi aturan | `src/game/scenes.js`; gambar di `src/assets/cast.png` (`CAST` di `art/clay/scene.js`, digabung `art/clay/cast-pack.py`) | setiap kejadian baru di `incidents.js` perlu label dan adegan; petugas dipetakan dari id pilihan (`RESPONDER`) |
| Layar muat dan transisi masuk | tidak punya aturan | markup dan CSS di `index.html`, `src/ui/loader.js`; gambar `src/assets/loader.png` (potongan `cast.png`) | jam, sapaan, dan dialog "Selama kamu pergi" menunggu `revealed`; HUD masuk lewat kelas `entering` |
| Penjual dan karyawan di lapak (gerak) | tidak memengaruhi aturan | `src/game/crew.js`; pose di `src/assets/penjual.png` (`art/clay/scene.js`, set `penjual`) | antrean (bekerja saat melayani), penjual datang saat buka (`join` di `scenes.js`: lapak kosong sampai sampai), pasar induk |
| NPC: jalan, antrean, pakaian, kurir | tidak memengaruhi aturan | `src/game/base.js`, `src/game/crowd.js`, `src/game/movement.js`, `queue.js` | rute, cuaca, acara |

## Berkas pendukung

- Peta: `src/game/layout.js` (denah, warna kota, cahaya pasar induk), `src/game/iso.js`, `src/game/tier-frames.js` (ukuran sprite di luar lembar).
- Tanah, jalan, sungai: `src/game/ground.js` (digambar sekali ke satu tekstur; warna per kota dari `LOOK`).
- Cahaya pasar malam: `src/game/lights.js` (peta cahaya, pendar lampu, pantulan, lampu kendaraan) dan `src/game/ambient.js` (warna langit; dites di `ambient.test.js`). Bangunan atau hiasan baru yang menyala mendaftar lewat `pool`/`halo`.
- UI: `src/ui/index.js` (perakit), `src/ui/bindings.js` (tombol HTML), `src/ui/dom.js`, `src/ui/icons.js`, `src/style.css`, `index.html`.
- Lainnya: `src/main.js`, `src/audio.js`, `src/rules/index.js`, `RISET.md` (dasar riset mekanik), `docs/rancangan.md` (rancangan progresi dan angka sasaran).

## Daftar periksa bangunan baru

`GOODS` → `UNLOCK` di `balai.js` → dua fitur di `perks.js` → sprite (lembar peta atau `src/assets/tier/`) → ikon di daftar bangun (`goodFrame`) → kategori (`categoryOf`) → `loudness`/daya bila perlu → tes.
