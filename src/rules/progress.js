// Level pemain 1–100, pangkat, EXP, Malam Ujian, target harian, pencapaian, dan dekorasi.
import { landmarkBonus } from './landmarks.js';
import { GOODS, OPEN, isRide } from './constants.js';
import { pay } from './economy.js';
import { need } from './events.js';
import { marketPerk } from './perks.js';
import { isStall, variety } from './stalls.js';

// ---------- level dan pangkat ----------
export const RANKS = ['Pedagang Kaki Lima', 'Juragan Lapak', 'Juragan Gang', 'Juragan Pasar', 'Saudagar', 'Saudagar Besar', 'Tuan Lentera', 'Maestro Malam', 'Legenda Pasar', 'Raja Lentera'];

export const RANK_PERKS = ['Ramalan pembeli dan saran', 'Target harian', 'Ulasan pembeli dan Ikon Dunia', 'Level karyawan dan Bursa Pasar', 'Pembeli VIP', 'Dekorasi pasar', 'Pencapaian langka', 'Pengunjung +3%, bahan -3%', 'Pengunjung +6%, bahan -6%', 'Pengunjung +9%, bahan -9%'];

// EXP kumulatif di level 0, 10, 20, ... 100. Disetel untuk sekitar 6 jam (level 10) sampai 500 jam (level 100).
const DECADE = [0, 5000, 24000, 90000, 240000, 555000, 1050000, 1800000, 2800000, 4100000, 5700000];

export function xpFor(level) {
  if (level <= 1) return 0;
  const d = Math.floor(level / 10), r = (level % 10) / 10;
  return Math.round(DECADE[d] + ((DECADE[d + 1] ?? DECADE[d]) - DECADE[d]) * r ** 1.5);
}

export function levelOf(s) {
  let level = 1;
  while (level < s.rank * 10 && s.xp >= xpFor(level + 1)) level++;
  return level;
}

export const atCap = s => s.rank < 10 && levelOf(s) >= s.rank * 10;

// EXP berhenti di batas pangkat. Tiap level kelipatan 5 memberi koin.
export function gainXp(s, amount) {
  const before = levelOf(s);
  s.xp = Math.min(xpFor(s.rank * 10), s.xp + Math.max(0, Math.round(amount)));
  const after = levelOf(s);
  s.coins += 10 * (Math.floor(after / 5) - Math.floor(before / 5));
  return after - before;
}

export const rankBonus = s => 0.03 * Math.max(0, s.rank - 7);

// ---------- EXP dari kinerja semalam ----------
const unhappy = n => (n.visitors ? (n.soldOut + n.pricey + n.queued) / n.visitors : 0);

export function nightXp(s, night, away = false) {
  if (!night.visitors) return 0;
  const byType = {};
  Object.entries(night.stalls).forEach(([plot, row]) => {
    const t = (byType[row.type] ??= { sold: 0, level: 1, vip: 0 });
    t.sold += row.sold;
    t.vip += row.vip ?? 0;
    t.level = Math.max(t.level, s.stalls[plot]?.level ?? 1);
  });
  // Di atas 40 porsi per jenis, EXP tinggal seperempat: ragam lebih berharga daripada lapak yang itu-itu saja.
  const sales = Object.values(byType).reduce((sum, t) => sum + (Math.min(t.sold, 40) + Math.max(0, t.sold - 40) * 0.25) * (1 + 0.1 * (t.level - 1)) + t.vip * 4, 0);
  const happy = Math.min(1.5, Math.max(0.6, 1.5 - Math.max(0, unhappy(night) - 0.05) * 5 / 3));
  const condition = 0.7 + 0.3 * (s.bersih + s.warga) / 200 + 0.08 * (s.rep - 1);
  return Math.round(sales * happy * condition * (1 + 0.03 * variety(s)) * (1 + marketPerk(s, 'exp')) * (away ? 0.2 : 1));
}

// ---------- Malam Ujian (indeks = pangkat sekarang) ----------
export const EXAM_FEE = [0, 20000, 60000, 200000, 600000, 1500000, 4000000, 10000000, 25000000, 60000000];

