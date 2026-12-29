// Penutupan malam, laporan, dan saran.
import { cityOf } from './places.js';
import { PARKIR, WARGA, overload, permitDays, powerCap, powerUse, restEase, wargaChange } from './conditions.js';
import { CLOSE, FACILITY_MIN_STALLS, GOODS, HISTORY_DAYS, ITEMS, MORNING, clamp, isRide } from './constants.js';
import { marketPerk, perk } from './perks.js';
import { addReviews, judgePost, judgePromises } from './ponsel.js';
import { claimAwards, gainXp, gradeExam, nightXp, settleTarget, trainStaff } from './progress.js';
import { INCOME_SHARE, bills, branchCap, clockOf, deliver, incomeOf, marketPrice, pay, policyCost } from './economy.js';
import { EVENT_REWARD, eventOn, ready } from './events.js';
import { INCIDENTS, resolve } from './incidents.js';
import { grade } from './legacy.js';
import { claim } from './missions.js';
import { TIRED, careFactor, skillAt } from './staff.js';
import { parkingExtra } from './parking.js';
import { drinkRelief, drinkShare } from './officers.js';
import { tickScenario } from './scenario.js';
import { dividends } from './stocks.js';
import { TASTES, tasteOf } from './market-events.js';
import { settleOrder } from './pesanan.js';
import { RENT_SHARE, ageLeases, collectRent } from './tenants.js';
import { advanceWork, count, fairPrice, has, isStall, stallCount } from './stalls.js';

// Dipanggil sekali saat tutup: memperbarui kondisi dan mengembalikan peristiwa malam itu.
export function settle(s, night, random, away = false) {
  const notes = [], scale = s.city + 1;
  let fine = 0, rep = 0, other = 0;
  const posko = has(s, 'posko'), open = !s.libur && night.visitors > 0;
  const selling = s.stalls.filter(isStall);

  // Keracunan dan kecelakaan hanya terjadi kalau perawatan diabaikan.
  const dirty = open && selling.find(st => GOODS[st.type].food && st.kondisi < 20);
  if (dirty) {
    fine += (posko ? 25000 : 60000) * scale;
    rep -= posko ? 0.5 : 1;
    s.warga -= 8;
    notes.push(`Pembeli sakit perut setelah jajan di lapak ${GOODS[dirty.type].name}. Bersihkan lapak sebelum terlalu kotor.`);
  }
  if (open) selling.filter(st => isRide(st.type) && st.kondisi > 0).forEach(st => {
    st.kondisi = clamp(st.kondisi - (s.weather === 'gerimis' ? 14 : 9) * careFactor(skillAt(s, s.stalls.indexOf(st), 'teliti')) * (1 - perk(st, 'awet')));
    if (st.kondisi >= 40 || random() >= (40 - st.kondisi) / 40) return;
    st.kondisi = 0;
    fine += (posko ? 75000 : 200000) * scale;
    rep -= posko ? 1 : 1.5;
    s.warga -= 15;
    notes.push(`${GOODS[st.type].name} rusak saat beroperasi dan disegel. Servis wahana sebelum kelaikannya di bawah 40.`);
  });
  // Lapak dibersihkan seadanya tiap malam.
  s.stalls.forEach(st => {
    if (st && GOODS[st.type].food) st.kondisi = clamp(st.kondisi + 8 + (s.policy.latih ? 10 : 0) + (has(s, 'wastafel') ? 6 : 0) + (s.libur ? 30 : 0));
  });

  if (open && s.parking) other += Math.round(night.visitors * 0.4) * PARKIR[s.tarif];
  if (open && has(s, 'banksampah')) other += night.sold * 150 * count(s, 'banksampah');
  if (open) other += Math.min(marketPerk(s, 'untung') + incomeOf(s, night.visitors) + parkingExtra(s, night.visitors), Math.round(Math.max(0, night.revenue - night.cost) * INCOME_SHARE));
  if (open) {
    const rent = collectRent(s, night.visitors, random);
    const got = Math.min(rent.total, Math.round(Math.max(0, night.revenue - night.cost) * RENT_SHARE));
    other += got;
    if (got) notes.push(`Sewa kios masuk Rp${got.toLocaleString('id-ID')}${got < rent.total ? ' (dibatasi 40% laba lapak)' : ''}.`);
    if (rent.late.length) notes.push(`${rent.late.join(', ')} belum bisa bayar sewa malam ini.`);
    notes.push(...ageLeases(s, away));
  }
  const dividend = dividends(s);
  if (dividend) {
    other += dividend;
    notes.push(`Dividen saham masuk Rp${dividend.toLocaleString('id-ID')}.`);
  }
  const cleanedBy = marketPerk(s, 'sampah') + 20 + 45 * count(s, 'sampah') + 35 * count(s, 'banksampah') + (s.libur ? 30 : 0) + (s.warga >= WARGA.bersih ? 15 : 0);
  s.bersih = clamp(s.bersih + cleanedBy);

  s.warga = clamp(s.warga + wargaChange(s, open, night.visitors).total);

  s.lelah = clamp(s.libur ? s.lelah - 60 : open ? s.lelah + (s.policy.shift ? 3 : 10) * restEase(s) * (1 - drinkShare(s)) * (cityOf(s).lelah ?? 1) : s.lelah - 20);
  // Yang sudah terlalu lelah beristirahat sendiri (tanpa bonus) sampai pulih; pemain tidak perlu mengurusnya.
  const tired = [];
  s.staff.forEach(p => {
    const before = p.stamina;
    p.stamina = clamp(before + (s.libur ? 60 : p.plot === null || before < TIRED ? 40 : !open ? 20 : (s.policy.shift ? -5 : -12) * restEase(s) * (cityOf(s).lelah ?? 1) * (1 - (p.plot === null ? 0 : drinkRelief(s, p.plot)))));
    if (before >= TIRED && p.stamina < TIRED) tired.push(p.name);
  });
  if (tired.length) notes.push(`${tired.slice(0, 3).join(', ')}${tired.length > 3 ? ` dan ${tired.length - 3} lainnya` : ''} kelelahan dan akan memulihkan diri dulu.`);
  if (night.sesak) notes.push(`${night.sesak} pembeli terjebak di blok yang sesak. Sebar lapak laris ke blok lain atau pakai lorong searah.`);
  return { notes, fine, rep, other };
}

