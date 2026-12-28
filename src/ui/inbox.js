// Lonceng: semua yang sifatnya informasi (kabar, Koran Pagi, agenda, riwayat).
import { MISSIONS } from '../rules/missions.js';
import { morningNews } from '../rules/news.js';
import { GOODS } from '../rules/constants.js';
import { eventOn, upcoming } from '../rules/events.js';
import { forecast, today, tasteHint } from '../rules/insights.js';
import { payday } from '../rules/conditions.js';
import { $, clock, redraw, rp } from './dom.js';
import { checklist } from './views/agenda.js';
import { calendarView } from './views/calendar.js';
import { eventNotice } from '../rules/calendar.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

export const INBOX_TABS = [['inbox', 'Kabar'], ['hari', 'Hari ini'], ['koran', 'Koran Pagi'], ['agenda', 'Kalender']];

const percent = value => `${value > 1 ? '+' : '−'}${Math.round(Math.abs(value - 1) * 100)}%`;

// Rincian dari baris cuaca di papan jam.
function todayView(s) {
  const t = today(s), pay = payday(s.day), buyers = forecast(s), now = eventOn(s.day), next = upcoming(s.day);
  const panel = (title, ...children) => el('article', 'panel', el('h3', '', title), ...children);
  const line = text => el('p', 'small', text);
  const row = (name, value) => el('p', 'between small', el('span', '', name), el('strong', '', value));
  return [
    ...(tasteHint(s) ? [panel('Selera pembeli', line(tasteHint(s)))] : []),
    panel('Cuaca', line(`${t.weather.icon} ${t.weather.name}. ${t.weather.tip}`),
      ...(t.wanted.length ? [line(`Paling dicari: ${t.wanted.map(w => `${GOODS[w.type].name} (${w.value}×)`).join(', ')}.`)] : [])),
    panel('Kalender', line(pay === 'muda' ? 'Tanggal muda: dompet pembeli masih tebal.' : pay === 'tua' ? 'Tanggal tua: pembeli berhemat.' : 'Tanggal pertengahan: biasa saja.'),
      ...(t.bazaar ? [line(`${t.bazaar.name}: ${t.bazaar.tip}`)] : []),
      ...(t.tomorrow && t.tomorrow !== t.bazaar ? [line(`Besok: ${t.tomorrow.name}. ${t.tomorrow.tip}`)] : []),
      line(now ? `Acara hari ini: ${now.name}. Cek persiapannya di tab Kalender.` : next ? `${next.event.name} ${next.ahead} hari lagi.` : 'Belum ada acara dekat.')),
    panel('Pengaruh ke pembeli', ...(t.lines.length ? t.lines.map(f => row(f.name, percent(f.value))) : [line('Tidak ada pengaruh khusus.')])),
    panel('Malam ini', row('Perkiraan pembeli', buyers.expected ? `${buyers.low}–${buyers.high}` : 'belum ada lapak buka'),
      row('Jam buka', '17.00–23.00'), row('Paling ramai', `sekitar ${t.peak}.00`)),
  ];
}
const LOG_MAX = 30, TOAST_MAX = 2, TOAST_MS = 5000;

