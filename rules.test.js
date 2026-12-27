const test = require('node:test');
const assert = require('node:assert');
const r = require('./rules.js');

test('bangun, stok, jualan', () => {
  const s = r.newState();
  assert(r.build(s, 0, 'esteh'));
  assert(!r.build(s, 0, 'gulali'), 'petak terisi');
  assert(r.restock(s, 0));
  assert.equal(s.money, 200000 - 50000 - 15000);
  const night = r.openNight(s, () => 0);
  assert.equal(night.visitors, 16);
  assert.equal(s.stalls[0].stock, 0, 'stok tidak boleh minus');
  assert.equal(night.revenue, 10 * 4000);
  assert.equal(s.money, 135000 + 40000);
  assert.equal(s.day, 2);
});

test('uang kurang dan harga kemahalan', () => {
  const s = r.newState();
  s.money = 0;
  assert(!r.build(s, 0, 'esteh'));
  assert.equal(r.buyChance(6400, 4000), 0);
});

test('save rusak jadi game baru', () => {
  for (const bad of [null, 'x', '{}', '{"money":1,"day":1,"stalls":[{"type":"toString"}]}']) {
    assert.deepEqual(r.load(bad), r.newState());
  }
  const s = r.newState();
  r.build(s, 1, 'cilok');
  assert.deepEqual(r.load(JSON.stringify(s)), s);
});

test('misi dibayar sekali, save lama tetap terbaca', () => {
  const s = r.newState();
  assert.equal(r.claim(s), null);
  r.build(s, 0, 'esteh');
  r.build(s, 1, 'esteh');
  assert.equal(r.claim(s).reward, 20000);
  assert.equal(s.money, 120000);
  assert.equal(r.claim(s), null);
  const old = { ...s };
  delete old.mission;
  assert.equal(r.load(JSON.stringify(old)).mission, 0);
});

test('upgrade, cuaca, reputasi', () => {
  const s = r.newState();
  r.build(s, 0, 'esteh');
  assert(r.upgrade(s, 0));
  assert.equal(s.stalls[0].level, 2);
  assert.equal(r.fairPrice(s.stalls[0]), 4600);
  s.money = 0;
  assert(!r.upgrade(s, 0));
  const night = r.openNight(s, () => 0); // tanpa stok
  assert.equal(night.soldOut, night.visitors);
  assert.equal(s.rep, 2.5);
  s.day = 6;
  r.openNight(s, () => 0);
  assert.equal(s.weather, 'minggu');
});

test('beli blok, petak, parkiran', () => {
  const s = r.newState();
  assert(!r.build(s, 2, 'esteh'), 'petak belum dibeli');
  assert(r.buyLot(s, 2));
  assert(r.build(s, 2, 'esteh'));
  s.money = 5000000;
  assert(!r.buyLot(s, 6), 'blok belum dibeli');
  assert(!r.buyBlock(s, 2), 'harus berurutan');
  assert(r.buyBlock(s, 1));
  assert(r.buyLot(s, 6));
  assert(r.buyParking(s));
  assert(!r.buyParking(s));
  assert.equal(r.restockAll(s), 15000);
  assert.equal(r.restockAll(s), 0);
});

test('save 8 petak lama dipindahkan', () => {
  const stalls = Array(8).fill(null);
  stalls[7] = { type: 'cilok', stock: 3, price: 8000 };
  const s = r.load(JSON.stringify({ money: 1, day: 4, stalls }));
  assert.equal(s.stalls.length, r.PLOTS);
  assert.equal(s.stalls[7].stock, 3);
  assert(s.lots[7] && s.blocks[1] && !s.blocks[2]);
});
