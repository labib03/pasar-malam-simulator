// Daftar persiapan acara.
import { eventOn, upcoming } from '../../rules/events.js';

// Isi laporan penutupan: ringkasan, sebab batal beli, rincian lapak, uang, dan saran.
// Acara yang sedang atau akan berlangsung beserta daftar persiapannya.
export function agendaView(s) {
  const node = (tag, className, text) => {
    const n = document.createElement(tag);
    n.className = className;
    n.textContent = text;
    return n;
  };
  const now = eventOn(s.day), next = upcoming(s.day);
  const block = (event, when) => {
    const list = node('ul', 'checklist', '');
    event.needs(s).forEach(n => list.append(node('li', n.ok ? 'done' : '', `${n.ok ? '✔' : '○'} ${n.text}`)));
    return [node('p', 'agenda-title', `${event.name}, ${when}`), node('p', 'small', event.tip), list];
  };
  const parts = [];
  if (now) parts.push(...block(now, 'hari ini'));
  if (next) parts.push(...block(next.event, `${next.ahead} hari lagi`));
  if (!parts.length) parts.push(node('p', 'small', 'Belum ada acara dalam 3 hari ke depan.'));
  return parts;
}
