import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert';
import * as rules from './src/rules/index.js';
import { store } from './src/store.js';

// Sebagian besar tes menguji hal lain daripada progresi: Balai dan tukang dibuka penuh.
const r = { ...rules, newState: () => ({ ...rules.newState(), balai: 10, rank: 1, builders: 5 }) };

test('bangun di komplek milik sendiri, di ruang yang cukup', () => {
  const s = r.newState();
  assert(r.build(s, 0, 'esteh'));
  assert.deepEqual([s.stalls[0].c, s.stalls[0].r], [1, 1], 'posisi bawaan');
  assert(r.build(s, 1, 'nasgor'), 'tidak ada lagi petak berukuran tetap');
  assert(!r.build(s, r.BLOCK_SIZE, 'gulali'), 'komplek belum dibeli');
});

test('petak tidak saling menempel', () => {
  r.LAYOUT.forEach(([c, row, n], i) => r.LAYOUT.slice(i + 1).forEach(([c2, r2, n2]) => {
    const gap = Math.max(c2 - (c + n), c - (c2 + n2), r2 - (row + n), row - (r2 + n2));
    assert(gap >= 1, `petak ${i} menempel`);
  }));
});

test('pasar buka pagi, jasa antar tiba sejam kemudian', () => {
  const s = r.newState();
  assert(r.buyMarket(s, 'teh', 10));
  assert.equal(s.stock.teh, 10);
  s.time = 16 * 60;
  assert(!r.buyMarket(s, 'teh', 10), 'pasar sudah tutup');
  assert(r.orderDelivery(s, 'gula', 10));
  r.tick(s, r.DELIVERY_MINUTES - 1);
  assert.equal(s.stock.gula, 0);
  assert(r.tick(s, 1).some(e => e.kind === 'delivery'));
  assert.equal(s.stock.gula, 10);
});

test('malam berjalan: jual, stok habis, tutup, ganti hari', () => {
  const s = r.newState();
  r.build(s, 0, 'esteh');
  r.finishWork(s);
  s.stock.teh = 5;
  s.stock.cilok = 10;
  s.time = r.OPEN;
  const events = r.tick(s, 1000, () => 0);
  const close = events.find(e => e.kind === 'close');
  assert.equal(close.sold, 5);
  assert(close.soldOut > 0);
  assert.equal(close.revenue, 5 * 4000);
  assert.deepEqual(close.spoiled.map(x => [x.item, x.qty]), [['cilok', 3]], 'cilok basi 30%');
  assert.equal(s.stock.teh, 0);
  assert.equal(s.day, 2);
  assert.equal(s.time, r.MORNING);
});

test('save: utuh, rusak, dan versi lama', () => {
  const s = r.newState();
  r.build(s, 0, 'cilok');
  r.finishWork(s);
  assert.deepEqual(r.load(JSON.stringify(s)), s);
  for (const bad of [null, 'x', '{}', JSON.stringify({ ...s, stalls: [1] })]) assert.deepEqual(r.load(bad), rules.newState());
  const old = r.load(JSON.stringify({ money: 1000, day: 4, stalls: [{ type: 'esteh' }, null] }));
  assert.equal(old.money, 51000);
  assert.equal(old.day, 4);
});

test('laporan malam: sebab batal beli, uang hari itu, dan saran', () => {
  const s = r.newState();
  r.build(s, 0, 'esteh');
  r.finishWork(s);
  r.buyMarket(s, 'teh', 5);
  s.time = r.OPEN;
  const close = r.tick(s, 1000, () => 0).find(e => e.kind === 'close');
  assert.equal(close.money.invest, 50000);
  assert.equal(close.money.supplies, 5 * r.marketPrice('teh', 1));
  assert.equal(close.money.end, s.money);
  assert.equal(close.money.rewards, 0);
  assert.equal(close.rows[0].soldOut, close.soldOut);
  assert.equal(close.hours.reduce((a, b) => a + b), close.visitors);
  assert.match(close.tips[0], /habis/);
  assert.equal(s.today.start, s.money);
  assert.equal(s.last.sold, 5);

  const run = price => {
    const t = r.newState();
    r.build(t, 0, 'esteh');
    r.finishWork(t);
    t.stock.teh = 500;
    t.stalls[0].price = price;
    t.time = r.OPEN;
    return r.tick(t, 1000, () => 0.9).find(e => e.kind === 'close');
  };
  assert.equal(run(4000).pricey, 0, 'harga wajar tidak dicatat kemahalan');
  assert(run(4000).browsing > 0);
  const high = run(5000);
  assert(high.pricey > 0);
  assert.match(high.tips[0], /di atas wajar/);
});

test('antrean, peningkatan, kurir kilat, jumlah bebas', () => {
  const s = r.newState();
  r.build(s, 0, 'esteh');
  r.finishWork(s);
  const before = r.serveTime(s.stalls[0]);
  s.money = 1e6;
  assert(r.upgrade(s, 0));
  r.finishWork(s);
  assert.equal(s.stalls[0].price, 4500, 'harga ikut naik');
  assert(r.serveTime(s.stalls[0]) < before);
  assert(r.upgrade(s, 0));
  r.finishWork(s);
  assert.equal(r.servers(s.stalls[0]), 2);
  assert.equal(r.stallName(s.stalls[0]), 'Es Teh Lemon');

  // Pelayan sibuk lama: pembeli tidak mau menunggu.
  const t = r.newState();
  r.build(t, 0, 'esteh');
  r.finishWork(t);
  t.stock.teh = 99;
  t.lines = { 0: [r.OPEN + 500] };
  t.time = r.OPEN;
  const events = r.tick(t, 30, () => 0).filter(e => e.kind === 'visit');
  assert(events.length && events.every(e => e.reason === 'antre'));
  assert.equal(t.night.queued, events.length);

  const u = r.newState();
  u.money = 1e6;
  assert(!r.orderDelivery(u, 'teh', 0));
  assert(!r.orderDelivery(u, 'teh', 2.5));
  assert(!r.buyMarket(u, 'teh', -5));
  assert(r.buyMarket(u, 'teh', 17));
  assert.equal(u.stock.teh, 17);
  assert(r.orderDelivery(u, 'gula', 7, true));
  assert.equal(u.money, 1e6 - 17 * r.marketPrice('teh', 1) - r.deliveryPrice('gula', 1, 7, true));
  assert(r.deliveryPrice('gula', 1, 7, true) > r.deliveryPrice('gula', 1, 7));
  r.tick(u, r.EXPRESS_MINUTES);
  assert.equal(u.stock.gula, 7);
});

test('fasilitas, biaya harian, dan koperasi', () => {
  const s = r.newState();
  s.money = 1e6;
  assert(r.build(s, 0, 'toilet'));
  r.finishWork(s);
  assert(r.upgrade(s, 0), 'fasilitas juga bisa ditingkatkan');
  r.finishWork(s);
  assert.equal(r.bills(s), 2000 + 8000);
  s.money = 0;
  s.time = r.OPEN;
  r.tick(s, 1000, () => 0);
  assert.equal(s.debt, 11000, 'tagihan tak terbayar jadi utang');
  assert(!r.borrow(s), 'masih punya utang');
  s.debt = 0;
  assert(r.borrow(s));
  assert(r.repay(s));
  assert.equal(s.debt, 20000);
});

test('acara diumumkan lalu memberi bonus kalau siap', () => {
  assert.equal(r.eventOn(5), null);
  assert.equal(r.eventOn(6).id, 'dangdut');
  assert.equal(r.upcoming(3).ahead, 3);
  assert.equal(r.eventOn(20).id, 'liburan');
  const s = r.newState();
  s.money = 5e6;
  Object.assign(s, { day: 47, izin: 60 }); // 17 Agustus
  r.build(s, 1, 'panggung');
  r.finishWork(s);
  r.build(s, 0, 'toilet');
  r.finishWork(s);
  r.build(s, 2, 'esteh');
  r.finishWork(s);
  s.stock.teh = 200;
  s.time = r.OPEN;
  const close = r.tick(s, 1000, () => 0.3).find(e => e.kind === 'close');
  assert(close.agenda.won);
  assert.equal(close.money.rewards >= close.agenda.reward, true);
});

test('kejadian mendadak bisa dijawab atau kedaluwarsa', () => {
  const s = r.newState();
  s.incident = { type: 'anak', until: s.time + 60 };
  assert.equal(r.resolve(s, 'umumkan'), null, 'belum punya pos informasi');
  assert(r.resolve(s, 'cari'));
  assert.equal(s.incident, null);
  s.incident = { type: 'hujan', until: s.time + 1 };
  assert(r.tick(s, 1).some(e => e.kind === 'expired'));
});

test('pindah kota: cabang tetap menyetor, resep terbawa, save lama diperluas', () => {
  const s = r.newState();
  assert(!r.moveCity(s));
  s.money = 2e8;
  s.rep = 5;
  assert(!r.moveCity(s), 'semua komplek harus dibuka dulu');
  s.blocks.fill(true, 0, 4);
  s.profits = [100000, 200000];
  s.recipes = { gulali: 2 };
  assert(r.moveCity(s));
  assert.equal(s.city, 1);
  assert.equal(s.money, 20000000);
  assert.equal(s.branches[0].income, 60000);
  r.build(s, 0, 'gulali');
  r.finishWork(s);
  assert.equal(s.stalls[0].level, 2);
  assert(r.upgradeBranch(s, 0));
  assert.equal(s.branches[0].income, 75000);
  s.time = r.OPEN;
  const close = r.tick(s, 1000, () => 0).find(e => e.kind === 'close');
  const cap = Math.round(Math.max(0, close.revenue - close.cost) * r.INCOME_SHARE);
  assert.equal(close.money.branches, Math.min(75000, cap));
  assert.deepEqual(r.load(JSON.stringify(s)).branches, s.branches);
  const old = r.newState();
  old.stalls = old.stalls.slice(0, 24);
  assert.equal(r.load(JSON.stringify(old)).stalls.length, r.PLOTS);
});

test('riwayat penjualan tercatat, bertahan di save, dan data rusak dibuang', () => {
  const s = r.newState();
  r.build(s, 0, 'esteh');
  r.finishWork(s);
  s.stock.teh = 5;
  for (let day = 0; day < 2; day++) {
    s.time = r.OPEN;
    r.tick(s, 1000, () => 0);
  }
  assert.deepEqual(s.history.map(d => d.day), [1, 2]);
  assert.equal(s.history[0].items.esteh.sold, 5);
  assert(s.history[0].tips.length && s.history[0].items.esteh.soldOut > 0);
  assert(Array.isArray(s.history[0].spoiled) && Number.isInteger(s.history[0].browsing));
  assert.deepEqual(r.load(JSON.stringify(s)).history, s.history);
  const old = structuredClone(s);
  delete old.history[0].spoiled;
  delete old.history[0].browsing;
  const loaded = r.load(JSON.stringify(old)).history[0];
  assert(!('spoiled' in loaded) && !('browsing' in loaded));
  // Simpanan lama yang riwayatnya panjang: dipotong, tetapi malam terbaiknya tetap jadi rekor.
  const long = structuredClone(s);
  long.history = Array.from({ length: 90 }, (_, n) => ({ ...s.history[0], day: n + 1, sold: n ? 5 : 1200, revenue: n ? 20000 : 2e8 }));
  delete long.rekor;
  const cut = r.load(JSON.stringify(long));
  assert.deepEqual(cut.history.map(d => d.day), Array.from({ length: r.HISTORY_DAYS }, (_, n) => 81 + n));
  assert.deepEqual(cut.rekor, { sold: 1200, revenue: 2e8 });
  assert.deepEqual(r.load(JSON.stringify(cut)), cut);
  cut.rank = 7;
  assert(r.claimAwards(cut).some(a => a.id === 'sold1000'), 'pencapaian dari malam yang sudah terpotong');
  s.history.push({ day: 'x' });
  assert.equal(r.load(JSON.stringify(s)).history.length, 2);
});

test('membangun dan meningkatkan butuh waktu', () => {
  const s = r.newState();
  s.money = 1e6;
  r.build(s, 0, 'esteh');
  s.stock.teh = 50;
  s.time = r.OPEN;
  assert.equal(r.tick(s, 30, () => 0).filter(e => e.kind === 'visit').length, 0, 'belum jadi, belum jualan');
  assert(!r.upgrade(s, 0), 'tidak bisa ditingkatkan saat dibangun');
  const done = r.tick(s, 30, () => 0).find(e => e.kind === 'built');
  assert(done && !done.upgraded && !s.stalls[0].work);
  assert(r.upgrade(s, 0));
  assert.equal(s.stalls[0].level, 1);
  assert.deepEqual(r.load(JSON.stringify(s)).stalls[0], s.stalls[0]);
  assert(r.tick(s, r.upgradeTime(s.stalls[0]), () => 0).some(e => e.kind === 'built' && e.upgraded));
  assert.equal(s.stalls[0].level, 2);
});

