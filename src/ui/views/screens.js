// Layar tamat, ringkasan offline, dan panduan.
import { HISTORY_DAYS } from '../../rules/constants.js';
import { AWAY_HOURS, DAY_MINUTES } from '../../rules/offline.js';
import { CITIES, cityOf } from '../../rules/places.js';
import { rp } from '../dom.js';

// Layar tamat: nilai malam Festival Akbar dan rangkuman perjalanan.
export function endingView(s) {
  const node = document.createElement('div');
  node.className = 'report';
  const e = s.ending, add = (tag, text, className = '') => node.append(Object.assign(document.createElement(tag), { textContent: text, className }));
  add('h3', `${e.title}, nilai ${e.score} dari 100`);
  add('p', `Festival Akbar di ${cityOf(s).name} didatangi ${e.visitors.toLocaleString('id-ID')} pengunjung, ${e.sold.toLocaleString('id-ID')} membeli, omzet ${rp(e.revenue)}.`);
  add('p', `Perjalanan ${e.day} hari, dari gerobak es teh di Sidomulyo sampai ${CITIES.length} kota. ${s.branches.length} cabang masih berjalan dan Menara Lentera menyala setiap malam.`);
  add('p', 'Tamat. Pasarmu tetap bisa dimainkan sepuasnya.', 'badge');
  return node;
}

const span = ms => {
  const real = Math.floor(ms / 60000), hours = Math.floor(real / 60), mins = real % 60;
  return [hours && `${hours} jam`, (mins || !hours) && `${mins} menit`].filter(Boolean).join(' ');
};

export function awayView(away) {
  const node = document.createElement('div');
  node.className = 'report';
  const add = (tag, text, className = '') => node.append(Object.assign(document.createElement(tag), { textContent: text, className }));
  const days = away.reports.length;
  add('h3', `Kamu pergi ${span(away.elapsed)}`);
  add('p', away.capped ? `Yang dihitung ${AWAY_HOURS} jam: batas offline tercapai, sisanya tidak dihitung.`
    : `Yang dihitung ${span((away.minutes * 3600000) / DAY_MINUTES)} (batas ${AWAY_HOURS} jam).`, 'small');
  add('p', 'Saat offline pasar berjalan pelan: 1 jam nyata = 1 hari pasar.', 'small');
  add('p', `${away.sold} pembeli dilayani, omzet ${rp(away.revenue)}.`);
  add('p', `Uang ${away.money < 0 ? 'berkurang' : 'bertambah'} ${rp(Math.abs(away.money))}.`);
  add('p', away.bought.qty ? `Kurir langganan membeli ${away.bought.qty} bahan seharga ${rp(away.bought.cost)}.`
    : away.subscribed ? 'Langganan jasa antar aktif; stok masih cukup.' : 'Stok tidak dibeli otomatis. Sewa jasa antar di menu "Belanja".', 'small');
  if (days) {
    add('p', `${days} hari game ditutup (hari ke-${away.reports[0].day} sampai ${away.reports[days - 1].day}). ${days > HISTORY_DAYS ? `${HISTORY_DAYS} malam terakhirnya` : 'Rinciannya'} ada di Riwayat.`, 'badge');
    // Peristiwa yang sama cukup disebut sekali.
    [...new Set(away.reports.flatMap(r => r.notes))].slice(0, 6).forEach(t => add('p', t, 'small'));
  }
  return node;
}

