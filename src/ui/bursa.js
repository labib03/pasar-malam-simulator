// Bursa Pasar: daftar saham, grafik 14 hari, beli dan jual.
import { BURSA_RANK, DIVIDEND_DAYS, STOCKS, STOCK_FEE, buyCost, buyStock, capitalLimit, change, invested, maxBuy, portfolioValue, sellStock, sellValue, stockPrice } from '../rules/stocks.js';
import { rp } from './dom.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

function sparkline(id, day) {
  const prices = Array.from({ length: Math.min(14, day) }, (_, n) => stockPrice(id, day - Math.min(14, day) + 1 + n));
  const low = Math.min(...prices), span = Math.max(...prices) - low || 1, ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'), line = document.createElementNS(ns, 'polyline');
  svg.setAttribute('viewBox', '0 0 100 28');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'spark');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Harga ${prices.length} hari terakhir, ${rp(low)} sampai ${rp(low + span)}`);
  line.setAttribute('points', prices.map((p, n) => `${(n / Math.max(1, prices.length - 1)) * 100},${26 - ((p - low) / span) * 24}`).join(' '));
  svg.append(line);
  return svg;
}

export const bursaMethods = {
  bursaSheet(box, title, note) {
    const s = this.state;
    title('Bursa Pasar');
    if (s.rank < BURSA_RANK) return note(`Terbuka di pangkat ${BURSA_RANK}. Lulus Malam Ujian untuk naik pangkat.`);
    note(`Perusahaan fiktif. Harga berubah tiap hari, biaya ${STOCK_FEE * 100}% tiap transaksi, dividen tiap ${DIVIDEND_DAYS} hari. Bisa rugi.`);
    const worth = portfolioValue(s), paid = invested(s);
    box.append(el('p', 'wide small', `Modal tertanam ${rp(paid)} dari batas ${rp(capitalLimit(s))} (naik bersama Balai). Nilai sekarang ${rp(worth)}.`));
    STOCKS.forEach(x => {
      const price = stockPrice(x.id, s.day), move = change(x.id, s.day), hold = s.saham[x.id];
      const card = el('section', 'panel wide offer', el('h3', '', `${x.name} (${x.code})`),
        el('p', 'quote', el('strong', '', rp(price)), el('span', move >= 0 ? 'up' : 'down', `${move >= 0 ? '▲' : '▼'} ${Math.abs(move * 100).toFixed(1)}%`)),
        sparkline(x.id, s.day));
      if (hold) {
        const gain = sellValue(s, x.id, hold.n) - hold.modal;
        card.append(el('p', `small ${gain >= 0 ? 'up' : 'down'}`, `Punya ${hold.n} lembar. Kalau dijual sekarang: ${gain >= 0 ? 'untung' : 'rugi'} ${rp(Math.abs(gain))}.`));
      }
      const actions = el('div', 'offer-actions'), max = maxBuy(s, x.id);
      const quarter = Math.min(max, Math.floor(capitalLimit(s) / 4 / price));
      [...new Set([quarter, max])].filter(n => n > 0).forEach(n => this.button(actions, `Beli ${n} lbr ${rp(buyCost(s, x.id, n))}`,
        () => this.ask(`Beli ${n} lembar ${x.code}?`, buyCost(s, x.id, n), () => this.act(buyStock(s, x.id, n), `${n} lembar ${x.code} dibeli.`, 'Tidak bisa dibeli.'), 'Harga saham bisa turun.'), 'primary'));
      if (hold) [...new Set([Math.ceil(hold.n / 2), hold.n])].forEach(n => this.button(actions, `Jual ${n} lbr ${rp(sellValue(s, x.id, n))}`, () => {
        if (window.confirm(`Jual ${n} lembar ${x.code} seharga ${rp(sellValue(s, x.id, n))}?`)) this.act(sellStock(s, x.id, n), `${n} lembar ${x.code} dijual.`);
      }, 'gold'));
      if (!actions.children.length) actions.append(el('p', 'small', paid >= capitalLimit(s) - price ? 'Batas modal penuh.' : 'Uang belum cukup.'));
      card.append(actions);
      box.append(card);
    });
  },
};
