// State permainan: baru, pindah kota, dan muat simpanan.
import { IZIN_DAYS, PARKIR } from './conditions.js';
import { CLOSE, DELIVERY_MINUTES, GOODS, HISTORY_DAYS, HISTORY_KEYS, ITEMS, BRANCH_MAX, MAX_LEVEL, MORNING, ROTATABLE, clamp } from './constants.js';
import { POLICIES, pay } from './economy.js';
import { MAX_BUILDERS } from './balai.js';
import { AWARDS, DECORATIONS, xpFor } from './progress.js';
import { need } from './events.js';
import { loadSupport } from './lapangan.js';
import { INCIDENTS } from './incidents.js';
import { loadPost, loadReviews } from './ponsel.js';
import { LANDMARKS } from './landmarks.js';
import { PRIZE_GAMES, loadMinigame } from './minigames.js';
import { newScenario } from './scenario.js';
import { DISPATCH } from './officers.js';
import { GUESTS } from './guests.js';
import { GRADES } from './legacy.js';
import { TALLY, emptyDay, emptyNight, recordOf } from './night.js';
import { BLOCKS, BLOCK_SIZE, BH, BW, CITIES, LAYOUT, MOVE_BALAI, MOVE_REP, OLD_SIZE, PLOTS, WEATHER, cityOf, oldLotPrice } from './places.js';
import { MAX_STAFF, TRAITS } from './staff.js';
import { isStall } from './stalls.js';
import { sellAll, stockInfo } from './stocks.js';
import { MAX_HAGGLE, tenantInfo } from './tenants.js';

// ---------- pindah kota ----------
// Syarat selain sekadar uang, ditampilkan sebagai ceklis di panel Kota.
export function moveNeeds(s) {
  const city = cityOf(s), owned = s.blocks.filter(Boolean).length;
  return [need(`Uang Rp${city.target.toLocaleString('id-ID')}`, s.money >= city.target), need(`Reputasi ${MOVE_REP} bintang`, s.rep >= MOVE_REP),
    need(`Semua ${city.blocks} komplek dibuka (sekarang ${owned})`, owned >= city.blocks), need(`Balai Pasar Lv${MOVE_BALAI[s.city]}`, s.balai >= MOVE_BALAI[s.city])];
}

export const canMove = s => s.city < CITIES.length - 1 && moveNeeds(s).every(n => n.ok);

export const branchIncome = s => Math.round(Math.max(0, s.profits.reduce((a, b) => a + b, 0) / Math.max(1, s.profits.length)) * 0.4);

// 30% uang dibawa, dibatasi supaya kota baru tidak langsung terbeli semua.
export const carryOver = s => Math.max(500000, Math.min(Math.round(s.money * 0.3), 20000000 * (s.city + 1) ** 2));

export function moveCity(s) {
  if (!canMove(s)) return false;
  sellAll(s); // saham dicairkan dulu, supaya ikut terkena batas modal bawaan
  s.branches.push({ city: s.city, income: branchIncome(s), level: 1 });
  const fresh = newState();
  Object.assign(s, {
    city: s.city + 1, money: carryOver(s), blocks: fresh.blocks, stalls: fresh.stalls,
    stock: fresh.stock, orders: [], night: fresh.night, lines: {}, traffic: {}, staff: [], help: null, profits: [], parking: false, motorLv: 1, mobilLv: 0, motorWork: null, mobilWork: null, won: false, incident: null, slow: null, rep: 3, time: MORNING, autoStock: false,
    bersih: 100, warga: 70, lelah: 0, libur: false, pesanan: null, ulasan: [], unggah: null, dukung: null, traktir: 0, grosir: fresh.grosir, izin: s.day + IZIN_DAYS - 1, promo: false, buzz: 0,
  });
  s.skenario = newScenario(s.city);
  s.today = emptyDay(s.money);
  s.last = null;
  return true;
}

export const branchUpgradeCost = branch => branch.income * 10;

export function upgradeBranch(s, n) {
  const branch = s.branches[n];
  if (!branch || branch.level >= BRANCH_MAX || !branch.income || !pay(s, branchUpgradeCost(branch))) return false;
  branch.level++;
  branch.income = Math.round(branch.income * 1.25);
  return true;
}