// ---------- sistem pengelolaan ----------
const dayOfStalls = (types, patch = {}) => {
  const s = r.newState();
  s.money = 1e9;
  s.blocks = s.blocks.map(() => true);
  types.forEach(type => {
    const i = s.stalls.findIndex((st, n) => !st && s.blocks[r.blockOf(n)] && r.spotFor(s, n, type));
    assert(r.build(s, i, type), type);
    r.finishWork(s); // tukang terbatas
  });
  r.finishWork(s);
  Object.keys(s.stock).forEach(k => { s.stock[k] = 999; });
  s.today.start = s.money;
  s.today.invest = 0;
  return Object.assign(s, patch);
};
const night = (s, random = () => 0.9) => {
  s.time = r.OPEN;
  return r.tick(s, 1000, random).find(e => e.kind === 'close');
};

test('tiap jualan dan fasilitas punya petak, bahan, dan kios', () => {
  Object.entries(r.GOODS).forEach(([type, g]) => {
    assert(r.LAYOUT.some(([, , n]) => g.size <= n), type);
    if (!g.facility) assert(r.ITEMS[g.item] && r.VENDORS[r.ITEMS[g.item].vendor], type);
  });
  assert.equal(r.PLOTS, r.BLOCKS.length * r.BLOCK_SIZE);
  r.CITIES.forEach(c => assert(c.blocks <= r.BLOCKS.length));
});

test('kelaikan wahana turun, bisa diservis, dan yang diabaikan bisa disegel', () => {
  const s = dayOfStalls(['korakora']);
  const i = s.stalls.findIndex(Boolean);
  night(s);
  assert.equal(s.stalls[i].kondisi, 91);
  assert(r.care(s, i));
  assert.equal(s.stalls[i].kondisi, 100);
  assert(!r.care(s, i), 'sudah prima');
  s.stalls[i].kondisi = 20;
  const close = night(s, () => 0);
  assert.equal(s.stalls[i].kondisi, 0);
  assert(close.notes.some(t => /disegel/.test(t)));
  assert.equal(night(s).visitors, 0, 'wahana disegel tidak menerima penumpang');
});

test('lapak kotor menimbulkan keracunan, posko mengurangi akibatnya', () => {
  const run = extra => {
    const s = dayOfStalls(['bakso', ...extra]);
    s.stalls.find(st => st?.type === 'bakso').kondisi = 10;
    const close = night(s);
    assert(close.notes.some(t => /sakit perut/.test(t)));
    return s;
  };
  assert(run([]).rep < run(['posko']).rep);
  const clean = dayOfStalls(['bakso']);
  assert(!night(clean, () => 0.5).notes.length);
});

test('izin habis memanggil Satpol PP, dan bisa diperpanjang', () => {
  const s = dayOfStalls(['esteh'], { day: 11 });
  assert.equal(r.permitDays(s), 0);
  s.time = r.OPEN;
  const events = r.tick(s, 181, () => 0.9);
  assert(events.some(e => e.kind === 'incident' && e.type === 'razia'));
  assert(r.resolve(s, 'urus'));
  assert.equal(r.permitDays(s), r.IZIN_DAYS);
  assert(r.renewPermit(s));
  assert.equal(r.permitDays(s), 2 * r.IZIN_DAYS);
});

test('parkir dan bank sampah jadi pendapatan lain, bukan hadiah', () => {
  const s = dayOfStalls(['esteh', 'banksampah'], { parking: true, tarif: 'mahal' });
  const close = night(s);
  assert.equal(close.money.other, Math.round(close.visitors * 0.4) * r.PARKIR.mahal + close.sold * 150);
  assert.equal(close.money.rewards, close.mission?.reward ?? 0);
});

test('kebijakan menambah biaya, libur memulihkan tenaga tanpa pengunjung', () => {
  const s = dayOfStalls(['esteh']);
  const base = r.bills(s);
  assert(r.togglePolicy(s, 'shift') && r.togglePolicy(s, 'kas'));
  assert.equal(r.bills(s), base + 8000 + 20000);
  assert(!r.togglePolicy(s, 'ngawur'));
  s.lelah = 90;
  assert(r.rest(s));
  const close = night(s);
  assert.equal(close.visitors, 0);
  assert.equal(s.lelah, 30);
  assert.equal(s.libur, false);
});

test('faktor pengunjung: tanggal tua, kotor, warga, listrik; letak dan antrean', () => {
  const names = s => r.factors(s).map(f => f.name);
  assert(names(dayOfStalls(['esteh'], { day: 25 })).includes('Tanggal tua'));
  const s = dayOfStalls(['esteh'], { bersih: 20, warga: 10 });
  assert(names(s).includes('Pasar kotor') && names(s).includes('Warga protes'));
  const big = dayOfStalls(Array(6).fill('bianglala'), {});
  big.blocks = big.blocks.map((_, b) => b === 0);
  assert(r.overload(big));
  assert(r.pull(s, s.stalls.findIndex(Boolean)) > 1, 'blok dekat gerbang');
  assert.equal(r.patience(dayOfStalls(['lesehan'])), r.PATIENCE + 15);
});

test('save menyimpan kondisi baru; save 8 blok tanpa kondisi dilengkapi', () => {
  const s = dayOfStalls(['bakso', 'korakora'], { warga: 41, bersih: 55, lelah: 12, tarif: 'mahal', day: 4, izin: 9 });
  s.policy.qris = true;
  assert.deepEqual(r.load(JSON.stringify(s)), s);
  const old = r.newState();
  old.day = 40;
  delete old.land;
  old.stalls = Array(48).fill(null);
  old.stalls[0] = { type: 'esteh', level: 1, price: 4000 };
  ['bersih', 'warga', 'lelah', 'izin', 'policy', 'tarif', 'libur'].forEach(k => delete old[k]);
  const loaded = r.load(JSON.stringify(old));
  assert.equal(loaded.stalls.length, r.PLOTS);
  assert.equal(loaded.stalls[0].kondisi, 100);
  assert.equal(r.permitDays(loaded), r.IZIN_DAYS);
});

// Jangan sampai pemain baru dihukum: seminggu pertama tanpa mengurus apa pun tetap untung.
test('keseimbangan awal: tujuh malam es teh tidak memicu hukuman', () => {
  const s = r.newState();
  r.build(s, 0, 'esteh');
  r.finishWork(s);
  let random = 0.37;
  const next = () => (random = (random * 9301 + 0.49297) % 1);
  for (let day = 0; day < 7; day++) {
    s.stock.teh = 100;
    const close = night(s, next);
    assert.deepEqual(close.notes.filter(t => !t.startsWith('Selera')), []); // kabar selera bukan hukuman
  }
  assert(s.money > 250000 && s.warga >= 70 && s.rep >= 3);
});

test('jadwal acara lama tidak bergeser oleh acara baru', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(n => r.EVENTS[n - 1].id), ['agustus', 'dangdut', 'saingan', 'lebaran', 'tahunbaru', 'liburan', 'kuliner']);
  assert.equal(r.eventOn(24).id, 'kuliner');
});

test('karyawan: rekrut, tugaskan, upah, lelah, dan bertahan di save', () => {
  const s = dayOfStalls(['esteh', 'korakora']);
  const [a, b] = r.candidates(s.day);
  assert.deepEqual(r.candidates(s.day), r.candidates(s.day));
  assert(r.hire(s, a.id));
  assert(!r.hire(s, a.id), 'tidak bisa dua kali');
  assert(!r.hire(s, 'ngawur'));
  const tea = s.stalls.findIndex(st => st?.type === 'esteh');
  assert(!r.assign(s, a.id, tea + 1) || s.stalls[tea + 1], 'petak kosong ditolak');
  assert(r.assign(s, a.id, tea));
  assert(r.hire(s, b.id) && r.assign(s, b.id, tea));
  assert.equal(s.staff.filter(p => p.plot === tea).length, 1, 'satu karyawan per lapak');
  assert.equal(r.bills(s) - r.bills({ ...s, staff: [] }), a.wage + b.wage);
  night(s);
  assert.equal(s.staff[1].stamina, 88);
  assert.deepEqual(r.load(JSON.stringify(s)).staff, s.staff);
  assert(r.demolish(s, tea));
  assert.equal(s.staff[1].plot, null);
  assert(r.dismiss(s, a.id));
  assert.equal(s.staff.length, 1);
});

test('blok sesak membuat pembeli terjebak; lorong searah menambah daya tampung', () => {
  const s = dayOfStalls(['esteh'], { city: 0 });
  const cap = r.blockCapacity(s);
  s.traffic = { 0: Array(cap).fill(r.OPEN) };
  s.queue = 3;
  s.time = r.OPEN;
  r.tick(s, 10, () => 0);
  assert(r.crowded(s, 0) && s.night.sesak > 0);
  assert(r.togglePolicy(s, 'searah'));
  assert.equal(r.blockCapacity(s), Math.round(cap * 1.5));
});

test('bising lebih terasa di blok dekat kampung', () => {
  const near = r.newState(), far = r.newState();
  near.stalls[0] = { type: 'panggung' };
  far.stalls[10 * r.BLOCK_SIZE] = { type: 'panggung' };
  assert(r.noiseOf(near) > r.noiseOf(far));
});

test('karyawan lelah pulih sendiri dan hanya diberi tahu sekali', () => {
  const s = dayOfStalls(['esteh']);
  const [a] = r.candidates(s.day);
  assert(r.hire(s, a.id) && r.assign(s, a.id, s.stalls.findIndex(Boolean)));
  s.staff[0].stamina = 35;
  assert(night(s).notes.some(t => /kelelahan/.test(t)));
  assert.equal(s.staff[0].stamina, 23);
  assert(!night(s).notes.some(t => /kelelahan/.test(t)));
  assert.equal(s.staff[0].stamina, 63);
});

test('modal bawaan ke kota baru dibatasi', () => {
  const s = r.newState();
  s.money = 1e9;
  assert.equal(r.carryOver(s), 20000000);
});

test('akhir permainan: tiga warisan, Festival Akbar, lalu tamat yang tersimpan', () => {
  const s = dayOfStalls(Object.keys(r.GOODS).filter(t => !r.GOODS[t].facility && r.GOODS[t].city === undefined && r.sold({ city: r.CITIES.length - 1 }, t)).concat('sampah'), { city: r.CITIES.length - 1, rep: 5, warga: 60, money: 1e11 });
  // Jualan khas kota terakhir ditaruh langsung: pembantu di atas membangun sebelum kotanya diganti.
  Object.keys(r.GOODS).filter(t => r.GOODS[t].city === r.CITIES.length - 1).forEach((type, n) => { s.stalls[r.BLOCK_SIZE * 3 + n] = { type, level: 1, price: r.GOODS[type].fair, kondisi: 100, c: 1 + n * 4, r: 1 }; s.stock[r.GOODS[type].item] = 999; });
  assert(!r.fundLegacy(s), 'warga belum 70');
  s.warga = 90;
  for (let d = 1; d <= 4; d++) {
    s.day = d;
    r.candidates(d).forEach(c => r.hire(s, c.id));
  }
  s.day = 2;
  assert(!r.startFestival(s), 'belum ada warisan');
  const money = s.money;
  assert(r.fundLegacy(s) && r.fundLegacy(s) && r.fundLegacy(s));
  assert.equal(money - s.money, r.LEGACY.reduce((a, x) => a + x.cost, 0));
  assert(!r.fundLegacy(s), 'sudah lengkap');
  assert(r.startFestival(s));
  assert(!r.rest(s), 'tidak bisa libur di malam festival');
  assert(r.factors(s).some(f => f.name === 'Festival Akbar'));
  const close = night(s, () => 0.5);
  assert(close.ending.score > 0 && close.ending.title);
  assert.equal(s.festival, false);
  assert.deepEqual(r.load(JSON.stringify(s)).ending, s.ending);
  assert.equal(night(s).ending, null);
});

test('warisan hanya bisa dibangun di kota terakhir', () => {
  const s = dayOfStalls(['esteh'], { warga: 90, money: 9e9 });
  assert(!r.fundLegacy(s));
});

test('progres offline: 1 jam nyata = 1 hari pasar, di bawah, tepat, dan di atas batas 4 jam', () => {
  const HOUR = 3600 * 1000, away = ms => r.catchUp(dayOfStalls(['esteh']), r.awayMinutes(ms), () => 0);
  const below = away(2 * HOUR);
  assert.deepEqual([below.reports.length, below.capped], [2, false]);
  const exact = away(r.AWAY_HOURS * HOUR);
  assert.deepEqual([exact.minutes, exact.reports.length, exact.capped], [r.AWAY_MAX, 4, false]);
  const over = away(24 * HOUR);
  assert.deepEqual([over.minutes, over.reports.length, over.capped], [r.AWAY_MAX, 4, true]);
});

test('progres offline: waktu nol, mundur, atau rusak tidak mengubah apa pun', () => {
  for (const ms of [0, -5 * 3600 * 1000, NaN]) {
    const s = dayOfStalls(['esteh']), before = JSON.stringify(s);
    const away = r.catchUp(s, r.awayMinutes(ms));
    assert.deepEqual([away.minutes, away.money, away.capped], [0, 0, false]);
    assert.equal(JSON.stringify(s), before);
  }
});

