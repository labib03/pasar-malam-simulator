// Halaman Riwayat.
import { GOODS, ITEMS } from '../../rules/constants.js';
import { CITIES } from '../../rules/places.js';
import { goodFrame, icon, rp } from '../dom.js';

// Rekap penjualan dari hari-hari sebelumnya.
export function historyView(s) {
  const el = (tag, className, ...children) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  };
  const days = s.history;
  if (!days.length) return el('p', '', 'Belum ada catatan. Rekap muncul setelah pasar malam pertama tutup.');

  const sum = key => days.reduce((total, d) => total + d[key], 0);
  const best = days.reduce((a, d) => (d.revenue > a.revenue ? d : a));
  const tile = (name, value, note) => el('div', 'tile', el('span', '', name), el('strong', '', value), el('small', '', note));
  const tiles = el('div', 'tiles',
    tile('Total omzet', rp(sum('revenue')), `${days.length} malam tercatat`),
    tile('Rata-rata per malam', rp(Math.round(sum('revenue') / days.length)), `laba kotor ${rp(Math.round((sum('revenue') - sum('cost')) / days.length))}`),
    tile('Malam terbaik', rp(best.revenue), `hari ke-${best.day}, ${CITIES[best.city].name}`),
    tile('Total terjual', sum('sold').toLocaleString('id-ID'), `dari ${sum('visitors').toLocaleString('id-ID')} pengunjung`));

  const recent = days.slice(-14), top = Math.max(1, ...recent.map(d => d.revenue));
  const chart = el('div', 'bars', ...recent.map(d => {
    const bar = el('span', 'bar-col', el('i', ''), el('small', '', String(d.day)));
    bar.firstChild.style.height = `${Math.round((d.revenue / top) * 100)}%`;
    bar.title = `Hari ${d.day}: ${rp(d.revenue)}`;
    return bar;
  }));
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', `Omzet ${recent.length} malam terakhir, tertinggi ${rp(top)}. Rinciannya ada di tabel.`);

  const sales = {};
  days.forEach(d => Object.entries(d.items).forEach(([type, v]) => {
    sales[type] ??= { sold: 0, revenue: 0 };
    sales[type].sold += v.sold;
    sales[type].revenue += v.revenue;
  }));
  const table = (headers, rows) => {
    const node = el('table', '');
    const head = node.createTHead().insertRow();
    headers.forEach(h => head.append(el('th', '', h)));
    const body = node.createTBody();
    rows.forEach(cells => {
      const row = body.insertRow();
      cells.forEach(c => row.insertCell().append(c));
    });
    return node;
  };
  const panel = (title, ...children) => el('section', 'panel', el('h3', '', title), ...children);

  const REASONS = [['soldOut', 'Bahan habis'], ['pricey', 'Kemahalan'], ['queued', 'Antre terlalu lama'], ['browsing', 'Cuma lihat-lihat']];
  const left = d => REASONS.reduce((n, [k]) => n + (d[k] ?? 0), 0);
  const spoiledValue = list => list.reduce((n, x) => n + x.value, 0);

  const everyone = Math.max(1, sum('visitors'));
  const reasons = table(['Alasan pulang tanpa beli', 'Orang', 'Dari pengunjung'], REASONS.map(([k, name]) => {
    const n = days.reduce((total, d) => total + (d[k] ?? 0), 0);
    return [name, n.toLocaleString('id-ID'), `${Math.round((n / everyone) * 100)}%`];
  }));

  const waste = {};
  days.forEach(d => (d.spoiled ?? []).forEach(x => {
    waste[x.item] ??= { qty: 0, value: 0 };
    waste[x.item].qty += x.qty;
    waste[x.item].value += x.value;
  }));
  const wasteRows = Object.entries(waste);
  const wasted = wasteRows.length
    ? table(['Bahan', 'Basi', 'Kerugian'], wasteRows.map(([k, v]) => [el('span', 'stall', icon(`icon_${k}`, 24), ITEMS[k].name), String(v.qty), rp(v.value)]))
    : el('p', '', 'Belum ada bahan yang basi.');

  const dayDetail = (d, n) => {
    const missed = d.soldOut + d.pricey + d.queued;
    const basi = d.spoiled?.reduce((total, x) => total + x.qty, 0);
    const node = el('details', 'day', el('summary', '', el('strong', '', `Hari ${d.day}, ${CITIES[d.city].name}`),
      el('span', '', rp(d.revenue)), el('span', missed ? 'down' : '', `${missed} kecewa`), el('span', basi ? 'down' : '', basi === undefined ? '' : `${basi} basi`)));
    node.open = !n;
    const facts = el('dl', 'ledger');
    const fact = (name, value) => facts.append(el('dt', '', name), el('dd', '', value));
    fact('Pembeli', `${d.sold} dari ${d.visitors}`);
    fact('Laba kotor', rp(d.revenue - d.cost));
    fact('Pengeluaran', rp(d.spent));
    fact('Uang akhir', rp(d.money));
    fact('Reputasi', `★ ${d.rep}`);
    node.append(facts);

    node.append(el('h4', '', `Kenapa ${left(d)} orang pulang tanpa beli`), table(['Alasan', 'Orang'], REASONS.filter(([k]) => d[k] !== undefined).map(([k, name]) => [name, String(d[k])])));
    const stalls = Object.entries(d.items).filter(([, v]) => v.soldOut || v.pricey || v.queued);
    if (stalls.length) {
      node.append(el('h4', '', 'Di lapak mana'), table(['Lapak', 'Habis', 'Mahal', 'Antre'],
        stalls.map(([type, v]) => [GOODS[type].name, String(v.soldOut), String(v.pricey), String(v.queued)])));
    }
    node.append(el('h4', '', 'Stok basi'));
    if (!d.spoiled) node.append(el('p', '', 'Rincian hari ini belum tercatat.'));
    else if (!d.spoiled.length) node.append(el('p', '', 'Tidak ada yang basi.'));
    else node.append(table(['Bahan', 'Jumlah', 'Kerugian'], d.spoiled.map(x => [ITEMS[x.item].name, String(x.qty), rp(x.value)])),
      el('p', 'down', `Total kerugian ${rp(spoiledValue(d.spoiled))}`));
    if (d.tips.length) node.append(el('h4', '', 'Catatan dan saran'), el('ul', 'tips', ...d.tips.map(t => el('li', '', t))));
    return node;
  };

  return el('div', 'report', tiles,
    panel(`Omzet ${recent.length} malam terakhir (tertinggi ${rp(top)})`, chart),
    panel('Jualan terlaris', table(['Lapak', 'Terjual', 'Omzet'], Object.entries(sales).sort((a, b) => b[1].revenue - a[1].revenue)
      .map(([type, v]) => [el('span', 'stall', icon(goodFrame(type), 24), GOODS[type].name), String(v.sold), rp(v.revenue)]))),
    el('div', 'columns', panel('Kenapa pelanggan pulang (semua hari)', reasons), panel('Stok basi (semua hari)', wasted)),
    panel('Catatan per hari (ketuk untuk rincian)', ...[...days].reverse().map(dayDetail)));
}
