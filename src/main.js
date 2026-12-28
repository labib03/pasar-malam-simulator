// Titik masuk: gaya, font lokal, panel HTML, lalu peta Phaser.
import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './style.css';
import * as Phaser from 'phaser';
import { ui } from './ui/index.js';
import './ui/bindings.js';
import { World } from './game/world.js';
import { Market } from './game/market.js';
import * as rules from './rules/index.js';
import { store } from './store.js';
import { SAVE } from './ui/dom.js';
import { savePage } from './ui/persistence.js';
import { progress } from './ui/loader.js';

progress(0.15);
// Bisa dipasang di HP dan dibuka tanpa internet. Tidak di mode pengembangan (cache mengganggu muat ulang) atau file://.
if (import.meta.env.PROD && location.protocol.startsWith('http')) navigator.serviceWorker?.register('./sw.js').catch(() => {});
// Tunggu font supaya teks canvas tidak pakai font cadangan, dan simpanan supaya peta dibuat dari state terbaru.
Promise.all([document.fonts.load('700 20px "Baloo 2"').catch(() => {}), ui.ready]).then(() => {
  progress(0.25);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    scale: { mode: Phaser.Scale.RESIZE },
    scene: [World, Market],
  });
  // Pintu untuk konsol dan tes, hanya di mode pengembangan.
  if (import.meta.env.DEV) window.lm = { ...rules, ui, store, SAVE, savePage, game };
});