test('jam perangkat dimajukan tidak menambah waktu offline: yang dipakai jam server', async () => {
  const real = globalThis.fetch, server = Date.now() - 8 * 3600 * 1000;
  globalThis.fetch = async () => new Response('{}', { headers: { date: new Date(server).toUTCString() } });
  try {
    await store.api('/save');
    assert(Math.abs(store.now() - server) < 2000);
  } finally { globalThis.fetch = real; store.skew = 0; }
});

test('progres offline: tanpa kejadian mendadak, lewat tutup lanjut ke pagi', () => {
  const t = dayOfStalls(['esteh'], { day: 11 }); // izin habis: razia biasanya muncul jam 20.00
  t.time = 19 * 60;
  const night = r.catchUp(t, 8 * 60, () => 0);
  assert.equal(night.reports.length, 1);
  assert.equal(t.day, 12);
  assert.equal(t.time, r.MORNING + 4 * 60, 'sisa 4 jam setelah tutup berjalan di pagi berikutnya');
  assert.equal(t.incident, null);
  assert(night.sold > 0 && night.revenue > 0);
  assert.equal(night.money > 0, true);
  assert.equal(r.catchUp(t, -5).minutes, 0);
});

test('langganan jasa antar: durasi menumpuk dan stok dibeli otomatis hanya saat aktif', () => {
  const s = dayOfStalls(['esteh'], { day: 3, money: 1e6, izin: 99 });
  s.stock.teh = 0;
  assert(r.subscribe(s, 'hari') && r.subscriptionDays(s) === 1);
  assert(r.subscribe(s, 'minggu'));
  assert.equal(r.subscriptionDays(s), 8);
  assert(!r.subscribe(s, 'ngawur'));
  s.time = r.OPEN;
  const away = r.catchUp(s, 120, () => 0);
  assert(away.bought.qty > 0 && away.sold > 0, 'kurir datang lalu lapak jualan');
  assert.equal(r.load(JSON.stringify(s)).antar, s.antar);

  const t = dayOfStalls(['esteh'], { day: 3 });
  t.stock.teh = 0;
  t.time = r.OPEN;
  assert.equal(r.catchUp(t, 120, () => 0).bought.qty, 0, 'tanpa langganan tidak membeli');
  t.antar = 2; // sudah lewat
  assert.equal(r.catchUp(t, 60, () => 0).bought.qty, 0);

  const poor = dayOfStalls(['esteh'], { day: 3, money: 4000, antar: 9 });
  poor.stock.teh = 0;
  r.catchUp(poor, 60, () => 0);
  assert(poor.money >= 0, 'tidak pernah membeli melebihi uang');
});

test('antrean: waktu layanan turun karena level dan karyawan, bantuan dadakan berlaku sejam', () => {
  const s = dayOfStalls(['nasgor']);
  const i = s.stalls.findIndex(Boolean);
  const base = r.serveMinutes(s, i);
  assert(r.serveMinutes(s, i, { ...s.stalls[i], level: 2 }) < base);
  s.staff = [{ id: 'x', name: 'Uji', trait: 'cepat', skill: 3, wage: 1, stamina: 100, plot: i }];
  assert(r.serveMinutes(s, i) < base);
  s.staff = [];
  s.time = r.OPEN;
  s.lines = { [i]: [r.OPEN + 3 * base] };
  assert.deepEqual(r.queueInfo(s, i), { each: base, servers: 1, perHour: Math.round(60 / base), wait: 3 * base, people: 3 });
  s.incident = { type: 'antrean', until: s.time + 60 };
  assert(r.resolve(s, 'bantuan'));
  assert(r.serveMinutes(s, i) < base);
  assert.deepEqual(r.load(JSON.stringify(s)).help, s.help);
  s.time += 61;
  assert.equal(r.serveMinutes(s, i), base);
  assert(!r.INCIDENTS.antrean.when(r.newState()));
});

test('lapak kecil tetap untung walau dikirim kilat', () => {
  for (const type of ['esteh', 'gulali', 'cilok', 'jagung']) {
    const g = r.GOODS[type];
    assert(r.deliveryPrice(g.item, 1, 20, true) < g.fair * 20, type);
  }
});

test('daftar belanja mengikuti ramalan, nilai jual mengikuti harga lapak', () => {
  const s = r.newState();
  assert.deepEqual(r.shoppingList(s), []);
  s.stalls[0] = { type: 'esteh', level: 1, price: 4000, kondisi: 100 };
  const [buy] = r.shoppingList(s);
  assert(buy.item === 'teh' && buy.qty >= r.forecast(s).expected);
  s.stock.teh = 999;
  assert.deepEqual(r.shoppingList(s), []);
  assert.equal(r.saleValue(s, 'teh', 5), 20000);
  assert.equal(r.saleValue(s, 'gula', 5), null);
});

test('Balai membatasi level dan jenis bangunan, tukang membatasi pekerjaan', () => {
  const s = rules.newState();
  s.money = 1e9;
  assert(!rules.build(s, 3, 'bianglala'), 'terkunci di Balai 1');
  assert(rules.build(s, 0, 'esteh') && rules.build(s, 2, 'gulali'));
  assert(!rules.build(s, 4, 'cilok'), 'dua tukang sedang sibuk');
  rules.finishWork(s);
  assert(!rules.upgrade(s, 0), 'Lv2 perlu Balai 2');
  assert(rules.upgradeBalai(s));
  rules.finishWork(s);
  assert.equal(s.balai, 2);
  assert(rules.upgrade(s, 0));
  assert(!rules.upgradeBalai(s), 'Balai 3 perlu pangkat 2');
  s.coins = 100;
  assert(rules.rush(s, 0));
  assert.equal(s.stalls[0].level, 2);
});

test('pekerjaan panjang tidak selesai hanya karena malam berganti', () => {
  const s = r.newState();
  s.stalls[0] = { type: 'esteh', level: 6, price: 8000, kondisi: 100, work: 5000, total: 5000, next: 7 };
  s.time = r.CLOSE - 1;
  r.tick(s, 1);
  assert.equal(s.stalls[0].work, 5000 - 1 - 420);
});

test('EXP berhenti di batas pangkat dan naik lewat ujian', () => {
  const s = r.newState();
  r.gainXp(s, 1e9);
  assert.equal(r.levelOf(s), 10);
  assert.equal(s.coins, 20, 'koin di level 5 dan 10');
  s.money = 1e6;
  assert(r.takeExam(s));
  assert.equal(r.gradeExam(s, { sold: 10, visitors: 10, soldOut: 0, pricey: 0, queued: 0 }).passed, false);
  assert.equal(r.examBlock(s), 'Coba lagi mulai hari ke-4');
  s.day = 4;
  assert(r.takeExam(s));
  assert(r.gradeExam(s, { sold: 45, visitors: 46, soldOut: 1, pricey: 0, queued: 0 }).passed);
  assert.equal(s.rank, 2);
  assert(r.xpFor(100) > r.xpFor(10) * 500);
  assert.equal(r.xpFor(1), 0);
});

test('fitur unik bangunan aktif di level 5 dan 10', () => {
  const at = level => ({ type: 'esteh', level });
  assert.equal(r.servers(at(5)), 2);
  assert.equal(r.servers(at(10)), 5);
  assert.equal(r.fairPrice(at(5)), Math.round(4000 * r.FAIR_BY_LEVEL[4] * 1.12));
  assert.equal(Object.keys(r.PERKS).sort().join(), Object.keys(r.GOODS).sort().join());
});

test('simpanan lama tidak kehilangan apa pun', () => {
  const old = rules.newState();
  for (const key of ['xp', 'rank', 'coins', 'balai', 'balaiWork', 'builders']) delete old[key];
  delete old.land;
  old.stalls = Array(72).fill(null);
  old.stalls[0] = { type: 'esteh', level: 3, price: 6000 };
  const s = rules.load(JSON.stringify(old));
  assert.equal(s.stalls[0].level, 3);
  assert.equal(s.balai, 3);
  assert.equal(s.rank, 2);
  assert.equal(rules.levelOf(s), 10);
  assert.deepEqual(rules.load(JSON.stringify(s)), s, 'muat ulang tidak mengubah apa pun');
});

test('event pasar diumumkan dari nomor hari dan mengubah harga', () => {
  const days = Array.from({ length: 400 }, (_, i) => i + 1);
  const seen = new Set(days.map(d => r.marketEventOn(d)?.id).filter(Boolean));
  assert.equal(seen.size, r.MARKET_EVENTS.length);
  assert(days.filter(d => !r.marketEventOn(d)).length > 200, 'tidak setiap hari ada event');
});

test('Malam Ujian menunggu pemain: tidak dinilai saat game ditutup', () => {
  const s = r.newState();
  r.gainXp(s, 1e9);
  s.money = 1e6;
  assert(r.takeExam(s));
  s.time = r.CLOSE - 1;
  r.tick(s, 1, Math.random, true);
  assert(s.exam && s.rank === 1 && !s.examAfter);
});

test('saran harga ramai menaikkan peluang beli tanpa diminta balik ke harga wajar', () => {
  const s = r.newState();
  s.stalls[0] = { type: 'esteh', level: 1, price: 4000, kondisi: 100 };
  const [tip] = r.browserTips(s);
  assert(tip.crowd.price < 4000 && tip.crowd.buyers > tip.now.buyers);
  assert(r.applyCrowdPrices(s));
  assert.equal(s.stalls[0].price, tip.crowd.price);
  assert.deepEqual(r.browserTips(s), []);
  assert.deepEqual(r.priceTips(s), []);
});

test('lahan bebas: tidak menimpa, tidak menutup depan, pintu, atau jalan', () => {
  const s = r.newState();
  s.stalls[0] = { type: 'esteh', level: 1, price: 4000, c: 1, r: 1 };
  const block = (c, row, type = 'gulali') => r.placeBlock(s, 0, type, c, row);
  assert.equal(block(8, 3), '');
  assert.match(block(2, 2), /Menimpa/);
  assert.match(block(1, 3), /depan/, 'menutup antrean esteh');
  assert.match(block(5, r.BH - 2), /Keluar/);
  assert.match(r.placeBlock(s, 2, 'gulali', 3, 0), /pintu/);
  assert.match(block(r.BW - 1, 1), /Keluar/);
  // Dinding penuh selebar komplek menutup jalan ke bangunan di atasnya.
  [0, 3, 6, 9, 12, 15].forEach((c, n) => { s.stalls[n + 1] = { type: 'nasgor', level: 1, price: 18000, c, r: 4 }; });
  assert.match(r.placeBlock(s, 0, 'gulali', r.BW - 2, 4), /jalan|depan/);
  assert(!r.build(s, 9, 'gulali', { c: 1, r: 1 }), 'build menolak posisi buruk');
});

test('pindah bangunan hanya siang hari ke tempat yang sah', () => {
  const s = r.newState();
  s.stalls[0] = { type: 'esteh', level: 1, price: 4000, c: 1, r: 1 };
  assert(r.moveStall(s, 0, 2, 1), 'boleh menimpa posisinya sendiri');
  assert(!r.moveStall(s, 0, r.BW - 1, 1));
  s.time = r.OPEN;
  assert(!r.moveStall(s, 0, 5, 1));
});

test('pindah komplek: bayar, pakai tukang, dan semua yang menunjuk petak ikut', () => {
  const s = r.newState();
  s.money = 1e6;
  s.blocks[1] = true;
  s.stalls[0] = { type: 'esteh', level: 2, price: 4500, kondisi: 80, c: 1, r: 1 };
  s.stalls[1] = { type: 'sampah', level: 1, price: 0, c: 5, r: 1, job: { plot: 0, type: 'esteh', trip: 2, walk: 1, work: 3 } };
  s.staff = [{ id: 'a', name: 'Sari', trait: 'cepat', skill: 1, xp: 0, wage: 12000, stamina: 100, plot: 0 }];
  const to = r.BLOCK_SIZE, cost = r.moveCost(s.stalls[0]);
  assert.equal(cost, r.GOODS.esteh.build * 2 * 0.1);
  assert(!r.moveStall(s, 0, 1, 1, 2), 'komplek belum dibuka');
  s.builders = 0;
  assert(!r.moveStall(s, 0, 1, 1, 1), 'tanpa tukang');
  s.builders = 2;
  s.money = cost - 1;
  assert(!r.moveStall(s, 0, 1, 1, 1), 'uang kurang');
  assert.equal(s.stalls[0].c, 1);
  s.money = 1e6;
  assert(r.moveStall(s, 0, 1, 1, 1));
  assert.equal(s.money, 1e6 - cost);
  assert.equal(s.stalls[0], null);
  assert.deepEqual([s.stalls[to].level, s.stalls[to].price, s.stalls[to].kondisi, s.stalls[to].work], [2, 4500, 80, r.MOVE_MINUTES]);
  assert.equal(s.staff[0].plot, to);
  assert(!s.stalls[1].job);
  const saved = rules.load(JSON.stringify(s));
  assert(saved.stalls[to].pindah);
  assert.equal(saved.staff[0].plot, to);
  const [done] = r.finishWork(s);
  assert(done.moved && !done.upgraded);
  assert.deepEqual([s.stalls[to].level, s.stalls[to].price, 'pindah' in s.stalls[to], 'work' in s.stalls[to]], [2, 4500, false, false]);
});

