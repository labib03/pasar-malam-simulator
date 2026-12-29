// Mini game di tengah malam pasar. Yang berhadiah muncul sebagai kejadian "tantangan"; yang punya `incident`
// menjadi pilihan "tangani sendiri" di kejadian masalah (incidents.js). Cara bermainnya di src/ui/games/.
import { CITIES } from './places.js';
import { isOpen } from './stalls.js';

// needs = jenis lapak yang harus sudah buka. perfect = syarat skor sempurna, ditampilkan sebelum bermain.
export const GAMES = {
  kaleng:    { name: 'Lempar Kaleng', how: 'Bidikan berayun sendiri. Ketuk untuk melempar bola. Kaleng tanpa tumpuan ikut roboh.', perfect: 'semua kaleng roboh dan masih sisa 1 bola' },
  gelang:    { name: 'Lempar Gelang', needs: 'gelang', how: 'Tarik ke belakang lalu lepas, seperti ketapel. Perhatikan angin. Botol jauh bernilai lebih besar, dan tiap botol hanya muat satu gelang.', perfect: 'ketiga botol terjauh terisi' },
  balon:     { name: 'Balon Panah', how: 'Ketuk titik tujuan panah. Panah butuh waktu terbang, jadi bidik di depan balon. Jangan kena balon hitam.', perfect: 'semua panah kena, tanpa balon hitam' },
  pancing:   { name: 'Pancing Ikan', needs: 'pancing', how: 'Tarik saat pelampung tenggelam penuh, bukan saat hanya bergoyang. Lalu tahan dan lepas untuk menjaga tegangan tali.', perfect: 'dapat ikan terbesar dan tali selalu di zona hijau' },
  martabak:  { name: 'Balik Martabak', needs: 'martabak', how: 'Tiga wajan matang dengan kecepatan berbeda. Angkat tiap martabak saat jarumnya di garis emas.', perfect: 'ketiganya keemasan' },
  sate:      { name: 'Kipas Sate', needs: 'sate', how: 'Tiap ketukan mengipas bara. Jaga panasnya di zona hijau yang bergeser pelan.', perfect: 'bara tidak pernah keluar zona' },
  gulali:    { name: 'Putar Gulali', needs: 'gulali', how: 'Putar jari melingkar dengan kecepatan stabil. Di keyboard, tekan panah atas, kanan, bawah, kiri bergantian.', perfect: 'kecepatan hampir selalu di zona hijau' },
  lonceng:   { name: 'Pukul Lonceng', how: 'Ketuk saat tenaga di puncak. Tiap pukulan, jarumnya makin cepat.', perfect: 'tiga pukulan tepat di puncak' },
  bianglala: { name: 'Rem Bianglala', needs: 'bianglala', how: 'Hentikan kabin emas tepat di pintu bawah. Roda masih meluncur setelah direm, jadi rem lebih awal.', perfect: 'ketiga kabin berhenti pas di pintu' },
  pesanan:   { name: 'Pesanan Beruntun', how: 'Hafalkan pesanan, lalu ketuk sesuai urutan. Boleh melihat ulang, tapi skornya tidak bisa sempurna.', perfect: 'semua pesanan benar tanpa melihat ulang' },
  gelas:     { name: 'Gelas Berputar', how: 'Ingat gelas yang menutupi bola, lalu ikuti pertukarannya.', perfect: 'semua ronde benar' },
  irama:     { name: 'Irama Pengamen', how: 'Dengarkan dan lihat polanya, lalu ulangi. Polanya makin panjang.', perfect: 'pola terpanjang tanpa salah' },
  kembalian: { name: 'Uang Kembalian', how: 'Hitung belanjaan pembeli, lalu susun kembaliannya.', perfect: 'semua pas dengan lembar paling sedikit' },
  anak:      { name: 'Cari Anak Hilang', incident: 'anak', own: 'Cari sendiri di keramaian', how: 'Cocokkan ciri dari orang tuanya. Kamu punya dua kesempatan menunjuk.', win: 'Juragan menemukan anak itu dan mengantarnya ke orang tuanya.' },
  copet:     { name: 'Kejar Copet', incident: 'copet', own: 'Cegat sendiri', how: 'Copet turun lewat lorong dan selalu berbelok di setiap jembatan. Tebak pintu keluarnya, dua kali berturut-turut.', win: 'Copet tercegat di pintu keluar, dompet kembali.' },
  kabel:     { name: 'Sambung Kabel', incident: 'listrik', own: 'Sambung kabel sendiri', how: 'Ketuk potongan kabel untuk memutarnya sampai listrik mengalir dari kiri ke lampu di kanan. Jumlah putaran terbatas.', win: 'Kabel tersambung, lampu menyala lagi.' },
  palsu:     { name: 'Periksa Uang Palsu', incident: 'palsu', own: 'Periksa sendiri', how: 'Dua lembar berbeda dari yang lain. Temukan keduanya; hanya boleh salah sekali.', win: 'Uang palsu ketahuan sebelum masuk laci.' },
  api:       { name: 'Padamkan Api', incident: 'kebakaran', own: 'Padamkan sendiri', how: 'Tahan dan sapukan semprotan ke api. Api merambat dan isi tabung terbatas, jadi dahulukan yang besar.', win: 'Api padam sebelum merembet.' },
};

