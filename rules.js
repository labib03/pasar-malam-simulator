// Aturan game tanpa Phaser, supaya bisa dites dengan Node. Waktu dihitung dalam menit sejak 00.00.
const MORNING = 6 * 60, OPEN = 17 * 60, CLOSE = 23 * 60;
const MARKET_OPEN = 5 * 60, MARKET_CLOSE = 15 * 60, TRIP = 30, DELIVERY_MINUTES = 60, DELIVERY_FEE = 10000;
const TARGET = 8000000, MAX_LEVEL = 3, PARKING_PRICE = 400000;

// Bahan jualan. spoil = bagian sisa yang basi semalam.
const ITEMS = {
  teh:    { name: 'Teh & es batu', icon: '🫖', cost: 1500, vendor: 0 },
  gula:   { name: 'Gula gulali', icon: '🍬', cost: 2000, vendor: 0 },
  cilok:  { name: 'Adonan cilok', icon: '🥟', cost: 3000, vendor: 1, spoil: 0.3 },
  beras:  { name: 'Beras & telur', icon: '🍚', cost: 6000, vendor: 1, spoil: 0.2 },
  boneka: { name: 'Mainan', icon: '🧸', cost: 8000, vendor: 2 },
  hadiah: { name: 'Hadiah pancingan', icon: '🎁', cost: 3000, vendor: 2 },
  solar:  { name: 'Solar genset', icon: '⛽', cost: 2000, vendor: 3 },
};
const VENDORS = ['Toko Sembako', 'Lapak Bahan Masak', 'Grosir Mainan', 'Kios Solar'];

// size = panjang sisi petak minimal (dalam ubin).
const GOODS = {
  esteh:     { name: 'Es Teh', icon: '🧋', size: 2, build: 50000, item: 'teh', fair: 4000 },
  gulali:    { name: 'Gulali', icon: '🍭', size: 2, build: 60000, item: 'gula', fair: 5000 },
  cilok:     { name: 'Cilok', icon: '🍢', size: 2, build: 80000, item: 'cilok', fair: 8000 },
  nasgor:    { name: 'Nasi Goreng', icon: '🍳', size: 3, build: 200000, item: 'beras', fair: 18000 },
  mainan:    { name: 'Mainan', icon: '🪁', size: 3, build: 150000, item: 'boneka', fair: 20000 },
  pancing:   { name: 'Pancing Ikan', icon: '🎣', size: 3, build: 180000, item: 'hadiah', fair: 10000 },
  komidi:    { name: 'Komidi Putar', icon: '🎠', size: 4, build: 600000, item: 'solar', fair: 12000 },
  bianglala: { name: 'Bianglala', icon: '🎡', size: 4, build: 1200000, item: 'solar', fair: 20000 },
};

const BLOCKS = [
  { name: 'Lapangan Kampung', price: 0, lot: 30000 },
  { name: 'Pelataran Pasar', price: 300000, lot: 60000 },
  { name: 'Tepi Sungai', price: 900000, lot: 100000 },
  { name: 'Alun-Alun', price: 2200000, lot: 150000 },
];
// Posisi petak di dalam blok (kolom, baris, sisi). Sengaja beda ukuran dan berjarak.
const LAYOUT = [[1, 1, 2], [5, 1, 3], [11, 1, 2], [1, 6, 4], [7, 7, 2], [11, 6, 3]];
const BLOCK_SIZE = LAYOUT.length, PLOTS = BLOCKS.length * BLOCK_SIZE;
const blockOf = i => Math.floor(i / BLOCK_SIZE);
const sizeOf = i => LAYOUT[i % BLOCK_SIZE][2];
const lotPrice = i => BLOCKS[blockOf(i)].lot * { 2: 1, 3: 2, 4: 4 }[sizeOf(i)];

