// Dua fitur unik tiap bangunan: terbuka di Lv5 dan Lv10.
import { KHAS } from './khas.js';
// Kunci per lapak: harga, cepat, laris, hemat, kursi, bersih, awet. Kunci se-pasar: ramai, sabar, warga, sampah, untung, basi, daya, exp.
export const PERK_LEVELS = [5, 10];

export const PERKS = {
  esteh: [['Teh Tarik', 'harga', 0.12], ['Gentong Es Raksasa', 'kursi', 1]],
  gulali: [['Gulali Karakter', 'laris', 0.3], ['Mesin Gula Hemat', 'hemat', 0.35]],
  cilok: [['Saus Rahasia', 'harga', 0.15], ['Dandang Susun', 'cepat', 0.3]],
  jagung: [['Aroma Arang Batok', 'ramai', 0.04], ['Panggangan Putar', 'kursi', 1]],
  gelang: [['Hadiah Bertingkat', 'laris', 0.3], ['Arena Juara', 'exp', 0.05]],
  nasgor: [['Wajan Dua Tungku', 'kursi', 1], ['Resep Legendaris', 'harga', 0.2]],
  mainan: [['Rakitan Sendiri', 'hemat', 0.3], ['Edisi Kolektor', 'harga', 0.25]],
  pancing: [['Ikan Koi Emas', 'laris', 0.35], ['Kolam Arus', 'kursi', 2]],
  bakso: [['Kuah Tulang', 'harga', 0.15], ['Mangkuk Siap Saji', 'cepat', 0.35]],
  sate: [['Kipas Otomatis', 'cepat', 0.3], ['Bumbu Madura Asli', 'ramai', 0.05]],
  martabak: [['Loyang Ganda', 'kursi', 1], ['Topping Premium', 'harga', 0.22]],
  komidi: [['Musik Kenangan', 'sabar', 5], ['Komidi Dua Tingkat', 'kursi', 4]],
  bianglala: [['Kabin Romantis', 'harga', 0.15], ['Lampu Kota', 'ramai', 0.1]],
  korakora: [['Sabuk Juara', 'awet', 0.4], ['Ayunan Penuh', 'kursi', 3]],
  hantu: [['Kostum Baru', 'laris', 0.3], ['Lorong Rahasia', 'harga', 0.25]],
  toiletbayar: [['Wangi Melati', 'untung', 15000], ['Kamar Rias', 'untung', 120000]],
  atm: [['Tarik Tunai Cepat', 'ramai', 0.02], ['Bank Keliling', 'untung', 100000]],
  capit: [['Boneka Langka', 'untung', 40000], ['Capit Raksasa', 'ramai', 0.04]],
  photobooth: [['Properti Lucu', 'ramai', 0.03], ['Cetak Kilat', 'untung', 200000]],
  pijat: [['Pijat Refleksi', 'sabar', 5], ['Ruang Santai', 'untung', 250000]],
  kiossewa: [['Penyewa Tetap', 'untung', 80000], ['Deretan Kios', 'untung', 500000]],
  toilet: [['Toilet Wangi', 'ramai', 0.03], ['Toilet Keluarga', 'warga', 3]],
  sampah: [['Gerobak Listrik', 'sampah', 15], ['Pasukan Hijau', 'warga', 4]],
  info: [['Pengeras Suara', 'ramai', 0.03], ['Pusat Wisata', 'ramai', 0.07]],
  keamanan: [['Ronda Warga', 'warga', 3], ['Pasar Aman', 'sabar', 5]],
  mushola: [['Air Wudu Jernih', 'warga', 3], ['Serambi Teduh', 'sabar', 5]],
  panggung: [['Tata Lampu', 'ramai', 0.06], ['Bintang Tamu', 'ramai', 0.12]],
  lesehan: [['Tikar Pandan', 'sabar', 5], ['Saung Keluarga', 'ramai', 0.05]],
  wastafel: [['Sabun Otomatis', 'sampah', 6], ['Air Minum Gratis', 'ramai', 0.04]],
  banksampah: [['Kompos', 'untung', 40000], ['Kerajinan Daur Ulang', 'untung', 250000]],
  pendingin: [['Es Kristal', 'basi', 0.25], ['Ruang Beku', 'basi', 0.5]],
  genset: [['Kabel Rapi', 'daya', 10], ['Panel Surya', 'daya', 40]],
  damkar: [['Pelatihan Warga', 'warga', 3], ['Sertifikat Aman', 'exp', 0.05]],
  posko: [['Dokter Jaga', 'warga', 4], ['Klinik Pasar', 'exp', 0.08]],
  // Tingkat tertinggi 5: hanya fitur Lv5 yang bisa tercapai.
  poskaryawan: [['Juru Latih', 'exp', 0.05]],
  pangkalan: [['Rute Hafal', 'ramai', 0.03]],
  balaiwarga: [['Gotong Royong', 'sampah', 15]],
  taman: [],
  bengkel: [['Alat Lengkap', 'exp', 0.04], ['Mekanik Andal', 'warga', 3]],
  promosi: [['Kostum Baru', 'ramai', 0.03], ['Parade Keliling', 'ramai', 0.05]],
  airminum: [['Teh Hangat', 'warga', 3], ['Warung Ramah', 'sabar', 5]],
};
// Fitur jualan khas sama menurut slotnya (minuman, dua jajanan, makanan berat).
const SLOT_PERKS = [
  [['Bahan Segar', 'harga', 0.1], ['Gerobak Teduh', 'cepat', 0.15]],
  [['Bumbu Turun Temurun', 'laris', 0.15], ['Meja Panjang', 'kursi', 1]],
  [['Tahan Lama', 'hemat', 0.1], ['Oleh-oleh Khas', 'harga', 0.1]],
  [['Resep Andalan', 'laris', 0.15], ['Meja Keluarga', 'kursi', 1]],
];
for (const { stalls } of Object.values(KHAS)) stalls.forEach(([id], n) => { PERKS[id] = SLOT_PERKS[n]; });

export const PERK_TEXT = {
  harga: v => `harga wajar +${Math.round(v * 100)}%`,
  cepat: v => `layanan ${Math.round(v * 100)}% lebih cepat`,
  laris: v => `daya tarik lapak +${Math.round(v * 100)}%`,
  hemat: v => `${Math.round(v * 100)}% penjualan tidak memakai stok`,
  kursi: v => `+${v} pelayan atau kursi`,
  bersih: v => `kotor ${Math.round(v * 100)}% lebih lambat`,
  awet: v => `wahana aus ${Math.round(v * 100)}% lebih lambat`,
  ramai: v => `pengunjung pasar +${Math.round(v * 100)}%`,
  sabar: v => `pembeli mau antre ${v} menit lebih lama`,
  warga: v => `hubungan warga +${v} tiap malam`,
  sampah: v => `kebersihan pasar +${v} tiap malam`,
  untung: v => `pemasukan Rp${v.toLocaleString('id-ID')} tiap malam`,
  basi: v => `bahan basi berkurang ${Math.round(v * 100)}%`,
  daya: v => `daya listrik +${v}`,
  exp: v => `EXP +${Math.round(v * 100)}%`,
};

const active = (st, key) => (!st || st.work ? 0 : (PERKS[st.type] ?? []).reduce((sum, [, k, v], n) => sum + (k === key && st.level >= PERK_LEVELS[n] ? v : 0), 0));

export const perk = (st, key) => active(st, key);

export const marketPerk = (s, key) => s.stalls.reduce((sum, st) => sum + active(st, key), 0);