test('perbandingan pindah hanya memuat yang berubah', () => {
  const s = r.newState();
  s.blocks.fill(true);
  s.stalls[0] = { type: 'esteh', level: 1, price: 4000, c: 1, r: 1 };
  assert.deepEqual(r.moveEffects(s, 0, 0), []);
  assert.deepEqual(r.moveEffects(s, 0, 4), [['Daya tarik pembeli', '115%', '100%']]);
});

test('putar: ruang antre ikut arah muka, gratis, dan tersimpan', () => {
  const s = r.newState();
  s.stalls[0] = { type: 'esteh', level: 1, price: 4000, kondisi: 100, c: 0, r: 1 };
  assert(r.placeBlock(s, 0, 'esteh', 0, 1, 0, 3), 'muka kiri di tepi kiri komplek');
  assert(r.placeBlock(s, 0, 'komidi', 5, 1, 0, 1), 'wahana tidak bisa diputar');
  const money = s.money;
  assert(r.rotateStall(s, 0));
  assert.equal(s.stalls[0].dir, 1);
  assert.equal(s.money, money);
  assert(r.placeBlock(s, 0, 'gulali', 2, 1), 'ubin di depan muka kanan harus kosong');
  assert.equal(r.placeBlock(s, 0, 'gulali', 0, 3), '', 'ubin di bawah kini bebas');
  assert.equal(rules.load(JSON.stringify(s)).stalls[0].dir, 1);
  assert(r.rotateStall(s, 0) && r.rotateStall(s, 0), 'arah yang tidak muat dilewati');
  assert(!('dir' in s.stalls[0]), 'kembali ke bawaan tidak meninggalkan field');
  s.time = r.OPEN;
  assert(!r.rotateStall(s, 0));
});

test('semua bangunan selain wahana bisa diputar dan punya gambar tiap arah', () => {
  for (const type of r.ROTATABLE) for (const name of ['d1', 'd2', 'd3', ...(r.GOODS[type].facility ? [] : ['d1_front'])]) assert(existsSync(`src/assets/tier/${type}_${name}.png`), `${type}_${name}`);
  assert.deepEqual([...r.ROTATABLE].sort(), Object.keys(r.GOODS).filter(t => r.GOODS[t].size < 4).sort(), 'tanpa wahana');
});

test('menyapu keliling hanya saat pasar kotor, di komplek yang dibuka', () => {
  const s = r.newState();
  s.stalls[0] = { type: 'sampah', level: 1, price: 0, c: 1, r: 1 };
  s.stalls[r.BLOCK_SIZE] = { type: 'esteh', level: 1, price: 4000, c: 1, r: 1 };
  s.bersih = r.SWEEP_BELOW;
  assert.deepEqual(r.sweepTargets(s), []);
  s.bersih = r.SWEEP_BELOW - 1;
  assert.deepEqual(r.sweepTargets(s), [0], 'komplek kedua belum dibuka');
  s.blocks[1] = true;
  assert.deepEqual(r.sweepTargets(s), [0, r.BLOCK_SIZE]);
});

test('simpanan petak tetap: posisi bertahan dan uang petak kembali', () => {
  const old = rules.newState();
  delete old.land;
  old.stalls = Array(72).fill(null);
  old.lots = Array(72).fill(false);
  old.lots[0] = old.lots[2] = old.lots[1] = true;
  old.blocks[1] = true;
  old.stalls[7] = { type: 'esteh', level: 2, price: 4500 };
  old.staff = [{ id: 'a', name: 'Sari', trait: 'cepat', skill: 1, wage: 12000, stamina: 100, plot: 7 }];
  const s = rules.load(JSON.stringify(old));
  assert.equal(s.money, 250000 + 60000);
  const moved = r.BLOCK_SIZE + 1;
  assert.deepEqual([s.stalls[moved].type, s.stalls[moved].c, s.stalls[moved].r], ['esteh', 5, 1]);
  assert.equal(s.staff[0].plot, moved);
  assert(!('lots' in s));
  assert.deepEqual(rules.load(JSON.stringify(s)), s, 'uang tidak dikembalikan dua kali');
});

test('bangunan pemasukan dibayar dari pengunjung, salinan kedua setengah', () => {
  const s = r.newState();
  s.stalls[0] = { type: 'atm', level: 1 };
  s.stalls[1] = { type: 'atm', level: 1 };
  assert.equal(r.incomeOf(s, 100), 60000);
});

test('komplek baru butuh Balai, komplek terisi, dan uang', () => {
  const s = r.newState();
  s.money = 1e9;
  s.balai = 1;
  assert(!r.buyBlock(s, 1), 'Balai masih Lv1');
  s.balai = 2;
  assert(!r.buyBlock(s, 1), 'komplek pertama belum terisi');
  for (let k = 0; k < r.BLOCK_FILL; k++) s.stalls[k] = { type: 'esteh' };
  assert(r.buyBlock(s, 1));
  assert.equal(s.money, 1e9 - r.BLOCKS[1].price);
});

test('bangunan kembar makin mahal, pemasukan dibatasi seperempat laba lapak', () => {
  const s = r.newState();
  s.money = 1e7;
  assert.equal(r.buildCost(s, 'esteh'), 50000);
  assert(r.build(s, 0, 'esteh'));
  assert.equal(r.buildCost(s, 'esteh'), 75000);
  assert(r.build(s, 1, 'esteh'));
  assert.equal(s.money, 1e7 - 125000);
  r.finishWork(s);
  s.stalls[2] = { type: 'kiossewa', level: 10, c: 0, r: 7 };
  s.stock.teh = 500;
  s.day = 8;
  s.time = r.OPEN;
  const report = r.tick(s, r.CLOSE - r.OPEN, () => 0.3).find(e => e.kind === 'close');
  assert(report.money.other > 0 && report.money.other <= Math.round((report.revenue - report.cost) * r.INCOME_SHARE));
});

test('pelanggan jasa antar membayar ongkir setengah', () => {
  const s = r.newState();
  const normal = r.deliveryCost(s, 'teh', 20), express = r.deliveryCost(s, 'teh', 20, true);
  assert.equal(normal, r.deliveryPrice('teh', s.day, 20));
  s.antar = s.day;
  assert.equal(normal - r.deliveryCost(s, 'teh', 20), r.DELIVERY_FEE / 2);
  assert.equal(express - r.deliveryCost(s, 'teh', 20, true), r.EXPRESS_FEE / 2);
  const money = s.money;
  assert(r.orderDelivery(s, 'teh', 20));
  assert.equal(money - s.money, normal - r.DELIVERY_FEE / 2);
  s.day++;
  assert.equal(r.deliveryFee(s), r.DELIVERY_FEE, 'langganan habis');
});

const withKios = () => {
  const s = r.newState();
  s.money = 1e7;
  s.stalls[0] = { type: 'kiossewa', level: 1, price: 0, kondisi: 100, c: 0, r: 0 };
  return s;
};

test('penyewa: tawar-menawar terbatas, lalu diterima atau tersinggung', () => {
  const s = withKios();
  const [first, second] = r.applicants(s, 0);
  assert.equal(r.applicants(s, 0).length, 3);
  let result, raises = 0;
  while ((result = r.haggle(s, 0, first.id)) === 'naik') raises++;
  assert(raises <= r.MAX_HAGGLE);
  if (result === 'pergi') assert(!r.applicants(s, 0).some(a => a.id === first.id), 'yang tersinggung tidak kembali hari itu');
  assert(r.acceptTenant(s, 0, second.id, 'tetap'));
  assert.equal(s.stalls[0].tenant.amount, second.tetap);
  assert.equal(r.applicants(s, 0).length, 0);
  assert.equal(r.incomeOf(s, 100), 0, 'kios berpenyewa tidak lagi dibayar per pengunjung');
  assert.deepEqual(r.load(JSON.stringify(s)), s);
  assert(r.evict(s, 0));
  assert.equal(r.incomeOf(s, 100), r.GOODS.kiossewa.income * 100, 'kios kosong kembali seperti semula');
});

test('penyewa: kontrak habis bisa ditawar ulang, dan saat offline tidak ada yang pergi', () => {
  const s = withKios();
  r.acceptTenant(s, 0, r.applicants(s, 0)[0].id, 'hasil');
  s.rep = 1;
  s.day = s.stalls[0].tenant.until;
  r.ageLeases(s, true);
  assert(s.stalls[0].tenant.tawar);
  const before = s.stalls[0].tenant.amount;
  assert(r.renewTenant(s, 0, true));
  assert(s.stalls[0].tenant.amount < before && s.stalls[0].tenant.senang);
  s.day = s.stalls[0].tenant.until;
  r.ageLeases(s, false);
  assert.equal(s.stalls[0].tenant, undefined, 'reputasi buruk: pindah saat pemain hadir');
});

test('penyewa: sewa masuk laporan dan dibatasi 40% laba lapak', () => {
  const s = withKios();
  assert(r.build(s, 1, 'esteh', { c: 4, r: 0 }));
  r.finishWork(s);
  r.acceptTenant(s, 0, r.applicants(s, 0)[0].id, 'tetap');
  s.stalls[0].tenant.amount = 1e9;
  s.stalls[0].tenant.senang = true;
  s.stock.teh = 500;
  s.day = 8;
  s.time = r.OPEN;
  const report = r.tick(s, r.CLOSE - r.OPEN, () => 0.3).find(e => e.kind === 'close');
  assert.equal(report.money.other, Math.round((report.revenue - report.cost) * r.RENT_SHARE));
});

test('bursa: pangkat, batas modal, biaya, jual, dan bertahan di save', () => {
  const s = r.newState();
  s.money = 1e9;
  s.balai = 1;
  assert(!r.buyStock(s, 'es', 1), 'terkunci sebelum pangkat 4');
  s.rank = r.BURSA_RANK;
  const max = r.maxBuy(s, 'es');
  assert(!r.buyStock(s, 'es', max + 1), 'batas modal');
  const money = s.money;
  assert(r.buyStock(s, 'es', max));
  assert(r.invested(s) <= r.CAPITAL_LIMIT[0] && money - s.money === r.invested(s));
  assert.deepEqual(r.load(JSON.stringify(s)), s);
  assert(r.sellStock(s, 'es', max));
  assert(s.money < money, 'jual beli di hari yang sama rugi biaya');
  assert.deepEqual(s.saham, {});
  assert.equal(r.invested(s), 0);
});

test('bursa: harga tetap per hari, selalu positif, dan dividen tiap 7 hari', () => {
  for (let day = 1; day < 400; day++) for (const x of r.STOCKS) assert(r.stockPrice(x.id, day) > x.base * 0.5);
  assert.equal(r.stockPrice('es', 33), r.stockPrice('es', 33));
  const s = r.newState();
  s.saham = { es: { n: 100, modal: 1e6 } };
  s.day = 6;
  assert.equal(r.dividends(s), 0);
  s.day = 7;
  assert(r.dividends(s) > 0);
});

test('bursa: pindah kota mencairkan saham sebelum modal dibawa', () => {
  const s = r.newState();
  s.money = 2e8;
  s.rep = 5;
  s.blocks = s.blocks.map((_, b) => b < 4);
  s.saham = { es: { n: 1000, modal: 1e7 } };
  assert(r.moveCity(s));
  assert.deepEqual(s.saham, {});
  assert(s.money <= 20000000);
});

test('save: penyewa dan saham yang rusak dibuang, permainan tetap', () => {
  const s = withKios();
  s.stalls[0].tenant = { id: 'tidak-ada' };
  s.saham = { es: { n: -1, modal: 0 }, palsu: { n: 1, modal: 1 } };
  const back = r.load(JSON.stringify(s));
  assert.equal(back.stalls[0].type, 'kiossewa');
  assert.equal(back.stalls[0].tenant, undefined);
  assert.deepEqual(back.saham, {});
  assert.equal(back.money, s.money);
});

test('koran pagi: memuat cerita penyewa', () => {
  const s = withKios();
  const [a] = r.applicants(s, 0);
  r.acceptTenant(s, 0, a.id, 'tetap');
  assert(r.morningNews(s).some(n => n.title.startsWith(a.name) && n.text === a.story[0]));
});

test('jadwal kejadian: 1-3 per malam, dua atau lebih selalu memuat peluang, tidak saling menimpa', () => {
  let seed = 0.11;
  const random = () => (seed = (seed * 9301 + 0.49297) % 1);
  const sizes = new Set();
  for (let n = 0; n < 300; n++) {
    const plan = r.planNight(random);
    sizes.add(plan.length);
    if (plan.length > 1) assert(plan.some(p => p.chance));
    plan.slice(1).forEach((p, i) => assert(p.at >= plan[i].at + r.INCIDENT_MINUTES));
  }
  assert.deepEqual([...sizes].sort(), [1, 2, 3]);
});