// demand = seberapa dicari tiap jualan; crowd = pengali jumlah pengunjung.
const WEATHER = {
  cerah:   { name: 'Cerah', icon: '☀️', crowd: 1, demand: {}, tip: 'Hari biasa.' },
  gerah:   { name: 'Gerah', icon: '🥵', crowd: 1, demand: { esteh: 3 }, tip: 'Es Teh diserbu.' },
  gerimis: { name: 'Gerimis', icon: '🌧️', crowd: 0.65, demand: { cilok: 3, nasgor: 2 }, tip: 'Sepi, yang hangat dicari.' },
  minggu:  { name: 'Malam Minggu', icon: '🎉', crowd: 1.6, demand: { komidi: 2, bianglala: 2, pancing: 2, mainan: 2 }, tip: 'Ramai keluarga!' },
};
const HOUR_WEIGHT = [1, 1.6, 2, 1.7, 1.1, 0.6]; // jam 17..22

const stallCount = s => s.stalls.filter(Boolean).length;
const MISSIONS = [
  { text: 'Punya 2 lapak', reward: 20000, done: s => stallCount(s) >= 2 },
  { text: 'Layani 20 pembeli dalam semalam', reward: 40000, done: (s, n) => n?.sold >= 20 },
  { text: 'Omzet Rp250.000 dalam semalam', reward: 60000, done: (s, n) => n?.revenue >= 250000 },
  { text: 'Dirikan lapak petak 3x3', reward: 75000, done: s => s.stalls.some(st => st && GOODS[st.type].size === 3) },
  { text: 'Tingkatkan lapak sampai level 3', reward: 75000, done: s => s.stalls.some(st => st?.level === MAX_LEVEL) },
  { text: 'Beli blok lahan kedua', reward: 100000, done: s => s.blocks[1] },
  { text: 'Pasang wahana petak 4x4', reward: 150000, done: s => s.stalls.some(st => st && GOODS[st.type].size === 4) },
  { text: 'Bangun parkiran', reward: 150000, done: s => s.parking },
  { text: 'Raih reputasi 5 bintang', reward: 150000, done: s => s.rep === 5 },
  { text: 'Kuasai keempat blok lahan', reward: 500000, done: s => s.blocks.every(Boolean) },
];

const TALLY = ['visitors', 'sold', 'revenue', 'soldOut', 'pricey', 'browsing', 'cost'];
const tally = () => Object.fromEntries(TALLY.map(k => [k, 0]));
const emptyNight = () => ({ ...tally(), hours: [0, 0, 0, 0, 0, 0], stalls: {} });
const emptyDay = money => ({ start: money, supplies: 0, invest: 0, refund: 0 });
const newState = () => ({
  v: 2, money: 250000, day: 1, time: MORNING, rep: 3, weather: 'cerah', mission: 0, won: false, parking: false,
  blocks: BLOCKS.map((_, b) => b === 0), lots: Array.from({ length: PLOTS }, (_, i) => i === 0 || i === 2),
  stalls: Array(PLOTS).fill(null), stock: Object.fromEntries(Object.keys(ITEMS).map(k => [k, 0])),
  orders: [], night: emptyNight(), queue: 0, today: emptyDay(250000), last: null,
});

// kind: 'supplies' = belanja bahan, 'invest' = lahan, lapak, dan fasilitas.
function pay(s, amount, kind = 'invest') {
  if (s.money < amount) return false;
  s.money -= amount;
  s.today[kind] += amount;
  return true;
}
const buyBlock = (s, b) => !s.blocks[b] && !!s.blocks[b - 1] && pay(s, BLOCKS[b].price) && (s.blocks[b] = true);
const buyLot = (s, i) => !s.lots[i] && s.blocks[blockOf(i)] && pay(s, lotPrice(i)) && (s.lots[i] = true);
const buyParking = s => !s.parking && pay(s, PARKING_PRICE) && (s.parking = true);

const fairPrice = st => Math.round(GOODS[st.type].fair * (1 + 0.15 * (st.level - 1)));
const upgradeCost = st => GOODS[st.type].build * st.level;
const fits = (type, i) => GOODS[type].size <= sizeOf(i);