const sold = (n, min) => need(`Layani ${min} pembeli`, (n?.sold ?? 0) >= min);
const calm = (n, share) => need(`Yang kecewa paling banyak ${share * 100}%`, !!n?.visitors && unhappy(n) <= share);
const revenue = (n, min) => need(`Omzet Rp${min.toLocaleString('id-ID')}`, (n?.revenue ?? 0) >= min);
const blocks = (s, count) => need(`Punya ${count} blok lahan`, s.blocks.filter(Boolean).length >= count);
const rides = s => s.stalls.filter(st => st && !st.work && isRide(st.type)).length;
const foods = n => new Set(Object.values(n?.stalls ?? {}).filter(r => GOODS[r.type].food && r.sold && !r.soldOut).map(r => r.type)).size;

// gate = syarat saat mendaftar, goals = target yang dicapai dalam satu malam.
export const EXAMS = [
  null,
  { gate: () => [], goals: (s, n) => [sold(n, 40), need('Paling banyak 5 pembeli kecewa', !!n?.visitors && n.soldOut + n.pricey + n.queued <= 5)] },
  { gate: s => [need('Reputasi 4 bintang', s.rep >= 4), blocks(s, 2)], goals: (s, n) => [revenue(n, 400000), need('Kebersihan pasar 70+', s.bersih >= 70)] },
  { gate: s => [need('Pernah memenangkan satu acara pasar', s.eventsWon > 0)], goals: (s, n) => [sold(n, 80), calm(n, 0.15)] },
  { gate: s => [blocks(s, 3)], goals: (s, n) => [need('4 jenis jajanan laku tanpa kehabisan', foods(n) >= 4), sold(n, 100)] },
  { gate: s => [need('Sudah di kota kedua', s.city >= 1), need('Punya 3 wahana', rides(s) >= 3)], goals: (s, n) => [need('Laba kotor Rp1.000.000', (n?.revenue ?? 0) - (n?.cost ?? 0) >= 1000000), calm(n, 0.1)] },
  { gate: s => [need('Pernah memenangkan 5 acara pasar', s.eventsWon >= 5)], goals: (s, n) => [sold(n, 250), calm(n, 0.05)] },
  { gate: s => [need('Sudah di kota keempat', s.city >= 3), need('Reputasi 5 bintang', s.rep >= 5)], goals: (s, n) => [revenue(n, 10000000), calm(n, 0.08)] },
  { gate: s => [need('Sudah di kota kelima', s.city >= 4)], goals: (s, n) => [sold(n, 600), need('Kebersihan dan warga 80+', s.bersih >= 80 && s.warga >= 80)] },
  { gate: s => [need('Di kota terakhir', s.city >= 6), need('Reputasi 5 bintang', s.rep >= 5), need('20 pencapaian', s.awards.length >= 20)], goals: (s, n) => [revenue(n, 60000000), calm(n, 0.03)] },
];

export function examBlock(s) {
  if (s.rank >= 10) return 'Pangkat tertinggi';
  if (s.exam) return 'Sudah terdaftar untuk malam ini';
  if (levelOf(s) < s.rank * 10) return `Capai level ${s.rank * 10} dulu`;
  if (s.day < s.examAfter) return `Coba lagi mulai hari ke-${s.examAfter}`;
  if (s.time >= OPEN || s.libur) return 'Daftar sebelum pasar dibuka (17.00)';
  return EXAMS[s.rank].gate(s).every(x => x.ok) ? '' : 'Syarat pendaftaran belum lengkap';
}

export function takeExam(s) {
  if (examBlock(s) || !pay(s, EXAM_FEE[s.rank], 'bills')) return false;
  s.exam = true;
  return true;
}

export function gradeExam(s, night) {
  if (!s.exam) return null;
  s.exam = false;
  const passed = EXAMS[s.rank].goals(s, night).every(x => x.ok);
  if (!passed) {
    s.examAfter = s.day + 3;
    return { passed, rank: s.rank };
  }
  s.rank++;
  s.coins += 20 * s.rank;
  return { passed, rank: s.rank };
}