export const newState = () => ({
  v: 2, run: 0, savedAt: 0, antar: 0, money: 250000, day: 1, time: MORNING, rep: 3, weather: 'cerah', mission: 0, won: false, parking: false,
  blocks: BLOCKS.map((_, b) => b === 0), land: 2,
  stalls: Array(PLOTS).fill(null), stock: Object.fromEntries(Object.keys(ITEMS).map(k => [k, 0])),
  orders: [], night: emptyNight(), queue: 0, group: 1, lines: {}, traffic: {}, staff: [], help: null, minigame: { last: '', kenal: [] }, legacy: 0, festival: false, ending: null, autoStock: false,
  bersih: 100, warga: 70, lelah: 0, libur: false, promo: false, buzz: 0, izin: IZIN_DAYS, tarif: 'resmi', policy: Object.fromEntries(Object.keys(POLICIES).map(k => [k, false])),
  xp: 0, rank: 1, coins: 0, balai: 1, balaiWork: null, builders: 2, exam: false, examAfter: 0, eventsWon: 0, targets: 0, awards: [], decor: [], ikon: [], megah: [], skenario: null, pesanan: null, motorLv: 1, mobilLv: 0, motorWork: null, mobilWork: null,
  city: 0, branches: [], saham: {}, recipes: {}, profits: [], ulasan: [], unggah: null, dukung: null, traktir: 0, grosir: { day: 0, qty: 0 }, debt: 0, incident: null, slow: null, history: [], rekor: recordOf([]), today: emptyDay(250000), last: null,
});

export function loadNight(n) {
  const num = v => (Number.isFinite(v) && v >= 0 ? v : 0);
  const counts = row => Object.fromEntries(TALLY.map(k => [k, num(row?.[k])]));
  return {
    ...counts(n),
    sesak: num(n?.sesak),
    acara: num(n?.acara),
    plan: (Array.isArray(n?.plan) ? n.plan : []).filter(p => Number.isFinite(p?.at) && typeof p.chance === 'boolean').slice(0, 3).map(p => ({ at: p.at, chance: p.chance })),
    seen: (Array.isArray(n?.seen) ? n.seen : []).filter(k => Object.hasOwn(INCIDENTS, k)),
    log: (Array.isArray(n?.log) ? n.log : []).filter(t => typeof t === 'string').slice(-6),
    hot: Number.isInteger(n?.hot) && n.hot >= -1 && n.hot < PLOTS ? n.hot : -1,
    lure: num(n?.lure),
    guests: (Array.isArray(n?.guests) ? n.guests : []).filter(id => Object.hasOwn(GUESTS, id)),
    forecast: num(n?.forecast),
    hours: emptyNight().hours.map((_, h) => num(n?.hours?.[h])),
    stalls: Object.fromEntries(Object.entries(n?.stalls ?? {}).filter(([plot, row]) => plot < PLOTS && Object.hasOwn(GOODS, row?.type))
      .map(([plot, row]) => [plot, { type: row.type, ...counts(row) }])),
  };
}

const LEVELS = Array.from({ length: MAX_LEVEL }, (_, n) => n + 1);

// Penyewa dan tawar-menawar hanya sah di Kios Sewa; yang rusak dibuang, kiosnya tetap ada.
const count = v => Number.isInteger(v) && v >= 0;
const isPlot = v => count(v) && v < PLOTS;

// Tugas petugas kebersihan hanya sah di posnya; yang rusak dibuang, posnya tetap ada.
const okJob = j => isPlot(j?.plot) && Object.hasOwn(GOODS, j.type) && [j.trip, j.walk, j.work].every(count) && j.walk <= j.trip;

function loadIncident(incident) {
  const { guard, played, game, ...rest } = incident;
  if (incident.type === 'tantangan' && !PRIZE_GAMES.includes(game)) return null;
  if (incident.type === 'tantangan') rest.game = game;
  if (played === true) rest.played = true;
  return Object.hasOwn(DISPATCH, incident.type) && isPlot(guard?.plot) && count(guard.trip) && count(guard.at) ? { ...rest, guard } : rest;
}

function loadStall(st) {
  const { tenant: t, nego, job, dir, ...rest } = st;
  if (ROTATABLE.has(st.type) && [1, 2, 3].includes(dir)) rest.dir = dir;
  if (st.type === 'sampah' && okJob(job)) rest.job = job;
  if (st.type !== 'kiossewa') return rest;
  const num = v => Number.isFinite(v) && v >= 0;
  if (tenantInfo(t?.id) && ['tetap', 'hasil'].includes(t.mode) && [t.amount, t.until, t.nights].every(num) &&
    Number.isInteger(t.step) && t.step >= 0 && t.step <= MAX_HAGGLE && [t.tawar, t.senang].every(v => typeof v === 'boolean')) rest.tenant = t;
  else if (num(nego?.day) && Array.isArray(nego.gone) && Object.values(nego.steps ?? {}).every(num)) rest.nego = nego;
  return rest;
}

