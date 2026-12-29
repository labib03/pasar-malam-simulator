// Laporan penutupan malam.
import { GOODS, ITEMS } from '../../rules/constants.js';
import { eventOn, upcoming } from '../../rules/events.js';
import { cityOf } from '../../rules/places.js';
import { ui } from '../core.js';
import { goodFrame, icon, meter, rp } from '../dom.js';
import { agendaView } from './agenda.js';
import { RANKS, levelOf } from '../../rules/progress.js';
import { GUESTS } from '../../rules/guests.js';

export function reportView(e) {
  const el = (tag, className, ...children) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  };
  const panel = (title, ...children) => el('section', 'panel', el('h3', '', title), ...children);
  const percent = n => (e.visitors ? Math.round((n / e.visitors) * 100) : 0);
  const m = e.money;
  const goalMoney = cityOf(ui.state).target;

  // Angka utama. Perubahan dari kemarin ditulis, tidak hanya diberi warna.
  const delta = (now, before) => {
    if (!before) return el('small', '', 'malam pertama');
    const p = Math.round(((now - before) / before) * 100);
    return el('small', p > 0 ? 'up' : p < 0 ? 'down' : '', p ? `${p > 0 ? '▲' : '▼'} ${Math.abs(p)}% dari kemarin` : 'sama dengan kemarin');
  };
  const tile = (name, value, note) => el('div', 'tile', el('span', '', name), el('strong', '', value), note);
  const busiest = e.hours.indexOf(Math.max(...e.hours));
  const tiles = el('div', 'tiles',
    tile('Omzet', rp(e.revenue), delta(e.revenue, e.last?.revenue)),
    tile('Laba kotor', rp(e.revenue - e.cost), el('small', '', 'omzet dikurangi modal')),
    tile('Pembeli', `${e.sold} dari ${e.visitors}`, e.forecast ? el('small', '', `ramalan ${e.forecast} pengunjung`) : delta(e.sold, e.last?.sold)),
    tile('EXP', `+${e.xp.toLocaleString('id-ID')}`, el('small', e.levels ? 'up' : '', e.levels ? `naik ${e.levels} level!` : `level ${levelOf(ui.state)}`)),
    tile('Jam teramai', e.visitors ? `${17 + busiest}.00` : '-', el('small', '', `${e.hours[busiest]} pengunjung`)));

  // Satu bilah: semua pengunjung dibagi menurut hasilnya.
  const outcomes = [['Jadi beli', e.sold, 'ok'], ['Bahan habis', e.soldOut, 'empty'], ['Antre lama', e.queued, 'wait'], ['Kemahalan', e.pricey, 'pricey'], ['Cuma lihat', e.browsing, 'look']];
  const stack = el('div', 'stack', ...outcomes.filter(([, n]) => n).map(([name, n, kind]) => {
    const part = el('span', kind);
    part.style.flexGrow = n;
    part.title = `${name}: ${n}`;
    return part;
  }));
  stack.setAttribute('aria-hidden', 'true');
  const legend = el('ul', 'legend', ...outcomes.map(([name, n, kind]) =>
    el('li', '', el('i', kind), el('span', '', name), el('strong', '', String(n)), el('small', '', `${percent(n)}%`))));

  const table = el('table');
  const head = table.createTHead().insertRow();
  ['Lapak', 'Laku', 'Omzet', 'Untung', 'Habis', 'Antre', 'Mahal'].forEach(name => head.append(el('th', '', name)));
  const body = table.createTBody();
  e.rows.forEach(r => {
    const row = body.insertRow();
    row.insertCell().append(el('span', 'stall', icon(goodFrame(r.type), 24), r.count > 1 ? `${GOODS[r.type].name} ×${r.count}` : GOODS[r.type].name));
    [`${r.sold}/${r.visitors}`, rp(r.revenue), rp(r.revenue - r.cost), r.soldOut, r.queued, r.pricey].forEach((v, n) => {
      const cell = row.insertCell();
      cell.textContent = v;
      if (n > 2) cell.className = v ? 'bad' : 'zero';
    });
  });

  const ledger = el('dl', 'ledger');
  const line = (name, value, className = '') => ledger.append(el('dt', className, name), el('dd', className, value));
  line('Uang awal hari', rp(m.start));
  line('Penjualan', `+ ${rp(e.revenue)}`, 'up');
  if (m.rewards) line('Hadiah misi', `+ ${rp(m.rewards)}`, 'up');
  if (m.refund) line('Bongkar lapak', `+ ${rp(m.refund)}`, 'up');
  if (m.supplies) line('Bahan dan ongkir', `− ${rp(m.supplies)}`, 'down');
  if (m.invest) line('Lahan, lapak, fasilitas', `− ${rp(m.invest)}`, 'down');
  if (m.bills) line('Sewa, gaji, dan cicilan', `− ${rp(m.bills)}`, 'down');
  if (m.loan) line('Pinjaman koperasi', `+ ${rp(m.loan)}`, 'up');
  if (m.branches) line('Setoran cabang', `+ ${rp(m.branches)}`, 'up');
  if (m.sahamJual) line('Jual saham', `+ ${rp(m.sahamJual)}`, 'up');
  if (m.sahamBeli) line('Beli saham', `− ${rp(m.sahamBeli)}`, 'down');
  if (m.other) line('Parkir, sewa, dividen, bantuan', `+ ${rp(m.other)}`, 'up');
  line('Uang sekarang', rp(m.end), 'total');

  const goal = el('progress');
  goal.max = goalMoney;
  goal.value = m.end;
  goal.setAttribute('aria-label', 'Menuju target');
  const progress = panel('Perkembangan',
    el('p', 'between', el('span', '', `Target ${rp(goalMoney)}`), el('strong', '', `${Math.min(100, Math.floor((m.end / goalMoney) * 100))}%`)),
    goal,
    el('p', 'between', el('span', '', 'Reputasi'),
      el('strong', e.repChange > 0 ? 'up' : e.repChange < 0 ? 'down' : '', `★ ${e.rep} (${e.repChange > 0 ? 'naik' : e.repChange < 0 ? 'turun' : 'tetap'})`)));
  if (e.mission) progress.append(el('p', 'badge', `Misi selesai: ${e.mission.text}`));
  if (e.spoiled.length) progress.append(el('p', 'between', el('span', '', 'Basi semalam'),
    el('strong', 'down', e.spoiled.map(x => `${x.qty} ${ITEMS[x.item].name}`).join(', '))));

  if (e.debt) progress.append(el('p', 'between', el('span', '', 'Utang koperasi'), el('strong', 'down', rp(e.debt))));
  if (e.agenda) progress.append(el('p', 'badge', e.agenda.won ? `${e.agenda.name} sukses! +${rp(e.agenda.reward)}` : `${e.agenda.name}: bonus terlewat`));
  if (e.agenda?.tamu) progress.append(el('p', 'between', el('span', '', 'Mampir dari Lapangan Acara'), el('strong', '', `${e.agenda.tamu} orang`)));

  const k = e.kondisi;
  const left = el('div', 'column', panel('Hasil kunjungan', stack, legend));
  if (e.libur) left.prepend(panel('Malam libur', el('p', '', 'Pasar tutup. Penjual beristirahat dan lapak dibersihkan.')));
  if (e.notes.length) left.prepend(panel('Peristiwa malam ini', el('ul', 'tips', ...e.notes.map(t => el('li', '', t)))));
  left.append(panel('Kondisi pasar', meter('Kebersihan', k.bersih), meter('Hubungan warga', k.warga), meter('Tenaga penjual', 100 - k.lelah),
    el('p', 'between', el('span', '', 'Izin keramaian'), el('strong', k.izin <= 2 ? 'down' : '', k.izin > 0 ? `${k.izin} malam lagi` : 'habis'))));
  if (e.rows.length) left.append(panel('Per lapak', table));
  const right = el('div', 'column',
    panel('Saran untuk besok', el('ul', 'tips', ...e.tips.filter(t => !e.notes.includes(t)).map(t => el('li', '', t)))),
    ...(upcoming(ui.state.day - 1) || eventOn(ui.state.day) ? [panel('Agenda', ...agendaView(ui.state))] : []),
    panel('Uang hari ini', ledger));
  const bonus = [
    e.exam && el('p', 'badge', e.exam.passed ? `Lulus Malam Ujian! Pangkat ${e.exam.rank}: ${RANKS[e.exam.rank - 1]}` : 'Belum lulus Malam Ujian. Coba lagi 3 hari lagi.'),
    e.target && el('p', 'badge', `Target harian tercapai: +${rp(e.target.money)}${e.target.coins ? `, +${e.target.coins} koin` : ''}`),
    ...e.awards.map(name => el('p', 'badge', `Pencapaian: ${name}`)),
    ...e.guests.map(id => el('p', 'badge', `Tamu istimewa: ${GUESTS[id].name} mampir.`)),
  ].filter(Boolean);
  if (bonus.length) right.prepend(panel('Kabar juragan', ...bonus));
  if (e.reviews.length) right.append(panel('Kata pembeli', el('ul', 'tips', ...e.reviews.map(r => el('li', '', `${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)} ${r.text}`))), el('p', 'small', 'Balas di Ponsel, aplikasi Ulasan.')));
  left.append(progress);
  return el('div', 'report', tiles, el('div', 'columns', left, right));
}
