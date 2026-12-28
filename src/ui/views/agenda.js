// Daftar persiapan acara.
import { eventOn, upcoming } from '../../rules/events.js';

// Isi laporan penutupan: ringkasan, sebab batal beli, rincian lapak, uang, dan saran.
// Acara yang sedang atau akan berlangsung beserta daftar persiapannya.
// Ceklis persiapan satu acara.
export function checklist(event, s) {
  const list = Object.assign(document.createElement('ul'), { className: 'checklist' });
  event.needs(s).forEach(n => list.append(Object.assign(document.createElement('li'), { className: n.ok ? 'done' : '', textContent: `${n.ok ? '✔' : '○'} ${n.text}` })));
  return list;
}

export function agendaView(s) {
  const node = (tag, className, text) => {
    const n = document.createElement(tag);
    n.className = className;
    n.textContent = text;
    return n;
  };
  const now = eventOn(s.day), next = upcoming(s.day);
  const block = (event, when) => [node('p', 'agenda-title', `${event.name}, ${when}`), node('p', 'small', event.tip), checklist(event, s)];
  const parts = [];
  if (now) parts.push(...block(now, 'hari ini'));
  if (next) parts.push(...block(next.event, `${next.ahead} hari lagi`));
  if (!parts.length) parts.push(node('p', 'small', 'Belum ada acara dalam 3 hari ke depan.'));
  return parts;
}