// Simpanan dengan 6 petak tetap per komplek: bangunan tetap di tempatnya, uang petak yang dibeli dikembalikan.
function freeLand(s) {
  if (s.land === 2 || !Array.isArray(s.stalls) || s.stalls.length % OLD_SIZE || s.stalls.length > BLOCKS.length * OLD_SIZE) return s;
  const moved = i => (Number.isInteger(i) && i >= 0 ? Math.floor(i / OLD_SIZE) * BLOCK_SIZE + (i % OLD_SIZE) : i);
  const stalls = Array(PLOTS).fill(null);
  s.stalls.forEach((st, i) => {
    if (st) stalls[moved(i)] = { ...st, c: LAYOUT[i % OLD_SIZE][0], r: LAYOUT[i % OLD_SIZE][1] };
  });
  // Petak 0 dan 2 gratis sejak awal.
  const refund = (s.lots ?? []).reduce((sum, own, i) => sum + (own === true && i !== 0 && i !== 2 && i < s.stalls.length ? oldLotPrice(i) : 0), 0);
  const { lots, ...rest } = s;
  return {
    ...rest, land: 2, stalls, money: s.money + refund,
    today: s.today && { ...s.today, refund: (s.today.refund ?? 0) + refund },
    staff: (s.staff ?? []).map(p => ({ ...p, plot: p.plot === null ? null : moved(p.plot) })),
    night: s.night && { ...s.night, stalls: Object.fromEntries(Object.entries(s.night.stalls ?? {}).map(([plot, row]) => [moved(Number(plot)), row])) },
    lines: {},
  };
}

// Posisi dalam komplek harus utuh di dalamnya dan tidak saling menimpa.
function tidy(stalls) {
  const taken = new Set();
  return stalls.every((st, i) => {
    if (!st) return true;
    const n = GOODS[st.type].size;
    if (![st.c, st.r].every(v => Number.isInteger(v) && v >= 0) || st.c + n > BW || st.r + n > BH) return false;
    return Array.from({ length: n * n }, (_, k) => `${Math.floor(i / BLOCK_SIZE)}:${st.c + (k % n)}:${st.r + Math.floor(k / n)}`)
      .every(cell => !taken.has(cell) && taken.add(cell));
  });
}

function loadOrder(o, num) {
  if (!Object.hasOwn(GOODS, o?.type) || GOODS[o.type].facility || !num(o.day) || !num(o.pay) || !(Number.isInteger(o.qty) && o.qty > 0 && o.qty <= 999)) return null;
  return { day: o.day, type: o.type, qty: o.qty, pay: o.pay };
}

// Simpanan yang sudah berada di kota berskenario sebelum fitur ini ada mendapat skenario baru.
function loadScenario(s, city, num) {
  const p = s.skenario, fresh = newScenario(city);
  if (!fresh || p?.city !== city || !['left', 'fish', 'rep', 'best', 'rest'].every(k => num(p[k]))) return fresh;
  return Object.fromEntries(Object.keys(fresh).map(k => [k, k === 'done' ? p.done === true : p[k]]));
}

function loadParking(s, num) {
  const owned = s.parking === true;
  const motorLv = owned && [2, 3].includes(s.motorLv) ? s.motorLv : 1, mobilLv = owned && [1, 2, 3].includes(s.mobilLv) ? s.mobilLv : 0;
  const job = (w, open) => (open && num(w?.work) && num(w.total) ? { work: w.work, total: w.total } : null);
  return { motorLv, mobilLv, motorWork: job(s.motorWork, owned && motorLv < 3), mobilWork: job(s.mobilWork, mobilLv > 0 && mobilLv < 3) };
}

