// Lembar Lapangan Acara: kemajuan pembangunan, susunan malam, persiapan, dan dukungan.
import { OPEN } from '../rules/constants.js';
import { SHOW, SUPPORT, nextVenue, support, supportBlock, supportCost, supportOf, venue } from '../rules/lapangan.js';
import { clock, rp } from './dom.js';
import { checklist } from './views/agenda.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};
const WORKING = ['', 'Panggung diselesaikan dan dicoba.', 'Rangka utama didirikan.', 'Bahan datang, alas mulai dipasang.'];

export const fieldSheetMethods = {
  fieldSheet(box, title, note) {
    const s = this.state, v = venue(s.day, s.time), next = nextVenue(s.day);
    title('Lapangan Acara');
    this.button(box, 'Lihat di peta', () => { this.selected = null; this.render(); this.world.focusField(); }, 'wide').disabled = this.place !== 'world';
    if (!v || v.phase === 'bongkar') {
      note(v ? `Panitia sedang membongkar sisa ${v.event.name}.` : 'Lapangan sedang kosong.');
      if (next) box.append(el('p', 'wide small', `Berikutnya: ${next.event.name}, ${next.ahead} hari lagi. Panitia mulai membangun 3 hari sebelumnya.`));
      return;
    }
    note(v.phase === 'acara' ? `${v.event.name} malam ini! ${v.event.tip}` : `${v.event.name}, ${v.ahead} hari lagi. ${WORKING[v.ahead]}`);
    const bar = Object.assign(document.createElement('progress'), { className: 'wide', max: 100, value: Math.round(v.progress * 100) });
    bar.setAttribute('aria-label', 'Kemajuan pembangunan');
    if (v.phase === 'siap') box.append(bar, el('p', 'wide small', `Pembangunan ${bar.value}%`));
    this.section(box, 'Susunan malam', el('ul', 'checklist', ...[
      [OPEN, 'Penonton mulai berdatangan'], [SHOW.start, 'Acara utama, pasar agak lengang'], [SHOW.end, 'Bubaran: penonton menuju pasar'],
    ].map(([t, text]) => el('li', v.phase === 'acara' && s.time >= t ? 'done' : '', `${clock(t)}  ${text}`))));
    this.section(box, 'Persiapan pasarmu', el('p', 'small', 'Kalau lengkap, lebih banyak penonton yang mampir dan ada hadiah.'), checklist(v.event, s));
    const mine = supportOf(s), block = supportBlock(s), nights = v.event.days > 1 ? ` untuk ${v.start + v.event.days - Math.max(v.start, s.day)} malam` : '';
    this.section(box, 'Dukung acara ini', el('p', 'small', mine ? `Kamu mendukung lewat: ${SUPPORT[mine].name}. ${SUPPORT[mine].text}`
      : `Pilih satu${nights}. ${block ? `${block}.` : 'Paling terasa kalau persiapanmu lengkap.'}`));
    if (mine) return;
    Object.entries(SUPPORT).forEach(([id, x]) => {
      const cost = supportCost(s, id);
      const b = this.button(box, `${x.name} ${rp(cost)}`, () => this.ask(`${x.name}?`, cost, () => this.act(support(s, id), `${x.name} siap untuk ${v.event.name}.`), x.text), 'wide');
      b.append(el('small', '', x.text));
      b.disabled = !!block;
    });
  },
};
