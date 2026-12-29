// Menyambungkan tombol HTML.
import { toggleMusic, toggleMute } from '../audio.js';
import { ui } from './index.js';
import { $ } from './dom.js';
import { art, svg } from './icons.js';
import { savePage } from './persistence.js';
import { store } from '../store.js';

document.querySelectorAll('[data-icon]').forEach(b => b.prepend(svg(b.dataset.icon)));
document.querySelectorAll('[data-art]').forEach(b => b.prepend(art(b.dataset.art, b.closest('#dock') ? 36 : 30)));
$('manage-btn').onclick = () => ui.select({ kind: 'manage' });
$('player-btn').onclick = () => ui.select({ kind: 'player' });
$('bursa-btn').onclick = () => ui.select({ kind: 'bursa' });
$('bell').onclick = () => ui.bell();
$('phone-back').onclick = $('phone-home').onclick = () => ui.select({ kind: 'ponsel' });
$('day').onclick = () => ui.select({ kind: 'agenda' });
$('weather').onclick = () => ui.select({ kind: 'hari' });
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
$('music').onclick = () => { toggleMusic(); ui.render(); };
document.addEventListener('visibilitychange', () => ui.visibility());
window.addEventListener('beforeunload', e => { if (store.unsaved && !ui.stale) e.preventDefault(); });
window.addEventListener('pagehide', savePage);
ui.ready = ui.boot();
$('popup').addEventListener('close', () => {
  const next = ui.queued;
  ui.queued = null;
  if (next) ui.popup(...next);
  else ui.render();
});
