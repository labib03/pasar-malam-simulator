// Kalender di lonceng: kisi sebulan, rincian tanggal yang dipilih, dan agenda 30 hari ke depan.
import { MONTHS, WEEKDAYS, dateLabel, dateOf, marksOn, monthIndex, monthInfo, payLabel } from '../../rules/calendar.js';
import { payday } from '../../rules/conditions.js';
import { eventOn } from '../../rules/events.js';
import { checklist } from './agenda.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

// view = { month, day } disimpan pemanggil supaya pilihan tidak hilang saat lembar digambar ulang.
export function calendarView(s, view) {
  const root = el('div', 'calendar');
  const current = monthIndex(s.day);
  view.month = Math.min(current + 11, Math.max(current, view.month ?? current));
  if (!view.day || monthIndex(view.day) !== view.month) view.day = view.month === current ? s.day : monthInfo(view.month).first;

  const draw = () => {
    const { month, year, first } = monthInfo(view.month);
    const step = (label, by, name) => {
      const b = el('button', 'cal-step', label);
      b.setAttribute('aria-label', name);
      b.disabled = view.month + by < current || view.month + by > current + 11;
      b.onclick = () => { view.month += by; view.day = view.month === current ? s.day : monthInfo(view.month).first; draw(); };
      return b;
    };
    const grid = el('div', 'cal-grid', ...WEEKDAYS.map(d => el('span', 'cal-head', d.slice(0, 3))));
    for (let blank = 0; blank < dateOf(first).weekday; blank++) grid.append(el('span'));
    for (let day = first; day < first + 30; day++) {
      const marks = marksOn(s, day), kinds = [...new Set(marks.map(m => m.kind))];
      const cell = el('button', `cal-day ${payday(day)}${day === s.day ? ' today' : ''}${day < s.day ? ' past' : ''}`, el('b', '', String(dateOf(day).date)),
        el('span', 'cal-dots', ...kinds.map(kind => el('i', kind))));
      cell.setAttribute('aria-label', `${dateLabel(day)}${marks.length ? `: ${marks.map(m => m.text).join(', ')}` : ''}`);
      cell.setAttribute('aria-pressed', day === view.day);
      cell.onclick = () => { view.day = day; draw(); };
      grid.append(cell);
    }

    const marks = marksOn(s, view.day), event = eventOn(view.day), pay = payLabel(view.day);
    const detail = el('article', 'panel', el('h3', '', dateLabel(view.day)), el('p', 'small', `Hari ke-${view.day}${view.day === s.day ? ' (hari ini)' : ''}`),
      ...marks.map(m => el('p', 'small', m.text)), ...(pay ? [el('p', 'small', pay)] : []),
      ...(!marks.length && !pay ? [el('p', 'small', 'Tidak ada agenda.')] : []),
      ...(event ? [el('p', 'small', event.tip), checklist(event, s)] : []));

    // Acara dan tenggat saja; Malam Minggu sudah terlihat di kisi.
    const soon = [];
    for (let day = s.day; day < s.day + 30; day++) {
      marksOn(s, day).filter(m => m.kind === 'tenggat' || (m.kind === 'acara' && (day === s.day || eventOn(day - 1) !== eventOn(day))))
        .forEach(m => soon.push({ day, text: m.text }));
    }
    const list = el('ul', 'tips', ...soon.map(x => {
      const b = el('button', 'cal-item', el('small', '', `${dateLabel(x.day)} · ${x.day === s.day ? 'hari ini' : `${x.day - s.day} hari lagi`}`), x.text);
      b.onclick = () => { view.month = monthIndex(x.day); view.day = x.day; draw(); };
      return el('li', '', b);
    }));

    root.replaceChildren(
      el('div', 'cal-title', step('‹', -1, 'Bulan sebelumnya'), el('strong', '', `${MONTHS[month]}, tahun ${year}`), step('›', 1, 'Bulan berikutnya')),
      grid,
      el('p', 'cal-legend small', ...[['acara', 'Acara'], ['minggu', 'Malam Minggu'], ['pasar', 'Event pasar'], ['tenggat', 'Tenggat']].map(([kind, name]) => el('span', '', el('i', kind), name))),
      el('p', 'cal-note small', 'Latar hijau: tanggal muda. Latar abu: tanggal tua.'),
      detail,
      el('article', 'panel', el('h3', '', 'Agenda 30 hari ke depan'), list));
  };
  draw();
  return root;
}