export const PRIZE_GAMES = Object.keys(GAMES).filter(id => !GAMES[id].incident);

// Jadwal peluang ada di 5 dari 6 malam, jadi tantangan muncul rata-rata dua malam sekali.
export const CHALLENGE_ODDS = 0.6;

// Hadiah per nilai: keramaian selama sejam; koin hanya untuk skor sempurna.
export const PRIZES = [
  { slow: 1.05, name: 'Hadiah hiburan', text: 'Penonton terhibur: pengunjung +5% selama sejam.' },
  { slow: 1.1, name: 'Lumayan', text: 'Penonton bertepuk tangan: pengunjung +10% selama sejam.' },
  { slow: 1.2, name: 'Bagus!', text: 'Aksi juragan jadi buah bibir: pengunjung +20% selama sejam.' },
  { slow: 1.3, coins: 1, name: 'Sempurna!', text: 'Skor sempurna! Pengunjung +30% selama sejam dan 1 Koin Lentera.' },
];

// points 0..1; sempurna hanya kalau tepat 1.
export const gradeOf = points => (points >= 1 ? 3 : points >= 0.7 ? 2 : points >= 0.4 ? 1 : 0);

// Kesulitan 0..1, naik per kota.
export const gameLevel = s => s.city / (CITIES.length - 1);

export const gameOf = s => (!s.incident ? null : s.incident.type === 'tantangan' ? s.incident.game : Object.keys(GAMES).find(id => GAMES[id].incident === s.incident.type) ?? null);

export function pickGame(s, random) {
  const pool = PRIZE_GAMES.filter(id => id !== s.minigame.last && (!GAMES[id].needs || s.stalls.some(st => isOpen(st) && st.type === GAMES[id].needs)));
  return pool[Math.floor(random() * pool.length)];
}

const meet = (s, id) => { if (!s.minigame.kenal.includes(id)) s.minigame.kenal.push(id); };

// Latihan hanya sekali per permainan, tanpa hadiah.
export function practiceGame(s) {
  const id = gameOf(s);
  if (!id || s.minigame.kenal.includes(id)) return false;
  meet(s, id);
  return true;
}

// Dicatat saat mulai: memuat ulang halaman tidak memberi percobaan kedua.
export function startGame(s) {
  const id = gameOf(s);
  if (!id || s.incident.played) return false;
  s.incident.played = true;
  meet(s, id);
  return true;
}

export function loadMinigame(m) {
  return {
    last: PRIZE_GAMES.includes(m?.last) ? m.last : '',
    kenal: [...new Set(Array.isArray(m?.kenal) ? m.kenal : [])].filter(id => typeof id === 'string' && Object.hasOwn(GAMES, id)),
  };
}