// Ringkasan temuan riset dan artinya di dalam game.
export const GUIDE = [
  ['Sampah', 'Studi pasar malam Selangor menilai pengelolaan sampah paling sering terabaikan.', 'Tiap porsi menambah sampah. Pos Kebersihan dan Bank Sampah membersihkan (petugas pos keliling menyapu kalau kebersihan di bawah 60); Bank Sampah juga menghasilkan uang.'],
  ['Higiene makanan', 'Studi Cebu: beban kerja dan umpan balik menentukan budaya keamanan pangan.', 'Lapak makanan makin kotor saat ramai dan saat penjual lelah. Bersihkan sebelum di bawah 20 atau ada yang sakit.'],
  ['Kepuasan pengunjung', 'Ulasan pasar malam Phuket: ragam, harga terjangkau, dan suasana paling menentukan.', 'Ragam jualan menambah pengunjung. Harga di atas wajar membuat batal beli.'],
  ['Antrean', 'Antrean bisa terbaca sebagai tanda laris, asal ruang tunggunya nyaman.', 'Antrean pendek menarik pembeli. Lesehan membuat mereka mau menunggu lebih lama.'],
  ['Tata letak', 'Simulasi Shida Night Market: daya tarik tiap titik mengubah arus pejalan.', 'Blok dekat gerbang lebih ramai. Wahana dan panggung menarik pembeli ke lapak sebloknya. Bangunan bisa dipindah ke komplek lain sebelum pasar buka, dengan ongkos dan tukang. Semua bangunan selain wahana bisa diputar ke empat arah; antreannya ikut ke depan muka bangunan.'],
  ['Keselamatan wahana', 'Pemberitaan: sandaran kora-kora patah, bianglala dan seluncuran roboh.', 'Kelaikan wahana turun tiap malam. Servis sebelum di bawah 40.'],
  ['Listrik dan api', 'Pemberitaan: anak tersengat listrik di pasar malam hingga warga marah.', 'Beban melebihi daya memicu korsleting. Kompor lapak bisa terbakar; siapkan Pos Damkar.'],
  ['Izin, pungli, parkir', 'Pasar malam tanpa izin di Yogyakarta dipersoalkan, termasuk parkir di atas tarif.', 'Izin keramaian berlaku 10 malam. Preman bisa ditolak kalau ada pos keamanan dan izin. Parkir mahal dibenci warga.'],
  ['Warga sekitar', 'Akses jalan terpakai parkir dan sampah adalah keluhan yang umum.', 'Bising, sampah, dan parkir menurunkan hubungan warga. Kas RT memulihkannya.'],
  ['Kejadian malam', 'Riset menyarankan hasil yang tidak pasti dan akibat yang terlihat membuat keputusan terasa bermakna.', 'Tiap malam ada 1–3 kejadian: peluang (hijau) dan masalah (merah). Yang tidak dijawab memakai pilihan terakhir.'],
  ['Mini game', 'Ulasan game sejenis: mini game yang wajib memutus alur, yang bisa dilewati lebih disukai.', 'Kira-kira dua malam sekali ada tantangan berhadiah: pengunjung naik 5–30% selama sejam, dan skor sempurna memberi 1 Koin Lentera. Beberapa masalah juga bisa ditangani sendiri tanpa biaya. Jam pasar berhenti selama bermain, dan semuanya boleh dilewati.'],
  ['Selera pembeli', 'Studi permainan: hasil yang belum pasti lebih dinikmati daripada menang mudah.', 'Tiap pagi ada dua dugaan selera. Satu laris dan mau bayar lebih, satu lesu; jawabannya muncul di laporan.'],
  ['Mulut ke mulut', 'Studi pasar malam Shilin: kepuasan berhubungan dengan niat datang lagi.', 'Malam yang memuaskan menambah pengunjung besok; banyak yang kecewa menguranginya. Promo malam ini menambah ramai dengan harga dipotong.'],
  ['Tamu istimewa', 'Hadiah untuk pasar yang dirawat (rancangan game, bukan temuan riset).', 'Pasar bersih, reputasi baik, dan warga senang mendatangkan tamu yang memborong, membayar lebih, atau menarik pembeli lain.'],
  ['Fasilitas bertingkat', 'Rancangan game.', 'Pos Karyawan mempercepat penjual, Pangkalan Kurir mempercepat antaran. Tingkat lanjutnya menunggu Balai Pasar naik.'],
  ['Meredam bising', 'Akses jalan terpakai, bising, dan sampah adalah keluhan warga yang umum.', 'Taman Peredam meredam kompleknya, Genset Lv2 senyap, dan Balai Warga memulihkan hubungan tiap malam.'],
  ['Penghidupan pedagang', 'Survei pedagang pasar malam: pendapatan rendah tak menentu, dan gangguan tidur lebih sering.', 'Cuaca dan tanggal tua menggoyang pendapatan. Penjual bisa lelah; beri libur atau shift.'],
];

export function guideView() {
  const node = document.createElement('div');
  node.className = 'report';
  GUIDE.forEach(([title, finding, inGame]) => {
    const panel = document.createElement('section');
    panel.className = 'panel';
    const h = document.createElement('h3'), a = document.createElement('p'), b = document.createElement('p');
    h.textContent = title;
    a.textContent = finding;
    b.textContent = `Di game: ${inGame}`;
    panel.append(h, a, b);
    node.append(panel);
  });
  return node;
}