test('tiap kejadian punya pilihan bawaan gratis', () => {
  const s = dayOfStalls(['nasgor', 'komidi', 'toilet']);
  s.stock.nasi = 50;
  Object.values(r.INCIDENTS).forEach(x => assert.equal(x.options(s).find(o => o.last)?.cost, 0, x.title));
});

test('borongan menjual stok, liputan video bisa gagal, dan hasilnya tersimpan', () => {
  const s = dayOfStalls(['nasgor']);
  const i = s.stalls.findIndex(Boolean), item = r.GOODS.nasgor.item;
  s.stock[item] = 20;
  const money = s.money;
  s.incident = { type: 'borongan', until: s.time + 60 };
  assert(r.resolve(s, 'porsi15'));
  assert.equal(s.stock[item], 5);
  assert(s.money > money && s.night.sold === 15 && s.night.revenue === s.money - money);
  s.incident = { type: 'kreator', until: s.time + 60 };
  assert(r.resolve(s, 'traktir', () => 0.99));
  assert.equal(s.night.hot, -1);
  s.incident = { type: 'kreator', until: s.time + 60 };
  assert(r.resolve(s, 'traktir', () => 0));
  assert.equal(s.night.hot, i);
  s.night.plan = [{ at: 1100, chance: true }];
  assert.deepEqual(r.load(JSON.stringify(s)).night, s.night);
});

test('promo memotong harga dan menambah ramai; kabar mulut ke mulut mengikuti kepuasan', () => {
  const s = dayOfStalls(['esteh']);
  const before = r.crowdPerHour(s, 2);
  assert(r.promo(s));
  assert(r.crowdPerHour(s, 2) > before);
  s.stock.teh = 10;
  s.time = r.OPEN + 1;
  const sold = r.visit(s, () => 0.5);
  assert.equal(sold.price, Math.round(s.stalls.find(Boolean).price * (1 - r.PROMO.off)));
  assert.equal(r.load(JSON.stringify(s)).promo, true);
  s.time = r.OPEN;
  assert.equal(r.nextBuzz(0, { visitors: 10, soldOut: 0, pricey: 0, queued: 0 }), 0.5);
  assert.equal(r.nextBuzz(0, { visitors: 10, soldOut: 5, pricey: 0, queued: 0 }), -0.5);
  s.time = r.OPEN + 1;
  assert(!r.promo(s), 'tidak bisa diubah setelah buka');
});

test('tamu istimewa hanya datang ke pasar yang dirawat, sekali semalam', () => {
  const s = dayOfStalls(['nasgor'], { rep: 5, bersih: 100, warga: 100 });
  const st = s.stalls.find(Boolean);
  s.stock[r.GOODS.nasgor.item] = 50;
  s.time = r.OPEN + 1;
  const first = r.visit(s, () => 0);
  assert(first.guest);
  const next = r.visit(s, () => 0);
  assert(next.guest && next.guest !== first.guest);
  assert.equal(r.arrivingGuest({ ...s, rep: 3, warga: 50 }, st, () => 0), null);
  assert.deepEqual(r.load(JSON.stringify(s)).night.guests, s.night.guests);
});

test('ringkasan hari ini: cuaca, tanggal, dan jualan yang dicari', () => {
  const s = dayOfStalls(['esteh'], { weather: 'gerimis', day: 25 });
  const t = r.today(s);
  assert(t.crowd < 1);
  assert(t.lines.some(f => f.name === 'Gerimis') && t.lines.some(f => f.name === 'Tanggal tua'));
  assert.equal(t.wanted[0].type, 'cilok');
});

test('penanggalan: hari raya di tanggalnya, Malam Minggu jatuh hari Sabtu', () => {
  assert.equal(r.dateLabel(1), 'Minggu, 1 Juli');
  assert.equal(r.WEEKDAYS[r.dateOf(7).weekday], 'Sabtu');
  assert.equal(r.dateLabel(47), 'Kamis, 17 Agustus');
  assert.equal(r.eventOn(47).id, 'agustus');
  assert.equal(r.eventOn(180).id, 'tahunbaru');
  assert.equal(r.eventOn(61).id, 'lebaran');
  assert.equal(r.eventOn(407).id, 'agustus', 'berulang setahun sekali');
});

test('kalender: tenggat ditandai, event harga hanya sampai besok, acara besar diumumkan H-3, H-1, dan hari H', () => {
  const s = dayOfStalls(['esteh'], { day: 40, izin: 45 });
  assert(r.marksOn(s, 45).some(m => m.kind === 'tenggat'));
  for (let day = 42; day < 90; day++) assert(!r.marksOn(s, day).some(m => m.kind === 'pasar'));
  assert.deepEqual([44, 45, 46, 47].map(d => r.eventNotice(d)).filter(n => n?.event.id === 'agustus').map(n => n.ahead), [3, 1, 0]);
});

test('pos karyawan dan pangkalan kurir: bertingkat, menunggu Balai, satu per kota', () => {
  const s = dayOfStalls(['esteh', 'poskaryawan', 'pangkalan'], { balai: 3 });
  const pos = s.stalls.find(st => st?.type === 'poskaryawan'), base = s.stalls.find(st => st?.type === 'pangkalan');
  assert.equal(r.upgradeBlock(s, base), 'Perlu Balai Pasar Lv4');
  s.balai = 10;
  assert.equal(r.upgradeBlock(s, base), '');
  assert.equal(r.buildBlock(s, 'pangkalan'), 'Cukup satu di kota ini');
  assert.equal(r.deliveryMinutes(s), 50);
  const slow = r.slowness(s);
  pos.level = 5;
  base.level = 5;
  assert(r.slowness(s) < slow);
  assert.equal(r.deliveryMinutes(s), 20);
  assert.equal(r.upgradeBlock(s, base), 'Sudah level tertinggi');
  s.time = 10 * 60;
  assert(r.orderDelivery(s, 'teh', 5));
  assert.equal(s.orders[0].dur, 20);
  assert.equal(r.load(JSON.stringify(s)).orders[0].dur, 20);
});

test('bising bisa diredam: taman, genset senyap, dan balai warga', () => {
  const s = dayOfStalls(['komidi', 'bianglala', 'panggung', 'genset']);
  const loud = r.noiseOf(s);
  const genset = s.stalls.find(st => st?.type === 'genset');
  genset.level = 2;
  assert(r.noiseOf(s) < loud);
  const quieter = r.noiseOf(s), before = r.wargaChange(s).total;
  const i = s.stalls.findIndex((st, n) => !st && r.blockOf(n) === 0 && r.spotFor(s, n, 'taman'));
  assert(i >= 0 && r.build(s, i, 'taman'));
  r.finishWork(s);
  assert(r.noiseOf(s) < quieter);
  const hall = s.stalls.findIndex((st, n) => !st && s.blocks[r.blockOf(n)] && r.spotFor(s, n, 'balaiwarga'));
  assert(r.build(s, hall, 'balaiwarga'));
  r.finishWork(s);
  assert(r.wargaChange(s).total >= before + 4);
  assert(r.permitCost({ ...s, warga: 60 }) < r.permitCost({ ...s, warga: 40 }));
});

test('pos berpetugas lebih mahal dan lama ditingkatkan', () => {
  assert.equal(r.upgradeCost({ type: 'sampah', level: 1 }), 300000);
  assert.equal(r.upgradeCost({ type: 'keamanan', level: 1 }), 450000);
  assert.equal(r.upgradeCost({ type: 'toilet', level: 1 }), 150000);
  assert.equal(r.upgradeTime({ type: 'sampah', level: 1 }), 360);
  assert.equal(r.upgradeTime({ type: 'toilet', level: 1 }), 180);
  assert.equal(r.buildCost(r.newState(), 'sampah'), 100000);
});

const bersihin = () => {
  const s = r.newState();
  s.money = 1e6;
  r.build(s, 0, 'sampah', { c: 1, r: 1 });
  r.build(s, 1, 'esteh', { c: 5, r: 1 });
  r.finishWork(s);
  s.stalls[1].kondisi = 50;
  return s;
};

test('petugas kebersihan berjalan dulu, baru lapaknya bersih', () => {
  const s = bersihin(), money = s.money;
  r.tick(s, 1);
  assert.deepEqual(s.stalls[0].job, { plot: 1, type: 'esteh', trip: 4, walk: 4, work: 15 });
  r.tick(s, 18);
  assert.equal(s.stalls[1].kondisi, 50);
  assert(r.tick(s, 1).some(e => e.kind === 'cleaned' && e.plot === 1));
  assert.equal(s.stalls[1].kondisi, 100);
  assert.equal(s.stalls[0].job, undefined);
  assert.equal(s.money, money);
});

test('jarak, level, dan komplek menentukan waktu tempuh', () => {
  const a = { block: 0, c: 1, r: 1 };
  assert.equal(r.travelMinutes(a, a, 1), 2);
  assert.equal(r.travelMinutes(a, { block: 1, c: 1, r: 1 }, 1), 10);
  assert.equal(r.travelMinutes(a, { block: 1, c: 40, r: 40 }, 1), 40);
  assert.equal(r.travelMinutes(a, { block: 0, c: 5, r: 1 }, 10), 1);
  assert.equal(r.workMinutes(10), 6);
});

test('dua petugas tidak menuju lapak yang sama', () => {
  const s = bersihin();
  r.build(s, 2, 'sampah', { c: 9, r: 1 });
  r.finishWork(s);
  r.tick(s, 1);
  assert.equal([s.stalls[0].job, s.stalls[2].job].filter(Boolean).length, 1);
});

test('pos baru belum punya petugas, pos yang ditingkatkan tetap bekerja', () => {
  const s = bersihin();
  Object.assign(s.stalls[0], { work: 100, total: 100 });
  r.tick(s, 1);
  assert.equal(s.stalls[0].job, undefined);
  s.stalls[0].next = 2;
  r.tick(s, 1);
  assert.equal(s.stalls[0].job.plot, 1);
});

test('tugas batal kalau lapaknya diganti', () => {
  const s = bersihin();
  r.tick(s, 1);
  r.demolish(s, 1);
  r.build(s, 1, 'gulali', { c: 5, r: 1 });
  r.finishWork(s);
  s.stalls[1].kondisi = 80;
  r.tick(s, 30);
  assert.equal(s.stalls[1].kondisi, 80);
  assert.equal(s.stalls[0].job, undefined);
});

test('tugas petugas ikut tersimpan; yang rusak dibuang tanpa membuang pos', () => {
  const s = bersihin();
  r.tick(s, 3);
  assert.deepEqual(r.load(JSON.stringify(s)), s);
  s.stalls[0].job = { plot: 999, walk: -1 };
  const back = r.load(JSON.stringify(s));
  assert.equal(back.stalls[0].type, 'sampah');
  assert.equal(back.stalls[0].job, undefined);
});

test('petugas tetap bekerja saat game ditutup', () => {
  const s = bersihin();
  r.catchUp(s, r.AWAY_MAX, () => 0.5);
  assert(s.stalls[1].kondisi >= r.CLEAN_BELOW);
});

const copet = pos => {
  const s = r.newState();
  if (pos) r.build(s, 0, 'keamanan', { c: 1, r: 1 });
  r.finishWork(s);
  s.time = 19 * 60;
  s.incident = { type: 'copet', until: s.time + r.INCIDENT_MINUTES };
  r.sendGuard(s);
  return s;
};

test('satpam berangkat sendiri dan menangkap copet setelah sampai', () => {
  const s = copet(true), { trip } = s.incident.guard, rep = s.rep;
  assert(trip > 1 && trip <= r.TRAVEL_MAX);
  r.tick(s, trip - 1);
  assert(s.incident);
  assert(r.tick(s, 1).some(e => e.kind === 'guard'));
  assert.equal(s.incident, null);
  assert.equal(s.rep, rep + 0.5);
});

test('tanpa pos keamanan copet tetap menunggu pemain', () => {
  assert.equal(copet(false).incident.guard, undefined);
});

test('pemain memilih duluan: reputasi tidak dihitung dua kali', () => {
  const s = copet(true), rep = s.rep;
  r.resolve(s, 'satpam');
  r.tick(s, 60);
  assert.equal(s.rep, rep + 0.5);
});

test('satpam di jalan ikut tersimpan', () => {
  const s = copet(true);
  assert.deepEqual(r.load(JSON.stringify(s)).incident, s.incident);
});

test('manfaat level pos berpetugas', () => {
  assert.equal(r.facilityBenefit('sampah', 1), 'petugas berkecepatan dasar');
  assert.equal(r.facilityBenefit('keamanan', 5), 'petugas 28% lebih cepat');
});

