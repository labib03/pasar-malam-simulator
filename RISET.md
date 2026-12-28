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

## Pemain betah, penyewa, dan saham (28 Desember 2026)

| Temuan | Sumber | Mekanik di game |
|---|---|---|
| Daya tarik game terkait rasa mampu, bebas memilih, dan terhubung | [Ryan, Rigby & Przybylski 2006](https://www.doi.org/10.1007/S11031-006-9051-8) [ringkasan] | Penyewa bernama dengan cerita berlanjut, Koran Pagi |
| Membangun dan menaikkan level berperan sebagai tujuan yang membuat pemain kembali | [Tesis Northeastern](https://repository.library.northeastern.edu/files/neu:bz61dv70z/fulltext.pdf) [ringkasan] | Bab cerita penyewa tiap 3 malam, kartu Sedang berjalan |
| Game idle didatangi berulang kali sehari | [Alharthi dkk., taksonomi game idle](https://research.monash.edu/en/publications/playing-to-wait-a-taxonomy-of-idle-games/) [ringkasan] | Harga saham dan pelamar berganti tiap hari |
| Penyewa jangkar membayar sewa lebih rendah karena mendatangkan pengunjung; kepergiannya merugikan tetangga | [Choi, Jarrow, Lebret & Liu 2023, draf](https://haas.berkeley.edu/wp-content/uploads/Co_tenancy_Paper_Choi_Jarrow_Lebret_Liu.pdf) [abstrak dan pendahuluan] | Penyewa yang meramaikan pasar menawar sewa lebih murah |
| Pendapatan pedagang dipengaruhi lokasi, modal, jenis dagangan | [Skripsi Pasar Ketapang](https://repository.ar-raniry.ac.id/id/eprint/24014/1/Fera%20Agustina%2C%20160604036%2C%20FEBI%2C%20IE%2C%20082370533991.pdf) [ringkasan] | Sewa tetap dihitung dari keramaian semalam dan level kios |
| Simulasi trading dengan pop-up soal diversifikasi dan overtrading menaikkan literasi sekitar 0,5 SD, lebih tinggi daripada tanpa pop-up (704 mahasiswa, kertas kerja belum ditelaah) | [Iannotta, Hartinger & Agasisti 2026](https://download.uni-mainz.de/RePEc/pdf/Discussion_Paper_2603.pdf) [abstrak] | Lima saham berbeda pemicu, biaya transaksi, batas modal, peringatan bahwa harga bisa turun |

## Kejadian malam dan penambah pembeli

| Temuan | Sumber | Mekanik di game |
|---|---|---|
| Toko depan dan tengah paling sering disinggahi; antrean dan proses memasak yang terlihat menarik orang berhenti | [Chiou & Bayer 2021, Shida Night Market](https://mdpi.com/2071-1050/13/14/8015) [sebagian; satu ruas jalan, satu malam] | Posisi dekat gerbang dan antrean (sudah ada). Demo masak belum dibuat |
| Motivasi belanja berhubungan dengan kepuasan, dan kepuasan dengan niat datang lagi | [Studi Shilin](https://francis-press.com/papers/1525) [abstrak] | Kabar mulut ke mulut |
| Ketidakpastian hasil menambah rasa tegang; keputusan terasa bermakna bila akibatnya terlihat | [Teori ketidakpastian](https://www.researchgate.net/publication/335319408_The_Role_of_Uncertainty_in_Moment-to-Moment_Player_Motivation_A_Grounded_Theory) [ringkasan] | Pilihan berisiko (liputan video), hasil kejadian ditampilkan |
| Pengaruh tekanan waktu terhadap kesenangan tidak konsisten | [Time pressure as design element](https://www.researchgate.net/publication/302074265_Time_Pressure_as_Video_Game_Design_Element_and_Basic_Need_Satisfaction) [ringkasan] | Tanpa hitung mundur yang terlihat |
| Promo berbatas waktu hasilnya campuran (toko daring) | [Limited-time scarcity](https://www.tandfonline.com/doi/full/10.1080/09593969.2022.2098360) [ringkasan] | Promo malam ini: potongan harga sebagai biaya, bukan untung pasti |

Tidak ditemukan bukti kuat bahwa hiburan langsung menambah pengunjung pasar. Tamu istimewa adalah rancangan game, bukan temuan riset.