export const TALLY = ['visitors', 'sold', 'revenue', 'soldOut', 'pricey', 'browsing', 'queued', 'cost', 'waited', 'vip'];

export const tally = () => Object.fromEntries(TALLY.map(k => [k, 0]));

// plan = jadwal kejadian, seen = yang sudah muncul, log = hasilnya, hot = lapak yang sedang diliput,
// acara = penonton Lapangan Acara yang mampir (pecahan, dicicil tiap kunjungan),
// lure = sampai menit ke berapa seorang tamu menarik pembeli, guests = tamu istimewa yang sudah datang.
export const emptyNight = () => ({ ...tally(), sesak: 0, acara: 0, forecast: 0, hours: [0, 0, 0, 0, 0, 0], stalls: {},
  plan: [], seen: [], log: [], hot: -1, lure: 0, guests: [] });

// Kabar dari mulut ke mulut: -1..1, separuh sisa kemarin dan separuh dari malam ini.
export function nextBuzz(buzz, night) {
  const unhappy = night.visitors ? (night.soldOut + night.pricey + night.queued) / night.visitors : null;
  const tonight = unhappy === null ? 0 : Math.min(1, Math.max(-1, (0.225 - unhappy) / 0.125));
  return Math.round((buzz + tonight) * 50) / 100;
}

export const recordOf = (nights, { sold, revenue } = { sold: 0, revenue: 0 }) => ({
  sold: Math.max(sold, ...nights.map(d => d.sold)), revenue: Math.max(revenue, ...nights.map(d => d.revenue)),
});

export const emptyDay = money => ({ start: money, supplies: 0, invest: 0, refund: 0, bills: 0, loan: 0, other: 0, sahamBeli: 0, sahamJual: 0 });