test('satpam dari pos yang sedang ditingkatkan tetap menangkap copet', () => {
  const s = copet(true);
  Object.assign(s.stalls[0], { work: 500, total: 500, next: 2 });
  assert(r.tick(s, s.incident.guard.trip).some(e => e.kind === 'guard'));
  assert.equal(s.incident, null);
});

const jaga = (trait, skill, type = 'esteh') => {
  const s = r.newState();
  s.money = 1e7;
  r.build(s, 0, type, { c: 1, r: 1 });
  r.finishWork(s);
  if (trait) s.staff = [{ id: 'x', name: 'Uji', trait, skill, wage: 1, xp: 0, stamina: 100, plot: 0 }];
  return s;
};

test('karyawan segar selalu mempercepat layanan minimal semenit', () => {
  assert.equal(r.serveMinutes(jaga(), 0), 8);
  assert.equal(r.serveMinutes(jaga('ramah', 1), 0), 7);
  assert(r.serveMinutes(jaga('cepat', 3), 0) < r.serveMinutes(jaga('ramah', 3), 0));
  const tired = jaga('cepat', 3);
  tired.staff[0].stamina = 0;
  assert.equal(r.serveMinutes(tired, 0), 8);
});

test('ramah menambah pengunjung walau lapaknya cuma satu', () => {
  assert(Math.abs(r.crowdPerHour(jaga('ramah', 3), 1) / r.crowdPerHour(jaga('cepat', 3), 1) - 1.09) < 1e-9);
  const shut = jaga('ramah', 3);
  Object.assign(shut.stalls[0], { work: 100, total: 100, next: 2 });
  assert.equal(r.staffCrowd(shut), 0);
});

test('rapi membuat lapak jauh lebih lama bersih', () => {
  const s = jaga('rapi', 3);
  s.stock.teh = 10;
  s.time = r.OPEN + 1;
  r.visit(s, () => 0);
  assert.equal(s.stalls[0].kondisi, 100 - 0.25 * 0.25);
});

test('manfaat karyawan dijelaskan dengan angka', () => {
  assert.equal(r.staffBenefit(jaga('ramah', 3), 0), 'layanan 8 jadi 7 menit, pengunjung pasar +9%');
  assert.equal(r.staffBenefit(jaga('rapi', 3), 0), 'layanan 8 jadi 7 menit, lapak 75% lebih lambat kotor');
  assert.equal(r.staffBenefit(jaga('teliti', 3), 0), 'layanan 8 jadi 7 menit (sifatnya hanya berguna di wahana)');
});

test('petugas medis membawa yang pingsan tanpa diminta', () => {
  const s = r.newState();
  r.build(s, 0, 'posko', { c: 1, r: 1 });
  r.finishWork(s);
  s.time = 19 * 60;
  s.incident = { type: 'pingsan', until: s.time + r.INCIDENT_MINUTES };
  r.sendGuard(s);
  const rep = s.rep;
  assert(r.tick(s, s.incident.guard.trip).some(e => e.kind === 'guard' && e.type === 'pingsan'));
  assert.equal(s.rep, rep + 0.5);
  assert.equal(r.upgradeCost({ type: 'posko', level: 1 }), 660000);
  assert.equal(r.upgradeCost({ type: 'pangkalan', level: 1 }), 750000);
});

const gudang = (pos = 'pangkalan') => {
  const s = r.newState();
  s.money = 1e7;
  r.build(s, 0, 'esteh', { c: 1, r: 1 });
  if (pos) r.build(s, 1, pos, { c: 5, r: 1 });
  r.finishWork(s);
  s.autoStock = true;
  s.time = 10 * 60 - 1;
  return s;
};

test('manajer stok memesan kurir saat stok menipis, sekali saja', () => {
  const s = gudang(), money = s.money;
  const [order] = r.tick(s, 1).filter(e => e.kind === 'reorder');
  assert.equal(order.item, 'teh');
  assert.equal(money - s.money, order.cost);
  assert.equal(s.orders.length, 1);
  s.orders[0].at += 600;
  r.tick(s, 60);
  assert.equal(s.orders.length, 1);
});

test('manajer stok diam kalau dimatikan, tanpa pos, larut malam, atau uang kurang', () => {
  for (const change of [s => { s.autoStock = false; }, s => { s.stalls[1] = null; }, s => { s.time = 21 * 60 + 59; }, s => { s.money = 10; }]) {
    const s = gudang();
    change(s);
    r.tick(s, 1);
    assert.equal(s.orders.length, 0);
    assert(s.money >= 0);
  }
});

test('pilihan manajer stok ikut tersimpan dan bawaan mati', () => {
  assert.equal(r.newState().autoStock, false);
  assert.equal(r.load(JSON.stringify(gudang())).autoStock, true);
});

test('manajer stok tidak belanja saat game ditutup, dan berhenti kalau posnya dibongkar', () => {
  const s = gudang(), money = s.money;
  r.tick(s, 1, () => 0.5, true);
  assert.equal(s.orders.length, 0);
  assert.equal(s.money, money);
  r.demolish(s, 1);
  assert.equal(s.autoStock, false);
});

test('petugas di kejadian yang tidak ditangani pos dibuang saat dimuat', () => {
  const s = r.newState();
  s.incident = { type: 'preman', until: s.time + 60, guard: { plot: 0, trip: 5, at: s.time + 5 } };
  assert.equal(r.load(JSON.stringify(s)).incident.guard, undefined);
});

test('ikon dunia: miniatur pakai koin, bangunan besar pakai uang di kotanya, tersimpan', () => {
  const s = r.newState();
  s.coins = 250; s.money = 200e6;
  assert(!r.buyMiniature(s, 'borobudur'), 'belum pangkat 3');
  s.rank = 3;
  assert(!r.buyFull(s, 'borobudur'), 'miniatur dulu');
  assert(!r.buyMiniature(s, 'monas'), 'kota belum dicapai');
  assert(r.buyMiniature(s, 'borobudur'));
  assert(!r.buyMiniature(s, 'borobudur'));
  assert.equal(s.coins, 150);
  assert.equal(r.decorBonus(s), 0.01);
  assert(r.buyFull(s, 'borobudur'));
  assert.equal(s.money, 50e6);
  assert.equal(r.decorBonus(s), 0.04);
  s.city = 1; s.money = 5e9;
  assert.equal(r.decorBonus(s), 0.01, 'bangunan besar hanya berbonus di kotanya');
  assert(r.buyMiniature(s, 'mercusuar'));
  s.city = 2;
  assert(!r.buyFull(s, 'mercusuar'), 'sudah pindah kota');
  assert.deepEqual(r.load(JSON.stringify(s)).ikon, ['borobudur', 'mercusuar']);
  assert.deepEqual(r.load(JSON.stringify(s)).megah, ['borobudur']);
  const lama = JSON.parse(JSON.stringify(r.newState()));
  delete lama.ikon; delete lama.megah;
  assert.deepEqual(r.load(JSON.stringify(lama)).ikon, []);
});

test('parkiran: motor lama tidak berubah, naik tingkat lewat tukang, mobil menyusul, tersimpan', () => {
  const s = r.newState();
  s.money = 1e9; s.balai = 7;
  assert(!r.buildParking(s, 'mobil'), 'motor dulu');
  assert(r.buildParking(s, 'motor'));
  assert.equal(r.parkingCrowd(s), 0.25);
  assert.equal(r.parkingExtra(s, 100), 0, 'tingkat 1 motor sama seperti dulu');
  const busy = r.busyBuilders(s);
  assert(r.buildParking(s, 'motor'));
  assert.equal(r.busyBuilders(s), busy + 1);
  assert(!r.buildParking(s, 'motor'), 'sedang dikerjakan');
  assert.equal(r.parkingCrowd(s), 0.25, 'tetap tingkat lama selama dikerjakan');
  assert.deepEqual(r.load(JSON.stringify(s)).motorWork, s.motorWork);
  assert.deepEqual(r.finishWork(s).filter(e => e.kind === 'parking'), [{ kind: 'parking', lot: 'motor', level: 2 }]);
  assert(r.buildParking(s, 'mobil'));
  assert.equal(s.mobilWork, null, 'tingkat 1 langsung jadi');
  assert.equal(r.parkingExtra(s, 100), 5 * 2000 + 10 * 4000);
  assert(Math.abs(r.parkingCrowd(s) - 0.32) < 1e-9);
  assert(r.buildParking(s, 'mobil'));
  s.coins = 100;
  assert(r.rush(s, 'mobil'));
  assert.equal(r.load(JSON.stringify(s)).mobilLv, 2);
  const lama = { ...r.newState(), parking: true };
  delete lama.motorLv; delete lama.mobilLv;
  assert.equal(r.load(JSON.stringify(lama)).motorLv, 1);
  assert.equal(r.load(JSON.stringify(lama)).mobilLv, 0);
});

test('komplek diperbesar: bangunan lama tetap di tempatnya dan pintu tetap bisa dicapai', () => {
  const s = r.newState();
  s.stalls[0] = { type: 'esteh', level: 1, price: 4000, c: 13, r: 7 }; // ujung timur denah lama 15x11
  const lama = r.load(JSON.stringify(s));
  assert.deepEqual([lama.stalls[0].c, lama.stalls[0].r], [13, 7]);
  assert(r.build(s, 1, 'gulali', { c: 17, r: 2 }), 'ruang baru bisa dipakai');
});

test('pos pendukung: teknisi, badut, dan air minum hanya bekerja di kompleknya', () => {
  const s = r.newState();
  s.money = 1e9; s.blocks[1] = true;
  const jauh = r.BLOCK_SIZE;
  assert(r.build(s, 0, 'komidi', { c: 1, r: 1 }) && r.build(s, jauh, 'komidi', { c: 1, r: 1 }));
  r.finishWork(s);
  s.stalls[0].kondisi = s.stalls[jauh].kondisi = 50;
  assert.equal(r.promoCrowd(s), 0);
  ['bengkel', 'promosi', 'airminum'].forEach((type, n) => assert(r.build(s, 1 + n, type, { c: 6 + n * 3, r: 1 }), type));
  r.finishWork(s);
  const events = [];
  for (let n = 0; n < 200; n++) r.officersTick(s, events);
  assert.deepEqual([s.stalls[0].kondisi, s.stalls[jauh].kondisi], [100, 50]);
  assert.deepEqual(events.map(e => e.kind), ['repaired']);
  assert.equal(r.promoBoost(s, 0), 0.1);
  assert.equal(r.promoBoost(s, jauh), 0);
  assert.equal(r.promoCrowd(s), 0.05, 'separuh lapak ada di komplek berbadut');
  assert.equal(r.drinkRelief(s, 0), 0.4);
  assert.equal(r.drinkShare(s), 0.2);
  assert(r.factors(s).some(f => f.name === 'Badut promosi'));
});

test('Teluk Biru: jualan khas menggantikan yang umum, hasil laut lebih murah, cepat basi', () => {
  const s = r.newState();
  assert(!r.build(s, 0, 'ikanbakar'), 'belum di Teluk Biru');
  s.money = 1e7; s.city = 1;
  assert(r.build(s, 0, 'ikanbakar'));
  assert(!r.build(s, 1, 'nasgor') && !r.build(s, 1, 'esteh'), 'diganti di sini');
  assert(r.build(s, 1, 'sate'), 'yang lain tetap ada');
  const lama = { ...s, stalls: s.stalls.map((st, i) => (i === 2 ? { type: 'esteh', level: 1, price: 4000, kondisi: 100, c: 1, r: 8 } : st)) };
  assert.equal(r.load(JSON.stringify(lama)).stalls[2].type, 'esteh', 'yang sudah dibangun tidak hilang');
  assert.equal(r.wholesale(s, 'ikan'), Math.round(r.marketPrice('ikan', s.day) * 0.8));
  assert.equal(r.wholesale(s, 'ayam'), r.marketPrice('ayam', s.day));
  s.stock.ikan = 20;
  const close = night(s);
  assert(s.stock.ikan <= 20 - Math.floor(20 * 0.35 * 1.5) && close);
});

test('skenario kota: maju hanya saat pasar buka, hadiah sekali, gagal bisa diulang', () => {
  const s = { ...r.newState(), city: 1, rep: 4.5 };
  s.skenario = r.newScenario(1);
  const malam = (sold, fish) => ({ visitors: sold, sold, stalls: { 0: { type: 'ikanbakar', sold: fish } } });
  r.tickScenario(s, malam(0, 0));
  assert.equal(s.skenario.left, 20, 'malam tutup tidak dihitung');
  r.tickScenario(s, malam(150, 100));
  assert.equal(s.skenario.left, 19);
  assert(r.load(JSON.stringify(s)).skenario.fish === 100);
  const coins = s.coins;
  assert.match(r.tickScenario(s, malam(10, 200)), /berhasil/);
  assert.equal(s.coins, coins + 80);
  assert(s.decor.includes('perahu'));
  assert.equal(r.tickScenario(s, malam(10, 200)), null);
  s.skenario = { ...r.newScenario(1), left: 1 };
  assert.match(r.tickScenario(s, malam(10, 1)), /belum berhasil/);
  r.tickScenario(s, malam(0, 0)); r.tickScenario(s, malam(0, 0));
  assert.match(r.tickScenario(s, malam(0, 0)), /dicoba lagi/);
  assert.equal(s.skenario.left, 20);
  const lama = { ...r.newState(), city: 1 };
  assert.equal(r.load(JSON.stringify(lama)).skenario.left, 20, 'simpanan lama di Teluk Biru mendapat skenario');
});

