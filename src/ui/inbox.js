// Lonceng: semua yang sifatnya informasi (kabar, Koran Pagi, agenda, riwayat).
import { MISSIONS } from '../rules/missions.js';
import { morningNews } from '../rules/news.js';
import { $, clock, rp } from './dom.js';
import { agendaView } from './views/agenda.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

export const INBOX_TABS = [['inbox', 'Kabar'], ['koran', 'Koran Pagi'], ['agenda', 'Agenda']];
const LOG_MAX = 30;

export const inboxMethods = {
  // shortcut: riwayat pesan hanya untuk sesi ini; simpan di state kalau pemain memintanya.
  log: [],

  unread: true,

  // Kejadian yang layak diingat: lewat sekilas, lalu tersimpan di lonceng.
  notify(text) {
    this.say(text);
    this.log = [{ text, at: `Hari ${this.state.day}, ${clock(this.state.time)}` }, ...this.log].slice(0, LOG_MAX);
    this.unread = !INBOX_TABS.some(([kind]) => kind === this.selected?.kind);
  },

  bell() {
    const open = INBOX_TABS.some(([kind]) => kind === this.selected?.kind);
    this.select(open ? null : { kind: 'inbox' });
  },

  inboxSheet(box, title, note, kind) {
    const s = this.state;
    this.unread = false;
    title('Kabar pasar');
    note('');
    this.tabs(box, INBOX_TABS);
    this.button(box, 'Riwayat penjualan', () => this.showHistory(), 'wide');
    const wrap = el('div', 'wide feed');
    box.append(wrap);

    if (kind === 'agenda') return wrap.append(...agendaView(s));
    if (kind === 'koran') {
      const news = morningNews(s);
      return wrap.append(...(news.length ? news.map(n => el('article', 'panel', el('h3', '', n.title), el('p', 'small', n.text))) : [el('p', 'small', 'Hari ini tidak ada berita.')]));
    }

    const player = el('button', 'card-link'), buyers = el('button', 'card-link'), mission = el('p', 'panel'), lost = el('p', 'panel'), list = el('ul', 'tips');
    player.onclick = () => this.select({ kind: 'player' });
    buyers.onclick = () => this.select({ kind: 'advice' });
    let shown;
    const fill = () => {
      player.replaceChildren(el('strong', '', $('rank-text').textContent), el('small', '', $('rank-note').textContent));
      buyers.replaceChildren(el('strong', '', 'Pembeli'), el('small', '', $('buyers-text').textContent));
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
