// Ciri tiap kota: empat jualan khas, bonus dan tantangan, skenario, dan dua kejadian.
// Data murni (tanpa impor), dipakai aturan, game, dan perender gambar.

// Empat slot jualan; tiap jualan khas menggantikan satu jualan umum dengan ukuran yang sama.
export const SLOTS = [
  { replaces: 'esteh', size: 2, build: 60000, cost: 1500, fair: 6000, serve: 8, daya: 1, vendor: 0 },
  { replaces: 'cilok', size: 2, build: 90000, cost: 1800, fair: 8500, serve: 10, daya: 2, vendor: 1, spoil: 0.3, fire: true },
  { replaces: 'jagung', size: 2, build: 65000, cost: 1200, fair: 6500, serve: 10, daya: 1, vendor: 1, spoil: 0.1, fire: true },
  { replaces: 'nasgor', size: 3, build: 220000, cost: 7000, fair: 22000, serve: 22, daya: 2, vendor: 4, spoil: 0.35, fire: true },
];

// stalls berurutan sesuai SLOTS: [id, nama, nama Lv3+, id bahan, nama bahan, emoji].
// cheap = nomor slot yang bahannya 20% lebih murah. Pengali lain: spoil, ramai, kotor, bising, listrik, lelah, sewa; sabar = menit.
export const KHAS = {
  1: {
    theme: 'pesisir',
    stalls: [['eskelapa', 'Es Kelapa', 'Es Kelapa Jeruk', 'kelapa', 'Kelapa muda', '🥥'], ['otak', 'Otak-otak', 'Otak-otak Tenggiri', 'otak', 'Adonan otak-otak', '🍢'],
      ['kerupuk', 'Kerupuk Ikan', 'Kerupuk Ikan Jumbo', 'kerupuk', 'Kerupuk ikan mentah', '🍘'], ['ikanbakar', 'Ikan Bakar', 'Ikan Bakar Rica', 'ikan', 'Ikan segar', '🐟']],
    cheap: [1, 2, 3], spoil: 1.5, perk: 'Bahan hasil laut 20% lebih murah, tetapi semua bahan segar 50% lebih cepat basi.',
    scenario: { name: 'Pesta Laut', story: 'Nelayan Teluk Biru menggelar pesta laut. Buktikan pasarmu pantas jadi tuan rumah.' },
    chance: ['nelayan', 'Perahu nelayan merapat membawa ikan', 'Borong 20 ikan setengah harga'],
    trouble: ['pasang', 'Air laut pasang menggenangi pasar', 'Pasang karung pasir', 'Tunggu surut'],
  },
  2: {
    theme: 'betawi',
    stalls: [['selendang', 'Es Selendang Mayang', 'Selendang Mayang Nangka', 'selendang', 'Selendang & santan', '🍧'], ['keraktelor', 'Kerak Telor', 'Kerak Telor Bebek', 'ketan', 'Ketan & telur', '🍳'],
      ['gejrot', 'Tahu Gejrot', 'Tahu Gejrot Pedas', 'tahu', 'Tahu pong', '🧈'], ['soto', 'Soto Betawi', 'Soto Betawi Istimewa', 'sandung', 'Daging sandung', '🍲']],
    ramai: 1.1, bising: 1.5, perk: 'Alun-alun ramai: pengunjung +10%, tetapi warga 50% lebih terganggu bising.',
    scenario: { name: 'Lebaran Betawi', story: 'Kota Raya merayakan Lebaran Betawi. Pasarmu diminta menjamu tamu dari seluruh kota.' },
    chance: ['ondel', 'Rombongan ondel-ondel minta lewat pasar', 'Siapkan 20 porsi daging tambahan'],
    trouble: ['demo', 'Jalan alun-alun ditutup untuk pawai', 'Sewa pemandu jalan', 'Tunggu pawai lewat'],
  },
  3: {
    theme: 'melayu',
    stalls: [['tehtarik', 'Teh Tarik', 'Teh Tarik Halia', 'susukental', 'Susu kental & teh', '🍵'], ['apam', 'Apam Balik', 'Apam Balik Keju', 'apam', 'Adonan apam', '🥞'],
      ['canai', 'Roti Canai', 'Roti Canai Telur', 'canai', 'Adonan canai', '🫓'], ['nasilemak', 'Nasi Lemak', 'Nasi Lemak Ayam', 'santan', 'Beras santan', '🍛']],
    cheap: [2, 3], kotor: 1.3, perk: 'Santan dan adonan 20% lebih murah, tetapi udara lembap membuat lapak 30% lebih cepat kotor.',
    scenario: { name: 'Malam Merdeka', story: 'Kuala Lumpur bersiap untuk malam kemerdekaan. Pasar terbaik akan disorot.' },
    chance: ['pemasok', 'Pemasok santan menawarkan sisa panen', 'Borong 20 beras santan setengah harga'],
    trouble: ['asap', 'Jerebu: asap menyelimuti kota', 'Bagikan masker', 'Tunggu angin'],
  },
  4: {
    theme: 'thai',
    stalls: [['thaitea', 'Es Teh Thai', 'Teh Thai Susu', 'tehthai', 'Teh Thai', '🧋'], ['lumpia', 'Lumpia Thai', 'Lumpia Udang', 'lumpia', 'Isian lumpia', '🌯'],
      ['ketan', 'Ketan Mangga', 'Ketan Mangga Durian', 'mangga', 'Mangga matang', '🥭'], ['padthai', 'Pad Thai', 'Pad Thai Udang', 'kwetiau', 'Kwetiau & udang', '🍜']],
    cheap: [0, 2, 3], lelah: 1.3, perk: 'Bahan segar 20% lebih murah, tetapi panas membuat penjual 30% lebih cepat lelah.',
    scenario: { name: 'Festival Songkran', story: 'Songkran tiba dan seluruh Bangkok turun ke jalan. Jangan sampai mereka kecewa.' },
    chance: ['kebun', 'Kebun mangga mengirim kelebihan panen', 'Borong 20 kwetiau setengah harga'],
    trouble: ['gerahparah', 'Gelombang panas melanda', 'Pasang kipas kabut', 'Tunggu sejuk'],
  },
  5: {
    theme: 'taipei',
    stalls: [['boba', 'Teh Boba', 'Boba Gula Aren', 'boba', 'Mutiara tapioka', '🧋'], ['tahuharum', 'Tahu Goreng Taipei', 'Tahu Goreng Acar', 'tahufer', 'Tahu fermentasi', '🧈'],
      ['bakpao', 'Bakpao', 'Bakpao Isi Lengkap', 'bakpao', 'Adonan bakpao', '🥟'], ['misapi', 'Mi Daging Sapi', 'Mi Sapi Kuah Kental', 'mi', 'Mi & daging sapi', '🍜']],
    sabar: 15, sewa: 2, perk: 'Pembeli mau antre 15 menit lebih lama, tetapi sewa lapak dua kali lipat.',
    scenario: { name: 'Festival Lampion', story: 'Ribuan lampion akan diterbangkan di Taipei. Antrean panjang menunggu lapakmu.' },
    chance: ['grosirmi', 'Pabrik mi mengobral stok', 'Borong 20 mi setengah harga'],
    trouble: ['topan', 'Peringatan topan mendekat', 'Perkuat tenda', 'Tunggu reda'],
  },
  6: {
    theme: 'hongkong',
    stalls: [['tehsusu', 'Teh Susu', 'Teh Susu Sutra', 'susu', 'Susu evaporasi', '🥛'], ['baksokari', 'Bakso Ikan Kari', 'Bakso Kari Pedas', 'baksoikan', 'Bakso ikan', '🍢'],
      ['waffle', 'Waffle Telur', 'Waffle Telur Cokelat', 'waffle', 'Adonan waffle', '🧇'], ['dimsum', 'Dimsum', 'Dimsum Udang', 'dimsum', 'Isian dimsum', '🥟']],
    ramai: 1.15, listrik: 0.8, perk: 'Pelabuhan padat: pengunjung +15%, tetapi daya listrik tersedia 20% lebih sedikit.',
    scenario: { name: 'Malam Pelabuhan', story: 'Kapal pesiar bersandar semalam penuh. Hong Kong menunggu pasar yang layak dikenang.' },
    chance: ['kapal', 'Gudang pelabuhan melelang isi peti dingin', 'Borong 20 dimsum setengah harga'],
    trouble: ['kabut', 'Kabut tebal menutup pelabuhan', 'Pasang lampu sorot', 'Tunggu kabut tipis'],
  },
};

// Jualan khas -> jualan umum yang digantikannya (dipakai juga untuk ukuran gambar dan selera pembeli).
export const TWIN = Object.fromEntries(Object.values(KHAS).flatMap(city => city.stalls.map(([id], slot) => [id, SLOTS[slot].replaces])));
