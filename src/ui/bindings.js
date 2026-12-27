// Menyambungkan tombol HTML.
import { toggleMute } from '../audio.js';
import { newState } from '../rules/state.js';
import { store } from '../store.js';
import { ui } from './index.js';
import { $, SAVE, icon } from './dom.js';
import { savePage } from './persistence.js';

$('delivery').prepend(icon('courier', 34));
$('agenda-btn').onclick = () => ui.select({ kind: 'agenda' });
$('city-btn').onclick = () => ui.select({ kind: 'city' });
$('manage-btn').onclick = () => ui.select({ kind: 'manage' });
$('history-btn').onclick = () => ui.showHistory();
const current = () => (ui.place === 'world' ? ui.world : ui.market);
document.querySelectorAll('[data-speed]').forEach(b => { b.onclick = () => { ui.speed = Number(b.dataset.speed); ui.render(); }; });
$('skip').onclick = () => {
  ui.advance(990 - ui.state.time);
  ui.say('Sore hari. Siapkan bahan sebelum jam 17.00!');
  ui.render();
};
$('travel').onclick = () => ui.travel();
$('open-now').onclick = () => ui.openNow();
$('delivery').onclick = () => ui.select({ kind: 'delivery' });
$('close').onclick = () => ui.select(null);
$('prev').onclick = () => ui.step(-1);
$('next').onclick = () => ui.step(1);
$('zoom-in').onclick = () => current().zoom(1.2);
$('zoom-out').onclick = () => current().zoom(1 / 1.2);
$('mute').onclick = () => { toggleMute(); ui.render(); };
$('reset').onclick = () => {
  if (!window.confirm(store.online ? 'Mulai permainan baru? Cadangan lama tetap ada di database.' : 'Hapus semua kemajuan?')) return;
  ui.replace(newState());
};
document.addEventListener('visibilitychange', () => ui.visibility());
window.addEventListener('storage', e => { if (e.key === SAVE && document.hidden) ui.stale = true; });
window.addEventListener('pagehide', savePage);
ui.ready = ui.boot();
$('popup').addEventListener('close', () => {
  const next = ui.queued;
  ui.queued = null;
  if (next) ui.popup(...next);
  else ui.render();
});
