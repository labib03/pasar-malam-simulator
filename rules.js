// Aturan game, tanpa Phaser, supaya bisa dites dengan Node.
const GOODS = {
  esteh:  { name: 'Es Teh', icon: '🧋', build: 50000,  cost: 1500, fair: 4000 },
  gulali: { name: 'Gulali', icon: '🍭', build: 60000,  cost: 2000, fair: 5000 },
  cilok:  { name: 'Cilok',  icon: '🍢', build: 80000,  cost: 3000, fair: 8000 },
  mainan: { name: 'Mainan', icon: '🪁', build: 150000, cost: 8000, fair: 20000 },
  komidi: { name: 'Komidi Putar', icon: '🎠', build: 600000, cost: 2000, fair: 12000 },
};
const BLOCK_SIZE = 6, PLOTS = 4 * BLOCK_SIZE, BATCH = 10, TARGET = 6000000, MAX_LEVEL = 3;
const BLOCKS = [
  { name: 'Lapangan Kampung', price: 0, lot: 30000 },
  { name: 'Pelataran Pasar', price: 250000, lot: 60000 },
  { name: 'Tepi Sungai', price: 800000, lot: 120000 },
  { name: 'Alun-Alun', price: 2000000, lot: 200000 },
];
const PARKING_PRICE = 400000;
const blockOf = i => Math.floor(i / BLOCK_SIZE);

// demand = seberapa dicari tiap jualan; crowd = pengali jumlah pengunjung.
const WEATHER = {
  cerah:   { name: 'Cerah', icon: '🌙', crowd: 1, demand: {}, tip: 'Malam biasa.' },
  gerah:   { name: 'Gerah', icon: '🥵', crowd: 1, demand: { esteh: 3 }, tip: 'Es Teh diserbu.' },
  gerimis: { name: 'Gerimis', icon: '🌧️', crowd: 0.65, demand: { cilok: 3 }, tip: 'Sepi, tapi Cilok hangat dicari.' },
  minggu:  { name: 'Malam Minggu', icon: '🎡', crowd: 1.6, demand: { gulali: 2, mainan: 2 }, tip: 'Ramai! Siapkan Gulali dan Mainan.' },
};
const fairPrice = st => Math.round(GOODS[st.type].fair * (1 + 0.15 * (st.level - 1)));
const upgradeCost = st => GOODS[st.type].build * st.level;

const newState = () => ({ money: 200000, day: 1, mission: 0, rep: 3, weather: 'cerah', won: false, stalls: Array(PLOTS).fill(null),
  blocks: BLOCKS.map((_, b) => b === 0), lots: Array.from({ length: PLOTS }, (_, i) => i < 2), parking: false });

function buy(s, price) {
  if (s.money < price) return false;
  s.money -= price;
  return true;
}

// Blok dibeli berurutan.
function buyBlock(s, b) {
  if (s.blocks[b] || !s.blocks[b - 1] || !buy(s, BLOCKS[b].price)) return false;
  return (s.blocks[b] = true);
}

function buyLot(s, i) {
  if (s.lots[i] || !s.blocks[blockOf(i)] || !buy(s, BLOCKS[blockOf(i)].lot)) return false;
  return (s.lots[i] = true);
}

function buyParking(s) {
  if (s.parking || !buy(s, PARKING_PRICE)) return false;
  return (s.parking = true);
}

// Isi semua lapak yang stoknya di bawah satu paket; mengembalikan total biaya.
function restockAll(s) {
  const before = s.money;
  s.stalls.forEach((st, i) => { if (st && st.stock < BATCH) restock(s, i); });
  return before - s.money;
}

// Misi berurutan. night = hasil malam terakhir (kosong kalau bukan habis jualan).
const stallCount = s => s.stalls.filter(Boolean).length;
const MISSIONS = [
  { text: 'Punya 2 lapak', reward: 20000, done: s => stallCount(s) >= 2 },
  { text: 'Layani 20 pembeli dalam semalam', reward: 40000, done: (s, night) => night?.sold >= 20 },
  { text: 'Omzet Rp150.000 dalam semalam', reward: 50000, done: (s, night) => night?.revenue >= 150000 },
  { text: 'Punya keempat jenis lapak', reward: 75000, done: s => new Set(s.stalls.filter(Boolean).map(st => st.type)).size === 4 },
  { text: 'Tingkatkan lapak sampai level 3', reward: 75000, done: s => s.stalls.some(st => st?.level === MAX_LEVEL) },
  { text: 'Punya 8 lapak', reward: 100000, done: s => stallCount(s) >= 8 },
  { text: 'Raih reputasi 5 bintang', reward: 150000, done: s => s.rep === 5 },
  { text: 'Beli blok lahan kedua', reward: 100000, done: s => s.blocks[1] },
  { text: 'Bangun parkiran', reward: 150000, done: s => s.parking },
  { text: 'Kuasai keempat blok lahan', reward: 500000, done: s => s.blocks.every(Boolean) },
];