// ---------- logika permainan yang tidak bergantung pada tampilan ----------

// Kaleng { row, col, up }: yang kehilangan salah satu dari dua tumpuannya ikut roboh.
export function topple(cans) {
  const stands = (row, col) => cans.some(c => c.up && c.row === row && c.col === col);
  for (const can of [...cans].sort((a, b) => a.row - b.row)) {
    if (can.up && can.row && !(stands(can.row - 1, can.col) && stands(can.row - 1, can.col + 1))) can.up = false;
  }
  return cans;
}

export const NOTES = [50000, 20000, 10000, 5000, 2000, 1000, 500];
export function fewestNotes(amount) {
  return NOTES.reduce((n, note) => { const take = Math.floor(amount / note); amount -= take * note; return n + take; }, 0);
}

// Lorong copet: rungs = lorong kiri tiap jembatan, dari atas ke bawah.
export const ladderExit = (rungs, lane) => rungs.reduce((at, left) => (left === at ? at + 1 : left + 1 === at ? at - 1 : at), lane);

// Kabel: arah 0 atas, 1 kanan, 2 bawah, 3 kiri. rot diputar searah jarum jam.
export const CABLE_COLS = 5, CABLE_ROWS = 4;
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const ends = tile => (tile.bend ? [tile.rot, (tile.rot + 1) % 4] : [tile.rot % 2, (tile.rot % 2) + 2]);

// Potongan yang dialiri listrik dari sisi kiri, dan apakah sampai ke lampu.
export function flow({ tiles, from, to }) {
  const lit = [];
  let col = 0, row = from, enter = 3;
  while (col >= 0 && col < CABLE_COLS && row >= 0 && row < CABLE_ROWS) {
    const at = row * CABLE_COLS + col, open = ends(tiles[at]);
    if (!open.includes(enter) || lit.includes(at)) return { lit, done: false };
    lit.push(at);
    const out = open.find(d => d !== enter);
    col += STEP[out][0];
    row += STEP[out][1];
    enter = (out + 2) % 4;
  }
  return { lit, done: col === CABLE_COLS && row === to };
}

export function makeCables(random, spare) {
  const pick = n => Math.floor(random() * n), from = pick(CABLE_ROWS), to = pick(CABLE_ROWS);
  // Jalur acak tanpa menyilang, dari kiri ke kanan.
  const walk = (col, row, seen) => {
    const at = row * CABLE_COLS + col, path = [...seen, at];
    if (col === CABLE_COLS - 1 && row === to) return path;
    for (const [dc, dr] of [...STEP].map(step => [random(), step]).sort((a, b) => a[0] - b[0]).map(x => x[1])) {
      const c = col + dc, r = row + dr;
      if (c < 0 || c >= CABLE_COLS || r < 0 || r >= CABLE_ROWS || path.includes(r * CABLE_COLS + c)) continue;
      const found = walk(c, r, path);
      if (found) return found;
    }
    return null;
  };
  const path = walk(0, from, []);
  const dir = (a, b) => STEP.findIndex(([c, r]) => a + c + r * CABLE_COLS === b);
  const tiles = Array.from({ length: CABLE_COLS * CABLE_ROWS }, () => ({ bend: random() < 0.6, rot: pick(4) }));
  let turns = 0;
  path.forEach((at, n) => {
    const a = n ? (dir(path[n - 1], at) + 2) % 4 : 3, b = n < path.length - 1 ? dir(at, path[n + 1]) : 1;
    const bend = (a + 2) % 4 !== b, goal = bend ? ((a + 1) % 4 === b ? a : b) : a % 2, need = 1 + pick(bend ? 3 : 1);
    tiles[at] = { bend, rot: (goal - need + 4) % 4 };
    turns += need;
  });
  return { tiles, from, to, turns: turns + spare };
}