test('tiap kota setelah Sidomulyo punya 4 jualan khas, skenario, dan kejadian yang bisa dijalankan', () => {
  for (let city = 1; city < r.CITIES.length; city++) {
    const s = { ...r.newState(), city, money: 1e12 };
    const khas = Object.keys(r.GOODS).filter(t => r.GOODS[t].city === city);
    assert.equal(khas.length, 4, r.CITIES[city].name);
    khas.forEach((t, n) => assert(r.build(s, n, t), t));
    assert(!r.build(s, 4, 'esteh'), 'yang digantikan tidak dijual');
    r.finishWork(s);
    assert(r.PERKS[khas[0]] && r.ITEMS[r.GOODS[khas[0]].item]);
    assert.equal(r.SCENARIOS[city].goals.length, 3);
    s.skenario = r.newScenario(city);
    const dish = r.SCENARIOS[city].dish;
    r.tickScenario(s, { visitors: 1, sold: 1, stalls: { 0: { type: dish, sold: 7 } } });
    assert.equal(s.skenario.fish, 7);
    const mine = Object.entries(r.INCIDENTS).filter(([, x]) => x.when?.(s) && !x.when({ ...s, city: 0 }) && x.options);
    for (const id of mine.map(([k]) => k).filter(k => !['air', 'palsu', 'preman', 'warga', 'antrean'].includes(k))) {
      s.incident = { type: id, until: s.time + 60 };
      assert(r.resolve(s, r.INCIDENTS[id].options(s)[0].id), id);
    }
  }
});

test('skenario selesai saat tutup pasar tidak menjatuhkan closeNight', () => {
  const s = r.newState();
  Object.assign(s, { city: 1, time: r.OPEN, skenario: { ...r.newScenario(1), left: 1 } });
  s.money = 1e6;
  assert(r.build(s, 0, 'eskelapa'));
  r.finishWork(s);
  s.stock[r.GOODS.eskelapa.item] = 500;
  const close = r.tick(s, 1000, () => 0.3).find(e => e.kind === 'close');
  assert(close.notes.some(t => t.includes('belum berhasil')));
});

test('setoran cabang paling banyak 25% laba lapak di kota yang dimainkan', () => {
  const night = stock => {
    const s = r.newState();
    Object.assign(s, { city: 1, money: 1e6, time: r.OPEN, branches: [{ city: 0, income: 5_000_000, level: 1 }] });
    assert(r.build(s, 0, 'eskelapa'));
    r.finishWork(s);
    s.stock[r.GOODS.eskelapa.item] = stock;
    return r.tick(s, 1000, () => 0.3).find(e => e.kind === 'close');
  };
  const busy = night(500);
  assert(busy.revenue > 0);
  assert.equal(busy.money.branches, Math.round((busy.revenue - busy.cost) * r.INCOME_SHARE));
  assert(busy.notes.some(t => t.includes('cabang dibatasi')));
  assert.equal(night(0).money.branches, 0, 'tanpa jualan tidak ada setoran');
});

test('upah penjual naik dengan level dan hanya dibayar kalau lapaknya laku', () => {
  const s = r.newState();
  s.money = 1e6;
  assert(r.build(s, 0, 'esteh'));
  r.finishWork(s);
  const base = r.bills(s, {});
  assert.equal(r.upkeep(s.stalls[0]), 0, 'level 1 tidak berubah');
  s.stalls[0].level = 5;
  const wage = r.upkeep(s.stalls[0]);
  assert.equal(wage, 11500, 'ikut fitur unik yang menaikkan harga wajar');
  assert.equal(r.bills(s, {}), base + 10000, 'tidak laku: hanya gaji lama');
  assert.equal(r.bills(s, { 0: { sold: 3 } }), base + 10000 + wage);
  assert.equal(r.bills(s), base + 10000 + wage, 'perkiraan sebelum tutup menghitung semua');
});

test('selera harian: petunjuk dua golongan, satu laris satu lesu, ramalan tidak tahu jawabannya', () => {
  assert.equal(r.tasteOf(2), null, 'dua hari pertama tanpa selera');
  for (let day = 3; day < 60; day++) {
    const t = r.tasteOf(day);
    assert(t.hot !== t.cold);
    assert(t.pair.includes(t.hot) && t.pair.includes(t.cold));
  }
  const day = 10, { hot, cold, pair } = r.tasteOf(day);
  const of = id => r.TASTES.find(x => x.id === id).types[0];
  assert.deepEqual(r.tasteEffect(day, of(hot), true), { weight: 2, willing: 1.2 });
  assert.deepEqual(r.tasteEffect(day, of(cold), true), { weight: 0.7, willing: 0.85 });
  assert.deepEqual(r.tasteEffect(day, of(pair[0])), r.tasteEffect(day, of(pair[1])), 'sebelum pasar buka keduanya sama');
  assert.equal(r.tasteEffect(day, 'eskelapa', true).weight, r.tasteEffect(day, 'esteh', true).weight, 'jualan khas ikut kembarannya');
  const s = r.newState();
  Object.assign(s, { day, money: 1e6, time: r.OPEN });
  assert(r.build(s, 0, of(hot)));
  r.finishWork(s);
  s.stock[r.GOODS[of(hot)].item] = 500;
  assert(r.tasteHint(s).includes(r.GOODS[of(hot)].name));
  const close = r.tick(s, 1000, () => 0.3).find(e => e.kind === 'close');
  assert(close.notes.some(t => t.startsWith('Selera malam ini')));
});

test('setiap jualan punya golongan selera', () => {
  for (const [type, g] of Object.entries(r.GOODS)) if (!g.facility) assert(r.tasteIdOf(type), type);
});

test('pesanan khusus: opsional, diambil dari sisa gudang saat tutup, gagal hanya kehilangan bahan', () => {
  const s = r.newState();
  s.money = 1e7;
  ['esteh', 'gulali'].forEach((t, i) => { assert(r.build(s, i, t)); r.finishWork(s); });
  while (!r.orderOffer(s)) s.day++;
  const offer = r.orderOffer(s), item = r.GOODS[offer.type].item;
  assert.equal(offer.qty, 15);
  assert.equal(r.acceptOrder({ ...s, time: r.OPEN }), false, 'harus sebelum pasar dibuka');
  assert(r.acceptOrder(s));
  assert.equal(r.acceptOrder(s), false, 'sekali saja');
  assert.deepEqual(r.load(JSON.stringify(s)).pesanan, offer);
  const end = (stock, visitors, away = false) => {
    const t = structuredClone(s);
    t.stock[item] = stock;
    const money = t.money, note = r.settleOrder(t, { visitors }, away);
    return { stock: t.stock[item], paid: t.money - money, note, order: t.pesanan };
  };
  assert.deepEqual([end(20, 30).stock, end(20, 30).paid, end(20, 30).order], [5, offer.pay, null]);
  assert.deepEqual([end(9, 30).stock, end(9, 30).paid], [0, 0]);
  assert.deepEqual([end(9, 0).stock, end(9, 30, true).stock], [9, 9], 'libur atau game ditutup tidak merugikan');
  assert.equal(r.stockTargets(s)[item] >= offer.qty, true);
  s.stock[item] = 500;
  s.time = r.OPEN;
  const close = r.tick(s, 1000, () => 0.3).find(e => e.kind === 'close');
  assert(close.notes.some(t => t.includes('terpenuhi')));
  assert.equal(s.pesanan, null);
});

test('cabang dianggap mentok menurut laba lapak malam terakhir di kota ini', () => {
  const s = r.newState();
  Object.assign(s, { city: 1, branches: [{ city: 0, income: 100000, level: 1 }] });
  assert(r.branchesCapped(s), 'belum pernah berjualan di sini');
  s.history = [{ city: 1, revenue: 900000, cost: 100000 }];
  assert(!r.branchesCapped(s));
  s.history.push({ city: 1, revenue: 300000, cost: 100000 });
  assert(r.branchesCapped(s));
});

test('ulasan: balasan mengubah kabar, sekali saja, hanya ulasan semalam', () => {
  const s = r.newState();
  Object.assign(s, { rank: 3, day: 5, money: 100000 });
  const night = { visitors: 10, stalls: { 0: { type: 'esteh', sold: 5, soldOut: 3, queued: 0, pricey: 0 } } };
  const out = r.addReviews(s, night);
  const bad = out.find(u => u.tag === 'habis'), good = out.find(u => !u.tag);
  assert.equal(r.replyReview(s, bad.id, 'voucher'), false, 'belum berganti hari');
  s.day++;
  assert.equal(r.replyReview(s, good.id, 'voucher'), false, 'pujian tidak perlu voucher');
  assert.ok(r.replyReview(s, good.id, 'terima'));
  assert.ok(r.replyReview(s, bad.id, 'voucher'));
  assert.equal(r.replyReview(s, bad.id, 'terima'), false);
  assert.equal(s.money, 100000 - r.voucherCost(s));
  assert.equal(s.buzz, 0.13);
  assert.deepEqual(r.load(JSON.stringify(s)).ulasan, s.ulasan);
  s.day++;
  assert.equal(r.pendingReviews(s), 0);
});

test('ulasan: janji dinilai saat pemain hadir dan lapaknya didatangi', () => {
  const night = soldOut => ({ visitors: 10, stalls: { 0: { type: 'esteh', sold: 5, soldOut, queued: 0, pricey: 0 } } });
  for (const [soldOut, delta] of [[0, 0.15], [2, -0.1]]) {
    const s = r.newState();
    Object.assign(s, { rank: 3, day: 5 });
    const bad = r.addReviews(s, night(3)).find(u => u.tag === 'habis');
    s.day++;
    assert.ok(r.replyReview(s, bad.id, 'janji'));
    assert.equal(r.judgePromises(s, night(soldOut), true), 0, 'offline tidak dinilai');
    assert.equal(r.judgePromises(s, { visitors: 4, stalls: {} }), 0, 'lapak tidak didatangi');
    assert.equal(r.judgePromises(s, night(soldOut)), delta);
    assert.equal(r.judgePromises(s, night(soldOut)), 0, 'sekali saja');
  }
});

test('linimasa: satu lapak ditonjolkan, kewalahan dan kemahalan menurunkan kabar', () => {
  const s = r.newState();
  Object.assign(s, { rank: 3, day: 5, money: 1e7 });
  assert.ok(r.build(s, 0, 'esteh'));
  assert.equal(r.post(s, 0), false, 'masih dibangun');
  delete s.stalls[0].work;
  const before = r.stallWeights(s, [0])[0], crowd = r.crowdPerHour(s, 2);
  assert.ok(r.post(s, 0));
  assert.equal(r.featured(s), 0);
  assert.equal(+(r.stallWeights(s, [0])[0] / before).toFixed(2), r.POST.weight);
  assert.equal(+(r.crowdPerHour(s, 2) / crowd).toFixed(2), r.POST.crowd);
  assert.deepEqual(r.load(JSON.stringify(s)).unggah, s.unggah);
  const night = (soldOut, queued) => ({ stalls: { 0: { visitors: 20, soldOut, queued } } });
  assert.equal(r.judgePost(s, night(9, 0), true), null, 'offline tidak dinilai');
  assert.deepEqual(r.judgePost(s, night(1, 1)), { gagal: false, mahal: false });
  assert.equal(s.buzz, 0);
  s.stalls[0].price = r.fairPrice(s.stalls[0]) + 1000;
  assert.deepEqual(r.judgePost(s, night(2, 1)), { gagal: true, mahal: true });
  assert.equal(s.buzz, -0.2);
  assert.ok(r.post(s, 0));
  assert.equal(s.unggah, null, 'ketuk lagi menghapus');
  r.post(s, 0);
  s.day++;
  assert.equal(r.featured(s), -1, 'hanya berlaku sehari');
});

test('grup lapak: pesan mengikuti keadaan, traktir sekali sehari', () => {
  const s = r.newState();
  Object.assign(s, { day: 5, money: 1e7 });
  assert.deepEqual(r.groupChat(s), []);
  assert.ok(r.build(s, 0, 'esteh'));
  delete s.stalls[0].work;
  s.stalls[0].kondisi = 40;
  s.staff = [{ id: 'a', name: 'Sari', trait: 'rapi', skill: 1, xp: 0, wage: 12000, stamina: 40, plot: 0 }];
  s.stock.teh = 0;
  const chat = r.groupChat(s);
  assert.deepEqual(chat.map(m => m.go ?? m.care), ['staff', 0, 'delivery']);
  assert.ok(chat.every(m => m.who === 'Sari'));
  const money = s.money;
  assert.ok(r.treat(s));
  assert.equal(s.money, money - r.treatCost(s));
  assert.equal(s.staff[0].stamina, 55);
  assert.equal(r.treat(s), false, 'sekali sehari');
  assert.equal(r.load(JSON.stringify(s)).traktir, 5);
  s.day++;
  s.time = 18 * 60;
  assert.equal(r.treat(s), false, 'setelah buka');
});