// Saran dari angka malam itu, yang paling banyak merugikan disebut duluan.
export function advice(report) {
  const tips = [];
  const rows = report.rows ?? [];
  [...rows].filter(r => r.soldOut).sort((a, b) => b.soldOut - a.soldOut).forEach(r => {
    const item = ITEMS[GOODS[r.type].item];
    tips.push({ lost: r.soldOut, text: `${GOODS[r.type].name}: ${r.soldOut} pembeli kecewa karena ${item.name} habis. Siapkan minimal ${r.visitors} untuk besok.` });
  });
  rows.filter(r => r.queued).forEach(r => tips.push({
    lost: r.queued, text: `${GOODS[r.type].name}: ${r.queued} pergi karena antre terlalu lama. Tingkatkan lapak, tugaskan karyawan Cekatan, atau tambah lapak serupa.`,
  }));
  rows.filter(r => r.pricey && r.price > r.fair).forEach(r => tips.push({
    lost: r.pricey, text: `${GOODS[r.type].name}: ${r.pricey} batal karena harga Rp${r.price.toLocaleString('id-ID')} di atas wajar Rp${r.fair.toLocaleString('id-ID')}.`,
  }));
  tips.sort((a, b) => b.lost - a.lost);
  const looked = rows.reduce((sum, r) => sum + (r.browsing ?? 0), 0);
  if (looked >= 5 && looked >= report.visitors * 0.2) tips.push({ lost: 0, text: `${looked} pembeli cuma lihat-lihat. Turunkan harga sedikit (lihat tab Saran di Kelola), atau tingkatkan lapak supaya harga wajarnya naik.` });
  const spoiledValue = (report.spoiled ?? []).reduce((sum, x) => sum + x.value, 0);
  if (spoiledValue) tips.push({ lost: 0, text: `Bahan basi senilai Rp${spoiledValue.toLocaleString('id-ID')}. Beli bahan segar secukupnya, atau bangun Gudang Es.` });
  (report.log ?? []).forEach(text => tips.push({ lost: 0, text }));
  (report.notes ?? []).forEach(text => tips.push({ lost: 0, text }));
  (report.warnings ?? []).forEach(text => tips.push({ lost: 0, text }));
  if (report.agenda && !report.agenda.won) tips.push({ lost: 0, text: `${report.agenda.name}: persiapan belum lengkap, bonus terlewat.` });
  if (!report.visitors) tips.push({ lost: 0, text: 'Tidak ada pengunjung. Pastikan ada lapak sebelum jam 17.00.' });
  else if (!tips.length) tips.push({ lost: 0, text: 'Tidak ada yang kecewa. Saatnya menambah atau meningkatkan lapak.' });
  if (report.buzz > 0) tips.push({ text: 'Pengunjung pulang puas: kabarnya menyebar, besok lebih ramai.' });
  if (report.buzz < 0) tips.push({ text: 'Banyak yang kecewa: kabarnya menyebar, besok lebih sepi.' });
  return tips.map(t => t.text);
}

// Peringatan dini untuk besok, supaya hukuman tidak datang tiba-tiba.
export function warnings(s) {
  const out = [];
  if (permitDays(s) <= 2) out.push(permitDays(s) <= 0 ? 'Izin keramaian sudah habis. Urus di panel Kelola sebelum Satpol PP datang.' : `Izin keramaian tinggal ${permitDays(s)} malam.`);
  const handled = new Set(s.stalls.map(st => st?.job?.plot));
  s.stalls.forEach((st, plot) => {
    if (!st || st.work) return;
    if (isRide(st.type) && st.kondisi < 50 && !handled.has(plot)) out.push(`${GOODS[st.type].name}: kelaikan ${Math.round(st.kondisi)}. Servis dulu.`);
    if (GOODS[st.type].food && st.kondisi < 65 && !handled.has(plot)) // jauh di atas batas keracunan (20)
      out.push(`${GOODS[st.type].name}: lapak kotor (${Math.round(st.kondisi)}). Bersihkan.`);
  });
  if (s.bersih < 50) out.push('Sampah menumpuk. Tambah Pos Kebersihan atau Bank Sampah.');
  if (s.warga < 45) out.push('Warga mulai keberatan. Bangun Taman Peredam atau Balai Warga, naikkan Genset ke Lv2, atau ikut Kas RT.');
  if (s.lelah > 60) out.push('Penjual kelelahan, layanan melambat. Liburkan semalam atau pakai shift bergilir.');
  if (overload(s)) out.push(`Listrik kelebihan beban (${powerUse(s)}/${powerCap(s)}). Bangun Genset atau beli blok.`);
  return [...new Set(out)];
}

