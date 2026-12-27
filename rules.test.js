const test = require('node:test');
const assert = require('node:assert');
const r = require('./rules.js');

test('petak beda ukuran hanya menerima lapak yang muat', () => {
  const s = r.newState();
  assert(!r.build(s, 0, 'nasgor'), '3x3 tidak muat di 2x2');
  assert(r.build(s, 0, 'esteh'));
  assert(!r.build(s, 1, 'esteh'), 'petak belum dibeli');
  assert(r.buyLot(s, 1));
  assert(r.build(s, 1, 'gulali'), 'lapak kecil boleh di petak besar');
  assert(r.demolish(s, 1));
  assert.equal(s.stalls[1], null);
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
  assert.deepEqual(r.load(JSON.stringify(s)), s);
  for (const bad of [null, 'x', '{}', JSON.stringify({ ...s, stalls: [1] })]) assert.deepEqual(r.load(bad), r.newState());
  const old = r.load(JSON.stringify({ money: 1000, day: 4, stalls: [{ type: 'esteh' }, null] }));
  assert.equal(old.money, 51000);
  assert.equal(old.day, 4);
});

test('laporan malam: sebab batal beli, uang hari itu, dan saran', () => {
  const s = r.newState();
  r.build(s, 0, 'esteh');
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