function build(s, i, type) {
  if (!s.lots[i] || s.stalls[i] || !fits(type, i) || !pay(s, GOODS[type].build)) return false;
  s.stalls[i] = { type, level: 1, price: GOODS[type].fair };
  return true;
}

function upgrade(s, i) {
  const st = s.stalls[i];
  if (st.level >= MAX_LEVEL || !pay(s, upgradeCost(st))) return false;
  st.level++;
  return true;
}

function demolish(s, i) {
  if (!s.stalls[i]) return false;
  s.money += GOODS[s.stalls[i].type].build / 2;
  s.today.refund += GOODS[s.stalls[i].type].build / 2;
  s.stalls[i] = null;
  return true;
}

function setPrice(s, i, delta) {
  const st = s.stalls[i];
  st.price = Math.max(500, st.price + delta);
}

// Harga grosir naik-turun tiap hari (80%..120%), sama sepanjang hari itu.
function marketPrice(item, day) {
  const n = [...item].reduce((a, c) => a * 31 + c.charCodeAt(0), day * 7919) >>> 0;
  return Math.round(ITEMS[item].cost * (0.8 + (n % 41) / 100) / 100) * 100;
}
const deliveryPrice = (item, day, qty) => Math.round(marketPrice(item, day) * 1.15) * qty + DELIVERY_FEE;
const marketOpen = s => s.time >= MARKET_OPEN && s.time < MARKET_CLOSE;

function buyMarket(s, item, qty) {
  if (!marketOpen(s) || !pay(s, marketPrice(item, s.day) * qty, 'supplies')) return false;
  s.stock[item] += qty;
  return true;
}

const clockOf = s => s.day * 1440 + s.time;

function orderDelivery(s, item, qty) {
  if (!pay(s, deliveryPrice(item, s.day, qty), 'supplies')) return false;
  s.orders.push({ item, qty, at: clockOf(s) + DELIVERY_MINUTES });
  return true;
}

// Makin mahal dari harga wajar, makin jarang dibeli; 1,6x harga wajar = tidak laku.
const buyChance = (price, fair) => Math.min(1, Math.max(0, 1.6 - price / fair));

function claim(s, night) {
  const m = MISSIONS[s.mission];
  if (!m || !m.done(s, night)) return null;
  s.money += m.reward;
  s.mission++;
  return m;
}

function visit(s, random) {
  const weather = WEATHER[s.weather];
  const open = s.stalls.map((st, i) => (st ? i : -1)).filter(i => i >= 0);
  const weights = open.map(i => (1 + 0.3 * (s.stalls[i].level - 1)) * (weather.demand[s.stalls[i].type] ?? 1));
  let pick = random() * weights.reduce((a, b) => a + b, 0), n = 0;
  while (n < open.length - 1 && pick >= weights[n]) pick -= weights[n++];
  const plot = open[n], st = s.stalls[plot], item = GOODS[st.type].item;
  const event = { kind: 'visit', plot, price: 0, reason: '' };
  const row = (s.night.stalls[plot] ??= { type: st.type, ...tally() });
  const count = (key, amount = 1) => { s.night[key] += amount; row[key] += amount; };
  count('visitors');
  s.night.hours[Math.min(5, Math.max(0, Math.floor((s.time - 1 - OPEN) / 60)))]++;
  if (!s.stock[item]) { count('soldOut'); event.reason = 'habis'; }
  else if (random() < buyChance(st.price, fairPrice(st))) {
    s.stock[item]--;
    s.money += st.price;
    count('sold');
    count('revenue', st.price);
    count('cost', marketPrice(item, s.day));
    event.price = st.price;
  } else {
    // Di harga wajar atau lebih murah, batal beli bukan salah harga: cuma lihat-lihat.
    const pricey = st.price > fairPrice(st);
    count(pricey ? 'pricey' : 'browsing');
    event.reason = pricey ? 'mahal' : 'lihat';
  }
  return event;
}