test('grosir: diskon terbatas; pasar sebelah menekan kerelaan bayar dan saran harga', () => {
  const s = r.newState();
  s.money = 1e7;
  assert.ok(r.build(s, 0, 'esteh'));
  delete s.stalls[0].work;
  const days = Array.from({ length: 200 }, (_, n) => n + 1);
  assert.equal(r.grosirOffer(s), null, 'belum hari ke-4');
  s.day = days.find(day => r.grosirOffer({ ...s, day }));
  const offer = r.grosirOffer(s);
  assert.ok(offer.price < r.wholesale(s, offer.item));
  assert.equal(r.buyGrosir(s, r.GROSIR.max + 1), false);
  assert.ok(r.buyGrosir(s, 30));
  assert.equal(s.stock[offer.item], 30);
  assert.equal(r.grosirOffer(s).left, r.GROSIR.max - 30);
  assert.equal(r.buyGrosir(s, 30), false);
  assert.deepEqual(r.load(JSON.stringify(s)).grosir, s.grosir);
  s.time = 18 * 60;
  assert.equal(r.buyGrosir(s, 1), false, 'setelah buka');

  const day = days.find(d => r.rivalOn(d)?.id === 'manis' && !r.marketEventOn(d));
  assert.equal(r.rivalWilling(day, 'esteh'), r.RIVAL_WILLING);
  assert.equal(r.rivalWilling(day, 'nasgor'), 1);
  const calm = days.find(d => !r.rivalOn(d) && !r.marketEventOn(d));
  assert.ok(r.bestPrice({ ...s, day }, s.stalls[0]) < r.bestPrice({ ...s, day: calm }, s.stalls[0]));
});

const challenge = (game = 'kaleng') => Object.assign(r.newState(), { time: 1100, incident: { type: 'tantangan', until: 1160, game } });

test('mini game: rata-rata dua malam sekali, sekali semalam, tidak berulang, dan butuh lapaknya', () => {
  let seed = 0.37, nights = 0, last = '';
  const random = () => (seed = (seed * 9301 + 0.49297) % 1), seen = new Set();
  const s = dayOfStalls(['esteh', 'martabak']);
  for (let n = 0; n < 600; n++) {
    s.night.seen = [];
    const got = r.planNight(random).filter(p => {
      const type = r.pickIncident(s, p.chance, random);
      if (type) s.night.seen.push(type);
      return type === 'tantangan';
    });
    assert(got.length <= 1);
    if (!got.length) continue;
    nights++;
    const game = s.minigame.last = r.pickGame(s, random);
    assert.notEqual(game, last);
    seen.add(last = game);
  }
  assert(nights > 240 && nights < 360, String(nights));
  assert(seen.has('martabak') && seen.has('kaleng') && !seen.has('sate') && !seen.has('bianglala'));
});

test('mini game: hadiah menurut nilai, satu percobaan, terputus tetap dapat hiburan', () => {
  assert.deepEqual([0, 0.39, 0.4, 0.7, 0.99, 1].map(r.gradeOf), [0, 0, 1, 2, 2, 3]);
  for (const [points, factor, coins] of [[0, 1.05, 0], [0.5, 1.1, 0], [0.99, 1.2, 0], [1, 1.3, 1]]) {
    const s = challenge(), { money, rep } = s;
    assert.equal(r.finishGame(s, points), null, 'belum dimulai');
    assert.equal(r.resolve(s, 'main'), null, 'tombol main bukan jawaban');
    assert(r.startGame(s) && !r.startGame(s));
    assert(r.finishGame(s, points));
    assert.deepEqual([s.slow, s.coins, s.money, s.rep, s.incident], [{ until: 1160, factor }, coins, money, rep, null]);
    assert.equal(r.finishGame(s, 1), null, 'hadiah tidak bisa diambil dua kali');
  }
  const cut = challenge();
  r.startGame(cut);
  const back = r.load(JSON.stringify(cut));
  assert(!r.startGame(back), 'memuat ulang tidak memberi percobaan kedua');
  r.tick(back, 60);
  assert.equal(back.slow.factor, 1.05);
  const skipped = challenge();
  r.resolve(skipped, 'lewat');
  assert.deepEqual([skipped.slow, skipped.rep], [null, 3]);
});

test('mini game: masalah selesai gratis bila berhasil, pilihan biasa tersisa bila gagal', () => {
  for (const [id, game] of Object.entries(r.GAMES).filter(([, g]) => g.incident)) {
    const make = () => Object.assign(r.newState(), { time: 1100, incident: { type: game.incident, until: 1160 } });
    const s = make(), { money, coins, rep } = s;
    assert.equal(r.gameOf(s), id);
    assert(r.INCIDENTS[game.incident].options(s).some(o => o.play));
    r.startGame(s);
    assert.equal(r.finishGame(s, 0), null);
    const left = r.INCIDENTS[game.incident].options(s);
    assert(s.incident && left.length && !left.some(o => o.play));
    const won = make();
    r.startGame(won);
    assert.equal(r.finishGame(won, 1).text, game.win);
    assert.deepEqual([won.incident, won.money, won.coins, won.rep, won.slow], [null, money, coins, rep, null]);
  }
});

test('mini game: simpanan utuh, yang rusak dibuang', () => {
  const s = challenge('gelas');
  s.minigame = { last: 'gelas', kenal: ['kaleng', 'anak'] };
  r.startGame(s);
  assert.deepEqual(r.load(JSON.stringify(s)), s);
  const { minigame, ...old } = r.newState();
  assert.deepEqual(r.load(JSON.stringify(old)).minigame, { last: '', kenal: [] });
  assert.equal(r.load(JSON.stringify(challenge('toString'))).incident, null);
  assert.deepEqual(r.load(JSON.stringify({ ...s, minigame: { last: 'x', kenal: ['toString', 3, 'kaleng', 'kaleng'] } })).minigame, { last: '', kenal: ['kaleng'] });
});

test('mini game: kaleng, kembalian, lorong, dan kabel', () => {
  const cans = [4, 3, 2, 1].flatMap((n, row) => Array.from({ length: n }, (_, col) => ({ row, col, up: true })));
  const hit = (...cols) => { cans.forEach(c => { if (!c.row && cols.includes(c.col)) c.up = false; }); return r.topple(cans).filter(c => c.up).length; };
  assert.equal(hit(0, 1), 3);
  assert.equal(hit(2, 3), 0, 'dua lemparan tepat cukup untuk skor sempurna');
  assert.deepEqual([500, 1500, 38500, 50000].map(r.fewestNotes), [1, 2, 6, 1]);
  assert.equal(r.ladderExit([0, 1, 0], 0), 2);
  assert.equal(r.ladderExit([3], 0), 0);
  let seed = 0.21;
  const random = () => (seed = (seed * 9301 + 0.49297) % 1);
  const step = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let n = 0; n < 200; n++) {
    const p = r.makeCables(random, 0);
    assert(!r.flow(p).done);
    // Telusuri semua jalur dari colokan; papan yang diputar menurut jalur itu harus menyala dalam jatah putaran.
    const solve = (col, row, enter, left, path) => {
      if (col === r.CABLE_COLS && row === p.to) {
        const tiles = p.tiles.map((t, at) => (path.has(at) ? { ...t, rot: path.get(at) } : t));
        return r.flow({ ...p, tiles }).done;
      }
      const at = row * r.CABLE_COLS + col, t = p.tiles[at];
      if (col < 0 || col >= r.CABLE_COLS || row < 0 || row >= r.CABLE_ROWS || path.has(at)) return false;
      return [0, 1, 2, 3].some(k => {
        const rot = (t.rot + k) % 4, open = t.bend ? [rot, (rot + 1) % 4] : [rot % 2, (rot % 2) + 2];
        if (k > left || !open.includes(enter)) return false;
        const out = open.find(d => d !== enter);
        return solve(col + step[out][0], row + step[out][1], (out + 2) % 4, left - k, new Map([...path, [at, rot]]));
      });
    };
    assert(solve(0, p.from, 3, p.turns, new Map()), 'papan kabel harus bisa diselesaikan');
  }
});

test('Lapangan Acara: dibangun sejak H-3, tampil di hari acara, lalu dibongkar', () => {
  const at = (day, time = 0) => { const v = r.venue(day, time); return v && [v.event.id, v.phase, r.venueStage(v)]; };
  assert.equal(at(2), null);
  assert.deepEqual(at(3, 600), ['dangdut', 'siap', 0]);
  assert.deepEqual(at(5, 600), ['dangdut', 'siap', 2]);
  assert.deepEqual(at(5, 1020), ['dangdut', 'siap', 3]);
  assert.deepEqual(at(6), ['dangdut', 'acara', 3]);
  assert.deepEqual(at(7), ['dangdut', 'bongkar', 1]);
  assert.equal(at(9), null, 'pasar saingan tidak memakai lapangan');
  for (let day = 1; day < 400; day++) {
    let last = -1;
    for (let t = 360; t <= 1380; t += 60) {
      const v = r.venue(day, t);
      if (v?.phase !== 'siap') continue;
      assert(v.progress >= last && v.progress <= 1, `kemajuan mundur hari ${day}`);
      last = v.progress;
    }
    const event = r.eventOn(day);
    if (event && !event.rival) assert(r.venue(day).start <= day && r.venue(day).start > day - event.days);
  }
  assert.equal(r.nextVenue(7).event.id, 'liburan');
  assert.equal(r.audience(6, r.OPEN - 1), 0);
  assert.equal(r.audience(6, r.SHOW.start), 1);
  assert.equal(r.audience(6, r.CLOSE - 1), 0);
});

test('penonton menonton dulu lalu bubar ke pasar, total semalam tetap', () => {
  const s = dayOfStalls(['esteh', 'esteh'], { day: 6 });
  const total = of => r.HOUR_WEIGHT.reduce((sum, w, h) => sum + w * of(h), 0);
  assert(r.eventCrowd(s, 4) > r.eventCrowd(s, 2));
  assert(Math.abs(total(h => r.eventCrowd(s, h)) - total(() => r.eventCrowd(s))) < 1e-9);
  assert.equal(r.eventCrowd(s), 1.4);
  s.dukung = { hari: 6, id: 'arus' };
  assert.equal(r.eventCrowd(s, 4), r.eventCrowd(s, 2));
  assert.equal(r.venueShare({ ...s, day: 12 }, 2), 0, 'pasar saingan bukan sumber penonton');
});

test('dukungan acara: dibayar sekali, hanya untuk acara itu, tersimpan', () => {
  const s = dayOfStalls(['esteh', 'nasgor'], { day: 2, money: 1e6 });
  assert(!r.support(s, 'sponsor'), 'belum ada acara');
  s.day = 4;
  const cost = r.supportCost(s, 'sponsor'), before = s.money;
  assert(!r.support(s, 'ngawur'));
  assert(r.support(s, 'sponsor'));
  assert.equal(s.money, before - cost);
  assert.equal(s.today.bills, cost);
  assert(!r.support(s, 'spanduk'), 'satu per acara');
  assert.deepEqual(r.load(JSON.stringify(s)), s);
  s.day = 6;
  assert.equal(r.eventCrowd(s), 1 + 0.4 * 1.35);
  s.day = 18;
  assert.equal(r.supportOf(s), null, 'tidak terbawa ke acara berikutnya');
  assert(r.supportCost(s, 'arus') >= 3 * 5000 && r.supportCost({ ...s, day: 20 }, 'arus') < r.supportCost(s, 'arus'), 'dibayar per malam yang tersisa');
  s.time = r.OPEN;
  assert(!r.support(s, 'arus'), 'terlambat');
  assert.equal(r.load(JSON.stringify({ ...s, dukung: { hari: 6, id: 'x' } })).dukung, null);
});

test('laporan menyebut penonton yang mampir, dan simpanan di tengah acara utuh', () => {
  const s = dayOfStalls(['esteh', 'esteh'], { day: 6, izin: 60 });
  s.stock.teh = 900;
  s.time = r.OPEN;
  const events = r.tick(s, 250, () => 0.3);
  assert.deepEqual(events.filter(e => e.kind === 'lapangan').map(e => e.mulai), [true, false]);
  assert.equal(r.load(JSON.stringify(s)).night.acara, s.night.acara);
  const count = list => list.filter(e => e.kind === 'visit' && e.acara).length;
  const rest = r.tick(s, 1000, () => 0.3), close = rest.find(e => e.kind === 'close');
  assert.equal(close.agenda.tamu, count(events) + count(rest));
  assert(close.agenda.tamu > 0 && close.agenda.tamu < close.visitors);
});