function claim(s, night) {
  const m = MISSIONS[s.mission];
  if (!m || !m.done(s, night)) return null;
  s.money += m.reward;
  s.mission++;
  return m;
}

function build(s, i, type) {
  const g = GOODS[type];
  if (!s.lots[i] || s.stalls[i] || s.money < g.build) return false;
  s.money -= g.build;
  s.stalls[i] = { type, level: 1, stock: 0, price: g.fair };
  return true;
}

function restock(s, i) {
  const st = s.stalls[i], total = GOODS[st.type].cost * BATCH;
  if (s.money < total) return false;
  s.money -= total;
  st.stock += BATCH;
  return true;
}

function setPrice(s, i, delta) {
  const st = s.stalls[i];
  st.price = Math.max(500, st.price + delta);
}

function upgrade(s, i) {
  const st = s.stalls[i];
  if (st.level >= MAX_LEVEL || s.money < upgradeCost(st)) return false;
  s.money -= upgradeCost(st);
  st.level++;
  return true;
}

// Makin mahal dari harga wajar, makin jarang dibeli; 1,6x harga wajar = tidak laku.
const buyChance = (price, fair) => Math.min(1, Math.max(0, 1.6 - price / fair));

function openNight(s, random = Math.random) {
  const weather = WEATHER[s.weather];
  const open = s.stalls.map((st, i) => (st ? i : -1)).filter(i => i >= 0);
  const weights = open.map(i => (1 + 0.3 * (s.stalls[i].level - 1)) * (weather.demand[s.stalls[i].type] ?? 1));
  const sum = weights.reduce((x, y) => x + y, 0);
  const base = 10 + open.length * 6 + Math.floor(random() * 11);
  const visitors = open.length ? Math.round(base * weather.crowd * (0.7 + 0.1 * s.rep) * (s.parking ? 1.25 : 1)) : 0;
  const sales = [];
  let revenue = 0, soldOut = 0, tooPricey = 0;
  for (let v = 0; v < visitors; v++) {
    let pick = random() * sum, n = 0;
    while (n < open.length - 1 && pick >= weights[n]) pick -= weights[n++];
    const st = s.stalls[open[n]];
    let price = 0;
    if (st.stock === 0) soldOut++;
    else if (random() < buyChance(st.price, fairPrice(st))) { price = st.price; st.stock--; revenue += price; }
    else tooPricey++;
    sales.push({ plot: open[n], sold: price > 0, price });
  }
  const sold = sales.filter(x => x.sold).length;
  const before = s.rep;
  if (visitors) s.rep = Math.min(5, Math.max(1, s.rep + (sold / visitors >= 0.7 ? 0.5 : sold / visitors < 0.4 ? -0.5 : 0)));
  s.money += revenue;
  s.day++;
  const roll = random();
  s.weather = s.day % 7 === 0 ? 'minggu' : roll < 0.5 ? 'cerah' : roll < 0.75 ? 'gerah' : 'gerimis';
  return { visitors, revenue, sales, sold, soldOut, tooPricey, repChange: s.rep - before };
}

// Save dari localStorage bisa rusak atau diedit; kalau tidak valid, mulai baru.
function load(json) {
  try {
    const s = JSON.parse(json);
    const num = n => Number.isFinite(n) && n >= 0;
    const ok = num(s.money) && num(s.day) && Array.isArray(s.stalls) && (s.stalls.length === PLOTS || s.stalls.length === 8) &&
      s.stalls.every(st => st === null || (Object.hasOwn(GOODS, st.type) && num(st.stock) && num(st.price)));
    if (ok) {
      // Save versi lama belum punya field baru.
      const stalls = Array.from({ length: PLOTS }, (_, i) => s.stalls[i] ?? null);
      const fresh = newState();
      // Petak yang sudah ada lapaknya pasti milik pemain (penting untuk save 8 petak yang lama).
      const lots = fresh.lots.map((own, i) => own || s.lots?.[i] === true || stalls[i] !== null);
      const blocks = fresh.blocks.map((own, b) => own || s.blocks?.[b] === true || lots.some((l, i) => l && blockOf(i) === b));
      return {
        lots, blocks, parking: s.parking === true,
        money: s.money, day: s.day,
        mission: Number.isInteger(s.mission) && s.mission >= 0 ? s.mission : 0,
        rep: s.rep >= 1 && s.rep <= 5 ? s.rep : 3,
        weather: Object.hasOwn(WEATHER, s.weather) ? s.weather : 'cerah',
        won: s.won === true,
        stalls: stalls.map(st => st && { ...st, level: [1, 2, 3].includes(st.level) ? st.level : 1 }),
      };
    }
  } catch {}
  return newState();
}

if (typeof module !== 'undefined') {
  module.exports = { GOODS, PLOTS, BATCH, TARGET, newState, build, restock, setPrice, buyChance, openNight, load, MISSIONS, claim, WEATHER, MAX_LEVEL, fairPrice, upgradeCost, upgrade,
    BLOCKS, BLOCK_SIZE, PARKING_PRICE, blockOf, buyBlock, buyLot, buyParking, restockAll };
}
