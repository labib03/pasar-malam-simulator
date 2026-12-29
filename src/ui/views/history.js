// Riwayat penjualan: sepuluh malam terakhir sebagai deretan tenda. Ketuk tenda untuk karcis malam itu,
// ketuk jualan di rak untuk melihat perjalanannya dari malam ke malam.
import { sfx } from '../../audio.js';
import { GOODS, HISTORY_DAYS, ITEMS } from '../../rules/constants.js';
import { WEEKDAYS, dateLabel, dateOf } from '../../rules/calendar.js';
import { eventOn } from '../../rules/events.js';
import { CITIES } from '../../rules/places.js';
import { goodFrame, icon, rp } from '../dom.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};
const count = n => n.toLocaleString('id-ID');
const people = n => `${count(n)} orang`;
const upset = v => (v.soldOut ?? 0) + (v.pricey ?? 0) + (v.queued ?? 0);

// of = angka satu malam, atau satu jualan di malam itu. Laba per jualan tidak tercatat.
const SHOWS = {
  omzet: { name: 'Omzet', of: v => v.revenue, text: rp },
  laba: { name: 'Laba', of: v => v.revenue - v.cost, text: rp, wholeOnly: true },
  beli: { name: 'Terjual', of: v => v.sold, text: count },
  kecewa: { name: 'Kecewa', of: upset, text: people },
};
const OUTCOMES = [['sold', 'Jadi beli', 'ok'], ['soldOut', 'Bahan habis', 'empty'], ['queued', 'Antre lama', 'wait'], ['pricey', 'Kemahalan', 'pricey'], ['browsing', 'Cuma lihat', 'look']];