// ---------- target harian (pangkat 2) ----------
export function dailyTarget(s) {
  if (s.rank < 2) return null;
  const last = s.last ?? { sold: 20, revenue: 100000 };
  const kind = s.day % 4;
  const reward = { money: Math.max(10000, Math.round(last.revenue * 0.08 / 1000) * 1000), xp: 40 + levelOf(s) * 8 };
  const soldGoal = Math.max(20, Math.round(last.sold * 1.05));
  const revenueGoal = Math.max(100000, Math.round(last.revenue * 1.05 / 1000) * 1000);
  const goals = [
    { text: `Layani ${soldGoal} pembeli`, done: n => n.sold >= soldGoal },
    { text: `Omzet Rp${revenueGoal.toLocaleString('id-ID')}`, done: n => n.revenue >= revenueGoal },
    { text: 'Tidak ada yang pergi karena stok habis', done: n => n.visitors > 0 && !n.soldOut },
    { text: 'Tutup dengan kebersihan 80+', done: () => s.bersih >= 80 },
  ];
  return { ...goals[kind], reward };
}

export function settleTarget(s, night) {
  const target = dailyTarget(s);
  if (!target || !night.visitors || !target.done(night)) return null;
  s.money += target.reward.money;
  s.today.other += target.reward.money;
  gainXp(s, target.reward.xp);
  s.targets++;
  const coins = s.targets % 5 ? 0 : 15; // bonus mingguan
  s.coins += coins;
  return { text: target.text, ...target.reward, coins };
}

// ---------- pencapaian ----------
const nights = (s, key) => s.history.reduce((max, h) => Math.max(max, h[key]), 0);
const level = (s, min) => s.stalls.filter(st => st && st.level >= min).length;
const award = (id, name, coins, done, rank = 1) => ({ id, name, coins, done, rank });

export const AWARDS = [
  award('lapak3', 'Tiga lapak berjejer', 5, s => s.stalls.filter(isStall).length >= 3),
  award('lapak8', 'Delapan lapak', 15, s => s.stalls.filter(isStall).length >= 8),
  award('lapak20', 'Pasar penuh', 40, s => s.stalls.filter(isStall).length >= 20),
  award('jenis6', 'Enam rasa', 15, s => variety(s) >= 6),
  award('jenis12', 'Dua belas rasa', 40, s => variety(s) >= 12),
  award('sold50', 'Malam 50 pembeli', 10, s => nights(s, 'sold') >= 50),
  award('sold200', 'Malam 200 pembeli', 25, s => nights(s, 'sold') >= 200),
  award('sold1000', 'Malam 1.000 pembeli', 80, s => nights(s, 'sold') >= 1000, 7),
  award('omzet1', 'Omzet sejuta semalam', 15, s => nights(s, 'revenue') >= 1e6),
  award('omzet10', 'Omzet sepuluh juta', 40, s => nights(s, 'revenue') >= 1e7),
  award('omzet100', 'Omzet seratus juta', 100, s => nights(s, 'revenue') >= 1e8, 7),
  award('blok2', 'Meluas', 10, s => s.blocks.filter(Boolean).length >= 2),
  award('blok4', 'Empat blok', 20, s => s.blocks.filter(Boolean).length >= 4),
  award('blok8', 'Delapan blok', 40, s => s.blocks.filter(Boolean).length >= 8),
  award('lv5', 'Bangunan pertama Lv5', 20, s => level(s, 5) >= 1),
  award('lv10', 'Bangunan pertama Lv10', 60, s => level(s, 10) >= 1),
  award('lv10x8', 'Delapan bangunan Lv10', 150, s => level(s, 10) >= 8, 7),
  award('wahana', 'Wahana pertama', 15, s => rides(s) >= 1),
  award('wahana4', 'Taman hiburan', 40, s => rides(s) >= 4),
  award('rep5', 'Lima bintang', 20, s => s.rep >= 5),
  award('warga90', 'Kesayangan warga', 20, s => s.warga >= 90),
  award('acara1', 'Juara acara', 10, s => s.eventsWon >= 1),
  award('acara10', 'Langganan juara', 50, s => s.eventsWon >= 10),
  award('kota2', 'Merantau', 30, s => s.city >= 1),
  award('kota4', 'Menyeberang negeri', 60, s => s.city >= 3),
  award('kota7', 'Ujung perjalanan', 150, s => s.city >= 6, 7),
  award('hari30', 'Sebulan berdagang', 10, s => s.day >= 30),
  award('hari365', 'Setahun berdagang', 60, s => s.day >= 365),
  award('target20', '20 target harian', 25, s => s.targets >= 20),
  award('dekor4', 'Pasar berhias', 20, s => s.decor.length >= 4, 6),
];