export const inboxMethods = {
  // shortcut: riwayat pesan hanya untuk sesi ini; simpan di state kalau pemain memintanya.
  log: [],

  unread: true,

  // Satu tempat untuk semua pesan. Kabar diketuk untuk membuka lonceng, petunjuk cukup ditutup.
  // Selama laporan atau konfirmasi terbuka ia menunggu.
  toast(text, kind = 'news') {
    const box = $('notices'), node = el('button', `toast ${kind}`, text);
    node.onclick = () => { node.remove(); if (kind === 'news') this.select({ kind: 'inbox' }); };
    // Petunjuk lama dan pesan yang sama diganti, supaya tidak menumpuk.
    [...box.children].filter(o => o.textContent === text || (kind === 'hint' && o.classList.contains('hint'))).forEach(o => o.remove());
    box.append(node);
    while (box.children.length > TOAST_MAX) box.firstChild.remove();
    const leave = () => {
      if ($('popup').open || $('confirm').open) return setTimeout(leave, 1000);
      node.classList.add('out');
      setTimeout(() => node.remove(), 200);
    };
    setTimeout(leave, TOAST_MS);
  },

  // Kejadian yang layak diingat: muncul sebagai toast, lalu tersimpan di lonceng.
  notify(text) {
    this.toast(text);
    this.log = [{ text, at: `Hari ${this.state.day}, ${clock(this.state.time)}` }, ...this.log].slice(0, LOG_MAX);
    this.unread = !INBOX_TABS.some(([kind]) => kind === this.selected?.kind);
  },

  calendar: {},

  // Spanduk besar untuk acara: tetap tampil sampai ditutup, tanpa menghentikan permainan.
  banner() {
    const s = this.state, box = $('banner'), notice = eventNotice(s.day);
    const id = notice && `${s.day}:${notice.event.id}`;
    const shown = notice && id !== this.bannerClosed ? `${id}:${notice.event.needs(s).map(n => +n.ok).join('')}` : '';
    if (shown === this.shownBanner) return;
    this.shownBanner = shown;
    box.hidden = !shown;
    if (!shown) return box.replaceChildren();
    const { event, ahead } = notice;
    const open = el('button', 'primary', 'Lihat kalender'), close = el('button', '', 'Tutup');
    close.onclick = () => { this.bannerClosed = id; this.banner(); };
    open.onclick = () => {
      this.calendar = { day: s.day + ahead, month: Math.floor((s.day + ahead - 1) / 30) };
      close.onclick();
      this.select({ kind: 'agenda' });
    };
    box.replaceChildren(el('p', 'banner-when', ahead ? `${ahead} hari lagi` : 'Hari ini!'), el('h2', '', event.name), el('p', 'small', event.tip),
      checklist(event, s), el('div', 'banner-actions', open, close));
  },

  bell() {
    const open = INBOX_TABS.some(([kind]) => kind === this.selected?.kind);
    this.select(open ? null : { kind: 'inbox' });
  },

  inboxSheet(box, title, note, kind) {
    const s = this.state;
    if (kind !== 'hari') this.unread = false;
    title('Kabar pasar');
    note('');
    this.tabs(box, INBOX_TABS);
    this.button(box, 'Riwayat penjualan', () => this.showHistory(), 'wide');
    const wrap = el('div', 'wide feed');
    box.append(wrap);

    if (kind === 'agenda') return wrap.append(calendarView(s, this.calendar));
    if (kind === 'hari') return wrap.append(...todayView(s));
    if (kind === 'koran') {
      const news = morningNews(s);
      return wrap.append(...(news.length ? news.map(n => el('article', 'panel', el('h3', '', n.title), el('p', 'small', n.text))) : [el('p', 'small', 'Hari ini tidak ada berita.')]));
    }

    const player = el('button', 'card-link'), buyers = el('button', 'card-link'), mission = el('p', 'panel'), lost = el('p', 'panel'), list = el('ul', 'tips');
    player.onclick = () => this.select({ kind: 'player' });
    buyers.onclick = () => this.select({ kind: 'advice' });
    let shown;
    const fill = () => {
      const rank = $('rank-text').textContent, note = $('rank-note').textContent, crowd = $('buyers-text').textContent;
      redraw(player, `${rank}|${note}`, () => [el('strong', '', rank), el('small', '', note)]);
      redraw(buyers, crowd, () => [el('strong', '', 'Pembeli'), el('small', '', crowd)]);
      const m = MISSIONS[s.mission];
      mission.replaceChildren(el('strong', '', 'Misi: '), m ? `${m.text}. Hadiah ${rp(m.reward)}` : 'Semua misi selesai.');
      // Alasan pembeli pergi malam ini, supaya bisa langsung ditindak.
      const gone = [['queued', 'antre'], ['soldOut', 'stok habis'], ['pricey', 'kemahalan']].filter(([key]) => s.night[key]);
      lost.hidden = !gone.length;
      lost.replaceChildren(el('strong', '', 'Pergi tanpa beli: '), gone.map(([key, label]) => `${s.night[key]} ${label}`).join(', '));
      if (shown !== this.log) {
        shown = this.log;
        list.replaceChildren(...(this.log.length ? this.log.map(x => el('li', '', el('small', '', x.at), x.text)) : [el('li', '', 'Belum ada pesan.')]));
      }
    };
    fill();
    wrap.append(player, buyers, mission, lost, list);
    this.live = { stats: wrap, fill };
  },
};