export function historyView(s) {
  const nights = s.history;
  if (!nights.length) return el('p', '', 'Belum ada catatan. Tenda pertama berdiri setelah pasar malam pertamamu tutup.');

  const view = { at: nights.length - 1, show: 'omzet', type: null, why: null };
  const root = el('div', 'report riwayat');
  const valueOf = d => { const v = view.type ? d.items[view.type] : d; return v ? Math.max(0, SHOWS[view.show].of(v)) : 0; };
  const button = (className, onclick, ...children) => Object.assign(el('button', className, ...children), { type: 'button', onclick });
  const change = patch => { sfx('tap'); Object.assign(view, patch); draw(); };

  // ---------- pilihan ukuran ----------
  const tabs = el('div', 'riwayat-tabs', ...Object.entries(SHOWS).map(([id, x]) => Object.assign(button('', () => change({ show: id }), x.name), { value: id })));
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Yang ditampilkan');

  // ---------- deretan tenda ----------
  const when = el('span'), amount = el('strong'), versus = el('span'), usual = el('span'), average = el('div', 'tenda-rata');
  const booths = nights.map((d, n) => {
    const { weekday, date } = dateOf(d.day), tent = el('span', 'tenda-badan');
    const node = button('tenda', () => n !== view.at && change({ at: n, why: null }), el('span', 'tenda-ruang', tent), el('small', '', WEEKDAYS[weekday].slice(0, 3)), el('b', '', String(date)));
    if (eventOn(d.day)) node.classList.add('acara');
    return { node, tent };
  });
  const row = el('div', 'tenda-baris', ...booths.map(b => b.node), average);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Pilih malam');
  // Geser jari atau tetikus sepanjang deretan untuk menelusuri malam.
  row.onpointermove = e => {
    if (!e.buttons) return;
    const n = booths.findIndex(b => b.node === document.elementFromPoint(e.clientX, e.clientY)?.closest('.tenda'));
    if (n >= 0 && n !== view.at) change({ at: n, why: null });
  };
  row.onkeydown = e => {
    const n = view.at + ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0);
    if (n === view.at || !nights[n]) return;
    e.preventDefault();
    change({ at: n, why: null });
    booths[n].node.focus();
  };
  const scene = el('section', 'lapak-malam', el('header', '', el('p', '', when, amount), el('p', '', versus, usual)), row);

  function drawScene() {
    const show = SHOWS[view.show], values = nights.map(valueOf), top = Math.max(1, ...values), mean = values.reduce((a, b) => a + b, 0) / values.length;
    const now = values[view.at], before = values[view.at - 1];
    [...tabs.children].forEach(b => {
      b.setAttribute('aria-pressed', b.value === view.show);
      b.disabled = !!view.type && !!SHOWS[b.value].wholeOnly;
    });
    booths.forEach(({ node, tent }, n) => {
      tent.style.transform = `translateY(${(1 - values[n] / top) * 100}%)`;
      node.classList.toggle('kosong', !values[n]);
      node.setAttribute('aria-pressed', n === view.at);
      node.setAttribute('aria-label', `${dateLabel(nights[n].day)}: ${show.name} ${show.text(values[n])}`);
    });
    when.textContent = `${dateLabel(nights[view.at].day)}${view.type ? `, ${GOODS[view.type].name}` : ''}`;
    amount.textContent = show.text(now);
    const p = before ? Math.round(((now - before) / before) * 100) : null;
    versus.textContent = p === null ? '' : p ? `${p > 0 ? '▲' : '▼'} ${Math.abs(p)}% dari malam sebelumnya` : 'Sama dengan malam sebelumnya';
    average.style.transform = `translateY(${-(mean / top) * 100}%)`;
    usual.textContent = `Garis putus: rata-rata ${show.text(Math.round(mean))}`;
    average.hidden = usual.hidden = nights.length < 2;
  }

  // ---------- karcis malam terpilih ----------
  const ticket = el('article', 'karcis');
  function drawTicket() {
    const d = nights[view.at], event = eventOn(d.day), outcomes = OUTCOMES.filter(([k]) => d[k]);
    const reason = ([k, name, kind]) => {
      const b = button('sebab', () => change({ why: view.why === k ? null : k }), el('i', kind), el('span', '', name), el('strong', '', count(d[k])));
      b.setAttribute('aria-expanded', view.why === k);
      const list = Object.entries(d.items).filter(([, v]) => v[k]).sort((a, b) => b[1][k] - a[1][k]);
      return view.why !== k ? [b] : [b, el('p', 'sebab-rinci', list.length ? list.map(([type, v]) => `${GOODS[type].name} ${count(v[k])}`).join(', ') : 'Rincian per lapak tidak dicatat.')];
    };
    const stack = el('div', 'stack', ...outcomes.map(([k, , kind]) => { const part = el('span', kind); part.style.flexGrow = d[k]; return part; }));
    stack.setAttribute('aria-hidden', 'true');
    const ledger = el('dl', 'ledger');
    [['Omzet', rp(d.revenue)], ['Modal bahan', `− ${rp(d.cost)}`], ['Laba kotor', rp(d.revenue - d.cost), 'total'], ['Keluar hari itu', rp(d.spent)], ['Uang saat tutup', rp(d.money)], ['Reputasi', `★ ${d.rep}`]]
      .forEach(([name, value, kind = '']) => ledger.append(el('dt', kind, name), el('dd', kind, value)));
    const spoiled = d.spoiled ?? [];
    ticket.replaceChildren(
      el('header', '', el('h3', '', dateLabel(d.day)), el('p', 'small', [`Hari ke-${d.day}`, CITIES[d.city].name, event?.name].filter(Boolean).join(' · '))),
      ...(d.visitors ? [el('p', 'karcis-inti', el('strong', '', people(d.visitors)), ' datang, ', el('strong', '', count(d.sold)), ' jualan laku'), stack, el('div', 'sebab-daftar', ...outcomes.flatMap(reason))]
        : [el('p', 'karcis-inti', 'Tidak ada pengunjung malam itu.')]),
      el('hr'), ledger);
    if (spoiled.length) {
      ticket.append(el('p', 'basi', el('span', 'down', `Basi ${rp(spoiled.reduce((n, x) => n + x.value, 0))}`),
        ...spoiled.map(x => { const chip = el('span', 'basi-bahan', icon(`icon_${x.item}`, 20), `${x.qty}`); chip.title = ITEMS[x.item].name; chip.setAttribute('aria-label', `${x.qty} ${ITEMS[x.item].name}`); return chip; })));
    }
    if (d.tips.length) ticket.append(el('details', '', el('summary', '', `Catatan malam itu (${d.tips.length})`), el('ul', 'tips', ...d.tips.map(t => el('li', '', t)))));
  }

  // ---------- rak jualan ----------
  const total = {};
  nights.forEach(d => Object.entries(d.items).forEach(([type, v]) => {
    const t = (total[type] ??= { sold: 0, revenue: 0, upset: 0 });
    t.sold += v.sold;
    t.revenue += v.revenue;
    t.upset += upset(v);
  }));
  const goods = Object.entries(total).sort((a, b) => b[1].revenue - a[1].revenue);
  const shelf = goods.map(([type, v]) => {
    const fill = el('i', 'rak-isi');
    fill.style.transform = `scaleX(${v.revenue / Math.max(1, goods[0][1].revenue)})`;
    const node = button('rak-baris', () => change(view.type === type ? { type: null } : { type, show: SHOWS[view.show].wholeOnly ? 'omzet' : view.show }),
      fill, icon(goodFrame(type), 30), el('span', '', GOODS[type].name, el('small', '', `${count(v.sold)} laku${v.upset ? `, ${count(v.upset)} kecewa` : ''}`)), el('strong', '', rp(v.revenue)));
    return { type, node };
  });
  const all = button('rak-semua', () => change({ type: null }), 'Tampilkan semua lapak');
  const rack = el('section', 'rak', el('h3', '', 'Rak jualan'), el('p', 'small', 'Ketuk satu jualan untuk melihat naik turunnya di deretan tenda.'), ...shelf.map(x => x.node), all);

  // ---------- pembuka ----------
  const best = nights.reduce((a, d, n) => (d.revenue > nights[a].revenue ? n : a), 0), sum = nights.reduce((n, d) => n + d.revenue, 0);
  const intro = el('p', 'riwayat-buka', el('strong', '', rp(sum)), ` dari ${nights.length} malam terakhir. Malam terbaik `,
    button('tautan', () => change({ at: best, show: 'omzet', type: null, why: null }), dateLabel(nights[best].day)),
    s.rekor.revenue > nights[best].revenue ? `; rekormu ${rp(s.rekor.revenue)} semalam.` : ', sekaligus rekormu.');

  function draw() {
    drawScene();
    drawTicket();
    shelf.forEach(({ type, node }) => node.setAttribute('aria-pressed', type === view.type));
    all.hidden = !view.type;
  }
  draw();
  root.append(intro, tabs, scene, el('div', 'riwayat-bawah', ticket, rack));
  const notes = [nights.some(d => eventOn(d.day)) && 'Atap hijau: malam ada acara.', nights.length === HISTORY_DAYS && `Hanya ${HISTORY_DAYS} malam terakhir yang disimpan.`].filter(Boolean);
  if (notes.length) root.append(el('p', 'small riwayat-kaki', notes.join(' ')));
  return root;
}