function deliver(s, until, events) {
  s.orders = s.orders.filter(o => {
    if (o.at > until) return true;
    s.stock[o.item] += o.qty;
    events.push({ kind: 'delivery', item: o.item, qty: o.qty });
    return false;
  });
}

// Saran dari angka malam itu, yang paling banyak merugikan disebut duluan.
function advice(report) {
  const tips = [];
  const rows = report.rows ?? [];
  [...rows].filter(r => r.soldOut).sort((a, b) => b.soldOut - a.soldOut).forEach(r => {
    const item = ITEMS[GOODS[r.type].item];
    tips.push({ lost: r.soldOut, text: `${GOODS[r.type].name}: ${r.soldOut} pembeli kecewa karena ${item.name} habis. Siapkan minimal ${r.visitors} untuk besok.` });
  });
  rows.filter(r => r.pricey && r.price > r.fair).forEach(r => tips.push({
    lost: r.pricey, text: `${GOODS[r.type].name}: ${r.pricey} batal karena harga Rp${r.price.toLocaleString('id-ID')} di atas wajar Rp${r.fair.toLocaleString('id-ID')}.`,
  }));
  tips.sort((a, b) => b.lost - a.lost);
  const spoiledValue = (report.spoiled ?? []).reduce((sum, x) => sum + x.value, 0);
  if (spoiledValue) tips.push({ lost: 0, text: `Bahan basi senilai Rp${spoiledValue.toLocaleString('id-ID')}. Beli cilok dan beras secukupnya.` });
  if (!report.visitors) tips.push({ lost: 0, text: 'Tidak ada pengunjung. Pastikan ada lapak sebelum jam 17.00.' });
  else if (!tips.length) tips.push({ lost: 0, text: 'Tidak ada yang kecewa. Saatnya menambah atau meningkatkan lapak.' });
  return tips.map(t => t.text);
}

function closeNight(s, random, events) {
  const night = s.night, before = s.rep;
  if (night.visitors) {
    const ratio = night.sold / night.visitors;
    s.rep = Math.min(5, Math.max(1, s.rep + (ratio >= 0.7 ? 0.5 : ratio < 0.4 ? -0.5 : 0)));
  }
  const spoiled = [];
  Object.entries(ITEMS).forEach(([k, item]) => {
    const lost = Math.floor(s.stock[k] * (item.spoil ?? 0));
    s.stock[k] -= lost;
    if (lost) spoiled.push({ item: k, qty: lost, value: lost * marketPrice(k, s.day) });
  });
  const done = claim(s, night);
  // Baris per lapak dilengkapi harga saat tutup supaya saran bisa menyebut angkanya.
  const rows = Object.entries(night.stalls).map(([plot, row]) => {
    const st = s.stalls[plot]?.type === row.type ? s.stalls[plot] : null;
    return { ...row, plot: Number(plot), price: st?.price ?? 0, fair: st ? fairPrice(st) : 0 };
  }).sort((a, b) => b.revenue - a.revenue);
  const { start, supplies, invest, refund } = s.today;
  const report = {
    kind: 'close', day: s.day, ...night, rows, spoiled, mission: done, last: s.last,
    rep: s.rep, repChange: s.rep - before,
    money: { start, end: s.money, supplies, invest, refund, rewards: s.money - start - night.revenue + supplies + invest - refund },
  };
  report.tips = advice(report);
  events.push(report);
  s.last = { revenue: night.revenue, sold: night.sold, visitors: night.visitors };
  s.today = emptyDay(s.money);
  // Pemain tidur; kiriman yang masih di jalan sudah sampai saat pagi.
  s.day++;
  s.time = MORNING;
  s.night = emptyNight();
  s.queue = 0;
  deliver(s, clockOf(s), events);
  const roll = random();
  s.weather = s.day % 7 === 0 ? 'minggu' : roll < 0.5 ? 'cerah' : roll < 0.75 ? 'gerah' : 'gerimis';
}