// Save dari localStorage bisa rusak atau diedit; kalau tidak valid, mulai baru.
export function load(json) { // teks JSON, atau objek yang sudah diurai (Worker: hemat CPU)
  const fresh = newState();
  try {
    let s = typeof json === 'string' ? JSON.parse(json) : json;
    const num = n => Number.isFinite(n) && n >= 0;
    if (!num(s.money) || !num(s.day) || !Array.isArray(s.stalls)) return fresh;
    const common = {
      run: num(s.run) ? s.run : 0, antar: num(s.antar) ? Math.floor(s.antar) : 0, savedAt: num(s.savedAt) ? s.savedAt : 0,
      money: s.money, day: s.day, won: s.won === true, parking: s.parking === true,
      rep: s.rep >= 1 && s.rep <= 5 ? s.rep : 3,
      weather: Object.hasOwn(WEATHER, s.weather) ? s.weather : 'cerah',
      blocks: fresh.blocks.map((own, b) => own || s.blocks?.[b] === true),
    };
    if (s.v !== 2) {
      // Denah lama tidak cocok lagi: biaya lapak lama dikembalikan.
      const refund = s.stalls.reduce((sum, st) => sum + (Object.hasOwn(GOODS, st?.type) ? GOODS[st.type].build : 0), 0);
      return { ...fresh, ...common, money: s.money + refund, today: emptyDay(s.money + refund) };
    }
    s = freeLand(s);
    common.money = s.money;
    const okStall = st => st === null || (Object.hasOwn(GOODS, st.type) &&
      num(st.price) && (st.kondisi === undefined || num(st.kondisi)) && LEVELS.includes(st.level) && (st.work === undefined || (num(st.work) && num(st.total))) &&
      (st.next === undefined || LEVELS.includes(st.next)));
    // Save dengan blok lebih sedikit dilengkapi petak kosong.
    if (s.stalls.length !== PLOTS || !s.stalls.every(okStall) || !tidy(s.stalls) || !num(s.time) || s.time >= CLOSE) return fresh;
    const stalls = fresh.stalls.map((_, i) => (s.stalls[i] ? { ...loadStall(s.stalls[i]), kondisi: clamp(s.stalls[i].kondisi ?? 100) } : null));
    const meter = (v, fallback) => (num(v) ? clamp(v) : fallback);
    const city = Number.isInteger(s.city) && s.city >= 0 && s.city < CITIES.length ? s.city : 0;
    // Simpanan sebelum ada Balai: tidak ada yang turun atau terkunci.
    const balai = LEVELS.includes(s.balai) ? s.balai : Math.min(3, Math.max(1, ...stalls.map(st => st?.next ?? st?.level ?? 1), ...Object.values(s.recipes ?? {}).filter(v => [1, 2, 3].includes(v))));
    const rank = LEVELS.includes(s.rank) ? s.rank : Math.max(1, balai - 1);
    const whole = (v, fallback) => (num(v) ? Math.floor(v) : fallback);
    const ids = (list, known) => [...new Set(Array.isArray(list) ? list : [])].filter(id => known.some(k => k.id === id));
    const past = (Array.isArray(s.history) ? s.history : []).filter(d => HISTORY_KEYS.every(k => num(d?.[k])) && CITIES[d.city]); // simpanan lama bisa lebih panjang
    return {
      ...fresh,
      xp: Math.min(whole(s.xp, xpFor((rank - 1) * 10)), xpFor(rank * 10)), rank, balai,
      balaiWork: balai < MAX_LEVEL && num(s.balaiWork?.work) && num(s.balaiWork.total) ? { work: s.balaiWork.work, total: s.balaiWork.total } : null,
      coins: whole(s.coins, 0), builders: Math.min(MAX_BUILDERS, Math.max(2, whole(s.builders, 2))), exam: s.exam === true,
      examAfter: whole(s.examAfter, 0), eventsWon: whole(s.eventsWon, 0), targets: whole(s.targets, 0),
      ...loadParking(s, num),
      skenario: loadScenario(s, city, num),
      pesanan: loadOrder(s.pesanan, num),
      ulasan: loadReviews(s.ulasan),
      unggah: loadPost(s.unggah),
      dukung: loadSupport(s.dukung),
      minigame: loadMinigame(s.minigame),
      traktir: num(s.traktir) ? s.traktir : 0,
      grosir: num(s.grosir?.day) && num(s.grosir.qty) ? { day: s.grosir.day, qty: s.grosir.qty } : fresh.grosir,
      awards: ids(s.awards, AWARDS), decor: ids(s.decor, DECORATIONS), ikon: ids(s.ikon, LANDMARKS), megah: ids(s.megah, LANDMARKS),
      ...common, time: Math.floor(s.time), stalls, city, debt: num(s.debt) ? s.debt : 0,
      bersih: meter(s.bersih, 100), warga: meter(s.warga, 70), lelah: meter(s.lelah, 0), libur: s.libur === true,
      promo: s.promo === true, autoStock: s.autoStock === true, buzz: Number.isFinite(s.buzz) ? Math.min(1, Math.max(-1, s.buzz)) : 0,
      izin: num(s.izin) ? s.izin : s.day + IZIN_DAYS - 1, // save lama dapat izin baru
      tarif: Object.hasOwn(PARKIR, s.tarif) ? s.tarif : 'resmi',
      policy: Object.fromEntries(Object.keys(POLICIES).map(k => [k, s.policy?.[k] === true])),
      legacy: [1, 2, 3].includes(s.legacy) ? s.legacy : 0, festival: s.festival === true,
      ending: s.ending && ['day', 'score', 'visitors', 'sold', 'revenue'].every(k => num(s.ending[k])) && GRADES.some(([, t]) => t === s.ending.title) ? s.ending : null,
      help: num(s.help?.until) ? { until: s.help.until, ...(num(s.help.speed) ? { speed: clamp(s.help.speed, 0.3, 1) } : {}), ...(num(s.help.patience) ? { patience: clamp(s.help.patience, 0, 60) } : {}) } : null,
      staff: (Array.isArray(s.staff) ? s.staff : []).filter(p => typeof p?.id === 'string' && typeof p.name === 'string' && Object.hasOwn(TRAITS, p.trait) &&
        [1, 2, 3, 4, 5].includes(p.skill) && num(p.wage) && num(p.stamina)).slice(0, MAX_STAFF)
        .map(p => ({ id: p.id, name: p.name, trait: p.trait, skill: p.skill, xp: num(p.xp) ? p.xp : 0, wage: p.wage, stamina: clamp(p.stamina), plot: isStall(stalls[p.plot]) || stalls[p.plot]?.work ? p.plot : null })),
      branches: (Array.isArray(s.branches) ? s.branches : []).filter(b => CITIES[b.city] && num(b.income) && [1, 2, 3].includes(b.level)),
      saham: Object.fromEntries(Object.entries(s.saham ?? {}).filter(([id, h]) => stockInfo(id) && Number.isInteger(h?.n) && h.n > 0 && num(h.modal))
        .map(([id, h]) => [id, { n: h.n, modal: h.modal }])),
      recipes: Object.fromEntries(Object.entries(s.recipes ?? {}).filter(([k, v]) => Object.hasOwn(GOODS, k) && LEVELS.includes(v))),
      profits: (Array.isArray(s.profits) ? s.profits : []).filter(Number.isFinite).slice(-7),
      incident: Object.hasOwn(INCIDENTS, s.incident?.type) && num(s.incident.until) ? loadIncident(s.incident) : null,
      slow: num(s.slow?.until) && num(s.slow?.factor) ? s.slow : null,
      rekor: recordOf(past, { sold: num(s.rekor?.sold) ? s.rekor.sold : 0, revenue: num(s.rekor?.revenue) ? s.rekor.revenue : 0 }),
      history: past
        .map(d => ({
          ...Object.fromEntries(HISTORY_KEYS.map(k => [k, d[k]])),
          // Catatan lama belum punya rincian ini; dibiarkan kosong, bukan diisi nol.
          ...(num(d.browsing) ? { browsing: d.browsing } : {}),
          ...(Array.isArray(d.spoiled) ? { spoiled: d.spoiled.filter(x => Object.hasOwn(ITEMS, x?.item) && num(x.qty) && num(x.value)) } : {}),
          tips: (Array.isArray(d.tips) ? d.tips : []).filter(t => typeof t === 'string'),
          items: Object.fromEntries(Object.entries(d.items ?? {}).filter(([k, v]) => Object.hasOwn(GOODS, k) && num(v?.sold) && num(v?.revenue))),
        })).slice(-HISTORY_DAYS),
      mission: Number.isInteger(s.mission) && s.mission >= 0 ? s.mission : 0,
      stock: Object.fromEntries(Object.keys(ITEMS).map(k => [k, num(s.stock?.[k]) ? Math.floor(s.stock[k]) : 0])),
      orders: (s.orders ?? []).filter(o => Object.hasOwn(ITEMS, o.item) && num(o.qty) && num(o.at))
        .map(o => ({ item: o.item, qty: Math.floor(o.qty), at: o.at, dur: num(o.dur) && o.dur > 0 && o.dur <= DELIVERY_MINUTES ? o.dur : DELIVERY_MINUTES })),
      night: loadNight(s.night),
      today: Object.fromEntries(Object.entries(emptyDay(s.money)).map(([k, v]) => [k, num(s.today?.[k]) ? s.today[k] : v])),
      last: s.last && ['revenue', 'sold', 'visitors'].every(k => num(s.last[k])) ? s.last : null,
      queue: num(s.queue) ? s.queue : 0,
    };
  } catch {}
  return fresh;
}
