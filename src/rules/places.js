// Kota, blok lahan, petak, dan cuaca.
import { KHAS } from './khas.js';

// ---------- kota ----------
export const CITIES = [
  { name: 'Sidomulyo', kind: 'Kampung, Jawa', blocks: 4, crowd: 1, target: 150000000, demand: {} },
  { name: 'Teluk Biru', kind: 'Kota pesisir', blocks: 6, crowd: 1.5, target: 1200000000, demand: { esteh: 1.6, pancing: 1.4 } },
  { name: 'Kota Raya', kind: 'Alun-alun kota besar', blocks: 8, crowd: 2, target: 4000000000, demand: { nasgor: 1.4, bianglala: 1.4 } },
  { name: 'Kuala Lumpur', kind: 'Pasar malam Malaysia', blocks: 10, crowd: 2.4, target: 9000000000, demand: { nasgor: 1.6, gulali: 1.3 } },
  { name: 'Bangkok', kind: 'Pasar malam Thailand', blocks: 10, crowd: 2.8, target: 18000000000, demand: { esteh: 1.8, mainan: 1.3, sate: 1.3 } },
  { name: 'Taipei', kind: 'Gang jajanan Taiwan', blocks: 12, crowd: 3.3, target: 30000000000, demand: { martabak: 1.5, bakso: 1.5, gelang: 1.4 } },
  { name: 'Hong Kong', kind: 'Pasar malam pelabuhan', blocks: 12, crowd: 3.8, target: 50000000000, demand: { sate: 1.6, hantu: 1.5, korakora: 1.3 } },
];

// Bonus dan tantangan kota (khas.js). cheap = id bahan yang lebih murah.
CITIES.forEach((city, n) => {
  if (!KHAS[n]) return;
  const { stalls, cheap = [], scenario, chance, trouble, theme, ...traits } = KHAS[n];
  Object.assign(city, traits, { cheap: cheap.map(slot => stalls[slot][3]) });
});

export const MOVE_REP = 4;
// Balai minimal untuk pindah dari kota ke-n.
export const MOVE_BALAI = [4, 5, 6, 7, 8, 9, 10];

export const cityOf = s => CITIES[s.city];

export const BLOCKS = [
  { name: 'Lapangan Kampung', price: 0, lot: 30000 },
  { name: 'Pelataran Pasar', price: 5000000, lot: 60000 },
  { name: 'Tepi Sungai', price: 40000000, lot: 100000 },
  { name: 'Alun-Alun', price: 250000000, lot: 150000 },
  { name: 'Dermaga Timur', price: 600000000, lot: 200000 },
  { name: 'Taman Lampion', price: 1200000000, lot: 250000 },
  { name: 'Gang Kuliner', price: 2000000000, lot: 300000 },
  { name: 'Plaza Utama', price: 3000000000, lot: 400000 },
  { name: 'Pelataran Stasiun', price: 4500000000, lot: 500000 },
  { name: 'Arena Wahana', price: 6000000000, lot: 550000 },
  { name: 'Promenade Lampu', price: 8000000000, lot: 600000 },
  { name: 'Taman Budaya', price: 10000000000, lot: 700000 },
];

// Posisi petak di dalam blok (kolom, baris, sisi). Sengaja beda ukuran dan berjarak.
export const LAYOUT = [[1, 1, 2], [5, 1, 3], [11, 1, 2], [1, 6, 4], [7, 7, 2], [11, 6, 3]];

// Tiap komplek berukuran BW x BH ubin dan punya paling banyak BLOCK_SIZE bangunan; petak = komplek * BLOCK_SIZE + urutan.
export const BW = 20, BH = 14;

export const BLOCK_SIZE = 24, PLOTS = BLOCKS.length * BLOCK_SIZE;

// Komplek di utara jalan pintunya di sisi bawah, yang di selatan di sisi atas. in/out = garis antarubin.
export const gatesAt = b => ([0, 1, 4, 6, 8, 10].includes(b) ? { north: true, in: 6, out: 10, row: BH - 1 } : { north: false, in: 4, out: 10, row: 0 });

export const blockOf = i => Math.floor(i / BLOCK_SIZE);

// Denah lama (6 petak tetap per komplek) hanya dipakai untuk memindahkan simpanan lama.
export const OLD_SIZE = LAYOUT.length;
export const oldLotPrice = i => BLOCKS[Math.floor(i / OLD_SIZE)].lot * { 2: 1, 3: 2, 4: 4 }[LAYOUT[i % OLD_SIZE][2]];

// demand = seberapa dicari tiap jualan; crowd = pengali jumlah pengunjung.
export const WEATHER = {
  cerah:   { name: 'Cerah', icon: '☀️', crowd: 1, demand: {}, tip: 'Hari biasa.' },
  gerah:   { name: 'Gerah', icon: '🥵', crowd: 1, demand: { esteh: 3 }, tip: 'Minuman dingin diserbu.' },
  gerimis: { name: 'Gerimis', icon: '🌧️', crowd: 0.65, demand: { cilok: 3, nasgor: 2 }, tip: 'Sepi, yang hangat dicari.' },
  minggu:  { name: 'Malam Minggu', icon: '🎉', crowd: 1.6, demand: { komidi: 2, bianglala: 2, pancing: 2, mainan: 2 }, tip: 'Ramai keluarga!' },
};

export const HOUR_WEIGHT = [1, 1.6, 2, 1.7, 1.1, 0.6]; // jam 17..22