// Memajukan waktu; mengembalikan kejadian untuk dianimasikan. Berhenti setelah pasar tutup.
function tick(s, minutes, random = Math.random) {
  const events = [];
  for (let m = 0; m < minutes; m++) {
    s.time++;
    deliver(s, clockOf(s), events);
    if (s.time === OPEN) events.push({ kind: 'open' });
    if (s.time > OPEN && s.time <= CLOSE && stallCount(s)) {
      const nightly = (10 + stallCount(s) * 7) * WEATHER[s.weather].crowd * (0.7 + 0.1 * s.rep) * (s.parking ? 1.25 : 1);
      s.queue += (nightly * HOUR_WEIGHT[Math.min(5, Math.floor((s.time - 1 - OPEN) / 60))]) / 8 / 60;
      for (; s.queue >= 1; s.queue--) events.push(visit(s, random));
    }
    if (s.time >= CLOSE) { closeNight(s, random, events); break; }
  }
  return events;
}

function loadNight(n) {
  const num = v => (Number.isFinite(v) && v >= 0 ? v : 0);
  const counts = row => Object.fromEntries(TALLY.map(k => [k, num(row?.[k])]));
  return {
    ...counts(n),
    hours: emptyNight().hours.map((_, h) => num(n?.hours?.[h])),
    stalls: Object.fromEntries(Object.entries(n?.stalls ?? {}).filter(([plot, row]) => plot < PLOTS && Object.hasOwn(GOODS, row?.type))
      .map(([plot, row]) => [plot, { type: row.type, ...counts(row) }])),
  };
}

// Save dari localStorage bisa rusak atau diedit; kalau tidak valid, mulai baru.
function load(json) {
  const fresh = newState();
  try {
    const s = JSON.parse(json);
    const num = n => Number.isFinite(n) && n >= 0;
    if (!num(s.money) || !num(s.day) || !Array.isArray(s.stalls)) return fresh;
    const common = {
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
    const okStall = (st, i) => st === null || (Object.hasOwn(GOODS, st.type) && fits(st.type, i) &&
      num(st.price) && [1, 2, 3].includes(st.level));
    if (s.stalls.length !== PLOTS || !s.stalls.every(okStall) || !num(s.time) || s.time >= CLOSE) return fresh;
    return {
      ...fresh, ...common, time: Math.floor(s.time), stalls: s.stalls,
      mission: Number.isInteger(s.mission) && s.mission >= 0 ? s.mission : 0,
      lots: fresh.lots.map((own, i) => own || s.lots?.[i] === true),
      stock: Object.fromEntries(Object.keys(ITEMS).map(k => [k, num(s.stock?.[k]) ? Math.floor(s.stock[k]) : 0])),
      orders: (s.orders ?? []).filter(o => Object.hasOwn(ITEMS, o.item) && num(o.qty) && num(o.at)),
      night: loadNight(s.night),
      today: Object.fromEntries(Object.entries(emptyDay(s.money)).map(([k, v]) => [k, num(s.today?.[k]) ? s.today[k] : v])),
      last: s.last && ['revenue', 'sold', 'visitors'].every(k => num(s.last[k])) ? s.last : null,
      queue: num(s.queue) ? s.queue : 0,
    };
  } catch {}
  return fresh;
}

if (typeof module !== 'undefined') {
  module.exports = {
    MORNING, OPEN, CLOSE, TARGET, PLOTS, BLOCK_SIZE, ITEMS, GOODS, BLOCKS, LAYOUT, MISSIONS, DELIVERY_MINUTES,
    newState, load, tick, advice, claim, build, upgrade, demolish, setPrice, fairPrice, fits, sizeOf, lotPrice,
    buyBlock, buyLot, buyParking, buyMarket, orderDelivery, marketPrice, deliveryPrice, marketOpen, buyChance,
  };
}
