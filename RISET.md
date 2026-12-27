# Riset pasar malam dan penerapannya di Lentera Malam

Disusun 27 Desember 2026. Angka di dalam game (persentase, biaya, ambang) adalah **angka rancangan game**, bukan temuan penelitian. Sumber dipakai untuk memilih masalah apa yang dimodelkan.

Tanda: **[penuh]** isi halaman dibaca langsung, **[ringkasan]** hanya dari abstrak atau cuplikan hasil pencarian.

## Masalah, sumber, dan mekanik

| Masalah di lapangan | Sumber | Mekanik di game |
|---|---|---|
| Pengelolaan sampah pasar malam luar ruang kurang diperhatikan | [Studi pasar malam Selangor](https://dialnet.unirioja.es/descarga/articulo/9471567.pdf) [ringkasan] | Kebersihan pasar, sampah terlihat di peta, Pos Kebersihan, Bank Sampah |
| Budaya keamanan pangan dipengaruhi beban kerja dan umpan balik | [Pasar malam Cebu](https://cactus-journal-of-tourism.ase.ro/articles/cactus-2018-10) [ringkasan] | Kebersihan per lapak, keracunan, pelatihan higiene, cuci tangan, Gudang Es |
| Kepuasan ditentukan ragam, harga terjangkau, dan suasana | [Ulasan Google pasar malam Phuket](https://animorepository.dlsu.edu.ph/apssr/vol21/iss3/6) [ringkasan] | Bonus keragaman jualan, harga wajar, panggung |
| Daya tarik titik tertentu mengubah arus pejalan | [Simulasi agen Shida Night Market](https://mdpi.com/2071-1050/13/14/8015) [penuh] | Blok dekat gerbang lebih ramai, wahana dan panggung menarik lapak sebloknya |
| Waktu tunggu yang dirasakan dan kenyamanan area tunggu | [Kepuasan waktu tunggu](https://repository.ubaya.ac.id/49754/1/Spicing%20Up%20Perceptions%20Waiting%20Time%20Satisfaction%20in%20Indonesian%20Spicy%20Noodle%20Chains.pdf) [ringkasan, bukan studi pasar malam] | Lesehan menambah kesabaran, antrean pendek menarik pembeli |
| Kecelakaan wahana | [Kora-kora Pekalongan](https://www.inews.id/regional/jateng/jatuh-dari-kora-kora-di-pasar-malam-pekalongan-1-tewas-dan-3-orang-luka-luka/all), [bianglala Colomadu](https://www.detik.com/jateng/berita/d-7052446/wahana-pasar-malam-di-colomadu-dibongkar-imbas-bianglala-rontok-ini-kata-camat) [ringkasan berita] | Kelaikan wahana, servis, penyegelan, Posko Medis |
| Sengatan listrik dan kemarahan warga | [Pasar malam Serang](https://www.liputan6.com/regional/read/5437446/pasar-malam-di-serang-banten-dibakar-warga-usai-seorang-anak-tewas-tersengat-listrik) [ringkasan berita] | Daya listrik, genset, korsleting, kebakaran kompor, Pos Damkar |
| Izin dan parkir di atas tarif | [Pasar malam Yogyakarta](https://mojok.co/kilas/pasar-malam-di-kawasan-sumbu-filosofi-pemkot-jogja-sebut-tak-berizin/) [ringkasan berita] | Izin keramaian berbatas waktu, razia, tarif parkir resmi atau mahal |
| Pungli dan preman | [Komidi Puter](https://jsrw.ikj.ac.id/index.php/jurnal/article/download/73/60/119), [Pasar Kaget Gasibu](https://mojok.co/terminal/?p=333991) [penuh] | Kejadian preman, bisa ditolak dengan izin dan pos keamanan |
| Pendapatan rendah dan tak menentu | [Survei KRI Malaysia](https://www.krinstitute.org/publications/nexus-survey-preliminary-findings-vulnerabilities-and-needs-within-the-night-market-ecosystem) [ringkasan] | Tanggal muda dan tua, cuaca, patungan warga saat modal habis |
| Gangguan tidur pedagang pasar malam | [Studi pedagang Thailand](https://digibug.ugr.es/bitstream/handle/10481/58438/Nguyen_Sustainable%20development.pdf?sequence=1) [ringkasan] | Tenaga penjual, libur, shift bergilir |
| Adopsi pembayaran QR oleh pedagang | Beberapa studi pasar tradisional, bukan pasar malam [ringkasan] | Kebijakan QRIS |

## Desain game simulasi

- [How to tune a simulation game](https://www.gamedeveloper.com/design/how-to-tune-a-simulation-game) [penuh]: pengeluaran rutin naik tiap kota, dan hindari "spiral kematian". Penerapan: biaya izin dan kas RT dikali tingkat kota, ada peringatan sebelum hukuman, patungan warga, dan tes keseimbangan minggu pertama di `rules.test.js`.

## Tambahan tahap kedua

| Masalah | Mekanik |
|---|---|
| Kepadatan dan tata letak | Tiap blok punya daya tampung per 15 menit. Blok sesak dihindari dan pembeli lebih cepat pergi. Ada kebijakan lorong searah |
| Beban kerja pedagang | Karyawan direkrut satu per satu, punya sifat, upah, dan tenaga. Yang lelah memulihkan diri sendiri |
| Bising bagi warga | Kampung di sisi barat. Panggung, wahana, dan genset di blok barat lebih mengganggu daripada di blok timur |

## Uji keseimbangan

Pemain otomatis (bukan pemain optimal) dijalankan 450 hari game dengan dua angka acak. Kota pertama ditempuh 56–66 hari, kota berikutnya 16–33 hari, tanpa kebuntuan uang. Setelah kota terakhir uang terus menumpuk karena tidak ada lagi yang bisa dibeli.

## Akhir permainan

Rancangan game, bukan dari riset. Di Hong Kong: tiga proyek warisan (Yayasan Pedagang, Museum Pasar Malam, Menara Lentera) dengan syarat warga, kebersihan, ragam jualan, dan lahan, lalu Festival Akbar sebagai malam penutup bernilai 0–100. Pemain otomatis tamat pada hari ke-243 sampai 256 dengan nilai 74–83.

## Yang belum dimodelkan

- Arus pejalan per orang (tabrakan dan rute). Kepadatan dihitung per blok.