export function closeNight(s, random, events, away = false) {
  const night = s.night, before = s.rep;
  if (night.visitors) {
    const unhappy = (night.soldOut + night.pricey + night.queued) / night.visitors;
    s.rep = Math.min(5, Math.max(1, s.rep + (unhappy <= 0.1 ? 0.5 : unhappy >= 0.35 ? -0.5 : 0)));
  }
  const order = settleOrder(s, night, away);
  const spoiled = [];
  Object.entries(ITEMS).forEach(([k, item]) => {
    const lost = Math.floor(s.stock[k] * Math.min(1, (item.spoil ?? 0) * (cityOf(s).spoil ?? 1)) * (has(s, 'pendingin') ? 0.5 : 1) * Math.max(0, 1 - marketPerk(s, 'basi')));
    s.stock[k] -= lost;
    if (lost) spoiled.push({ item: k, qty: lost, value: lost * marketPrice(k, s.day) });
  });
  const story = tickScenario(s, night);
  if (s.incident) resolve(s, INCIDENTS[s.incident.type].options(s).find(o => o.last).id);
  s.buzz = nextBuzz(s.buzz, night);
  const promised = judgePromises(s, night, away);
  const posted = judgePost(s, night, away);
  const noCleaner = night.visitors > 20 && stallCount(s) >= FACILITY_MIN_STALLS && !has(s, 'sampah');
  if (noCleaner || s.bersih < 35) s.rep = Math.max(1, s.rep - 0.5);
  const event = eventOn(s.day);
  let agenda = null;
  if (event) {
    const won = ready(s, event) && night.visitors > 0;
    if (won) {
      const reward = EVENT_REWARD * (s.city + 1);
      s.money += reward;
      s.rep = Math.min(5, s.rep + 0.5);
      s.eventsWon++;
      s.coins += 5;
      agenda = { name: event.name, won, reward };
    } else agenda = { name: event.name, won, reward: 0 };
  }
  if (agenda) agenda.tamu = Math.floor(night.acara);
  const { notes, fine, rep, other } = settle(s, night, random, away);
  if (story) notes.push(story);
  if (order) notes.push(order);
  if (posted?.gagal) notes.push('Lapak yang kamu unggah kewalahan: warganet kecewa. Siapkan stok dan layanan lebih.');
  if (posted?.mahal) notes.push('Warganet mengeluhkan harga lapak yang kamu unggah.');
  if (promised) notes.push(promised > 0 ? 'Janjimu di ulasan ditepati: kabar baik menyebar.' : 'Janjimu di ulasan belum ditepati: pembeli kecewa.');
  const taste = night.visitors ? tasteOf(s.day) : null;
  if (taste) {
    const name = id => TASTES.find(t => t.id === id).name;
    notes.push(`Selera malam ini ternyata ${name(taste.hot)}: laris. Yang lesu: ${name(taste.cold)}.`);
  }
  s.rep = Math.min(5, Math.max(1, s.rep + rep));
  s.money += other;
  s.today.other += other;
  let ending = null;
  if (s.festival) {
    if (night.visitors) ending = s.ending = grade(s, night);
    s.festival = false;
  }
  const done = claim(s, night);
  // EXP, ujian pangkat, target harian, ulasan, dan latihan karyawan.
  const xp = nightXp(s, night, away) + (done ? 200 : 0) + (agenda?.won ? 300 : 0);
  const levels = gainXp(s, xp);
  const exam = away ? null : gradeExam(s, night); // ujian menunggu pemain hadir
  const target = settleTarget(s, night);
  const opinions = addReviews(s, night);
  const trained = night.visitors ? trainStaff(s) : [];
  if (trained.length) notes.push(`${trained.join(', ')} naik tingkat keahlian.`);
  // Sewa dan gaji; kekurangannya jadi utang koperasi.
  const due = (s.libur ? bills(s, night.stalls) - policyCost(s) : bills(s, night.stalls) + policyCost(s, night.revenue) - policyCost(s)) + fine, paid = Math.min(s.money, due);
  pay(s, paid, 'bills');
  s.debt += Math.round((due - paid) * 1.1);
  // Cicilan otomatis 10% dari omzet.
  const installment = Math.min(s.money, s.debt, Math.round(night.revenue * 0.1));
  if (installment) { pay(s, installment, 'bills'); s.debt -= installment; }
  // Kehabisan modal total: warga patungan kalau hubungannya baik.
  if (s.money < 20000 && s.warga >= 50 && s.stalls.some(isStall) && s.stalls.every(st => !isStall(st) || !s.stock[GOODS[st.type].item])) {
    s.money += 50000;
    s.today.other += 50000;
    notes.push('Modalmu habis. Warga patungan Rp50.000 supaya lapak tetap jalan.');
  }
  // Cabang ikut batas pemasukan non-lapak (dihitung sendiri): berjualan di kota ini tetap inti.
  const owed = s.branches.reduce((sum, b) => sum + b.income, 0);
  const branches = Math.min(owed, branchCap(night.revenue, night.cost));
  if (branches < owed) notes.push(`Setoran cabang dibatasi 25% laba lapak: Rp${branches.toLocaleString('id-ID')}.`);
  s.money += branches;
  s.profits = [...s.profits, night.revenue - night.cost + other - due].slice(-7);
  // Baris per lapak dilengkapi harga saat tutup supaya saran bisa menyebut angkanya.
  const byType = {};
  Object.entries(night.stalls).forEach(([plot, row]) => {
    const total = (byType[row.type] ??= { type: row.type, count: 0, price: 0, fair: 0, ...tally() });
    total.count++;
    TALLY.forEach(k => { total[k] += row[k]; });
    const st = s.stalls[plot]?.type === row.type ? s.stalls[plot] : null;
    // Harga yang paling jauh di atas wajar dipakai untuk saran.
    if (st && (!total.fair || st.price / fairPrice(st) > total.price / total.fair)) Object.assign(total, { price: st.price, fair: fairPrice(st) });
  });
  const rows = Object.values(byType).sort((a, b) => b.revenue - a.revenue);
  const { start, supplies, invest, refund, bills: spent, loan, other: extra, sahamBeli, sahamJual } = s.today;
  const report = {
    kind: 'close', day: s.day, ...night, rows, spoiled, mission: done, last: s.last,
    rep: s.rep, repChange: s.rep - before, buzz: s.buzz,
    ending, agenda, xp, levels, exam, target, reviews: opinions, debt: s.debt, notes, libur: s.libur, warnings: warnings(s),
    kondisi: { bersih: Math.round(s.bersih), warga: Math.round(s.warga), lelah: Math.round(s.lelah), izin: permitDays(s) - 1 },
    money: { start, end: s.money, supplies, invest, refund, bills: spent, loan, branches, other: extra, sahamBeli, sahamJual,
      rewards: s.money - start - night.revenue + supplies + invest + spent - refund - loan - branches - extra + sahamBeli - sahamJual },
  };
  report.tips = advice(report);
  report.awards = claimAwards(s).map(a => a.name);
  events.push(report);
  // Malam terbaik disimpan terpisah: riwayat hanya beberapa malam, pencapaian memakai rekor sepanjang permainan.
  s.rekor = recordOf([night], s.rekor);
  // Catatan penjualan harian, dipakai halaman Riwayat.
  s.history = [...s.history, {
    day: s.day, city: s.city, visitors: night.visitors, sold: night.sold, revenue: night.revenue, cost: night.cost,
    spent: report.money.supplies + report.money.invest + report.money.bills, soldOut: night.soldOut, pricey: night.pricey,
    queued: night.queued, rep: s.rep, money: s.money,
    browsing: night.browsing, spoiled, tips: report.tips,
    items: Object.fromEntries(rows.map(r => [r.type, { sold: r.sold, revenue: r.revenue, soldOut: r.soldOut, pricey: r.pricey, queued: r.queued }])),
  }].slice(-HISTORY_DAYS);
  s.last = { revenue: night.revenue, sold: night.sold, visitors: night.visitors };
  s.today = emptyDay(s.money);
  // Pemain tidur; kiriman yang masih di jalan sudah sampai saat pagi.
  s.day++;
  s.time = MORNING;
  s.night = emptyNight();
  s.queue = 0;
  s.group = 1;
  s.lines = {};
  s.help = null;
  s.traffic = {};
  s.slow = null;
  s.libur = false;
  s.promo = false;
  deliver(s, clockOf(s), events);
  advanceWork(s, MORNING + 1440 - CLOSE, events); // tukang tetap bekerja semalaman
  const roll = random();
  s.weather = s.day % 7 === 0 ? 'minggu' : roll < 0.5 ? 'cerah' : roll < 0.75 ? 'gerah' : 'gerimis';
}