export function claimAwards(s) {
  const got = AWARDS.filter(a => !s.awards.includes(a.id) && s.rank >= a.rank && a.done(s));
  got.forEach(a => {
    s.awards.push(a.id);
    s.coins += a.coins;
    gainXp(s, a.coins * 20);
  });
  return got;
}

// ---------- dekorasi (pangkat 6) ----------
export const DECORATIONS = [
  { id: 'umbul', name: 'Umbul-umbul', frame: 'umbul', price: 500000, crowd: 0.02 },
  { id: 'bambu', name: 'Rumpun bambu', frame: 'bambu', price: 800000, crowd: 0.02 },
  { id: 'bangku', name: 'Bangku taman', frame: 'bangku', price: 1000000, crowd: 0.02 },
  { id: 'bunga', name: 'Taman bunga', frame: 'flower', price: 1500000, crowd: 0.03 },
  { id: 'lampion', name: 'Lampion emas', frame: 'lantern1', coins: 80, crowd: 0.04 },
  { id: 'menara', name: 'Menara lentera', frame: 'menara', coins: 250, crowd: 0.08 },
  { id: 'perahu', name: 'Perahu lampion', frame: 'boat', gift: true, crowd: 0 }, // hadiah Pesta Laut
];

export const decorBonus = s => landmarkBonus(s) + DECORATIONS.reduce((sum, d) => sum + (s.decor.includes(d.id) ? d.crowd : 0), 0);

export function buyDecor(s, id) {
  const d = DECORATIONS.find(d => d.id === id);
  if (!d || d.gift || s.rank < 6 || s.decor.includes(id)) return false;
  if (d.coins) {
    if (s.coins < d.coins) return false;
    s.coins -= d.coins;
  } else if (!pay(s, d.price)) return false;
  s.decor.push(id);
  return true;
}

// ---------- ulasan pembeli (pangkat 3) ----------
export function reviews(s, night) {
  if (s.rank < 3 || !night.visitors) return [];
  const out = [], rows = Object.values(night.stalls);
  const top = [...rows].sort((a, b) => b.sold - a.sold)[0];
  const empty = rows.find(r => r.soldOut), slow = rows.find(r => r.queued), dear = rows.find(r => r.pricey);
  if (top?.sold) out.push([5, `${GOODS[top.type].name}-nya juara, besok ke sini lagi!`]);
  if (empty) out.push([2, `Sudah antre, ${GOODS[empty.type].name} malah habis.`]);
  if (slow) out.push([2, `Antrean ${GOODS[slow.type].name} panjang sekali.`]);
  if (dear) out.push([3, `${GOODS[dear.type].name} enak, tapi mahal.`]);
  if (s.bersih < 60) out.push([2, 'Sampahnya berserakan.']);
  else if (s.bersih >= 90) out.push([5, 'Pasarnya bersih, anak-anak betah.']);
  if (out.length < 2) out.push([4, 'Suasananya hangat, lampunya cantik.']);
  return out.slice(0, 3).map(([stars, text]) => ({ stars, text }));
}

// ---------- level karyawan (pangkat 4) ----------
export function trainStaff(s) {
  if (s.rank < 4) return [];
  return s.staff.filter(p => p.plot !== null && p.skill < 5).filter(p => {
    p.xp = (p.xp ?? 0) + 1;
    if (p.xp < 8 * p.skill) return false;
    p.xp = 0;
    p.skill++;
    return true;
  }).map(p => p.name);
}
