// Alat bersama untuk mini game: papan gambar, putaran waktu, dan tombol yang bereaksi saat ditekan.
// g = { stage, controls, signal, level 0..1, hint(teks), finish(nilai 0..1) } dari minigame.js.
import { FRAMES, SHEETS } from '../../assets/frames.js';
import CAST_SHEET from '../../assets/cast.png';
import { CAST, CAST_FRAME } from '../../game/cast.js';

export const W = 340, H = 270;
export const COLORS = { ink: '#3b2320', cream: '#fff1d0', red: '#d8453b', gold: '#ffbd3e', green: '#3f9d5c', blue: '#3d7cc9', purple: '#8a4fb0', wood: '#8a5233', dark: '#5b3424' };
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = list => list[Math.floor(Math.random() * list.length)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const images = {};
const image = url => (images[url] ??= Object.assign(new Image(), { src: url }));

// Gambar dari lembar peta atau pelaku; berkasnya dua kali ukuran frame.
export function pic(ctx, name, x, y, height) {
  let box, url;
  if (name.startsWith('cast_')) {
    const [, id, step] = name.split('_'), [w, h] = CAST_FRAME;
    box = [step * w, CAST.indexOf(id) * h, w, h];
    url = CAST_SHEET;
  } else {
    box = FRAMES[name];
    url = SHEETS[box[6]];
  }
  const img = image(url), [sx, sy, w, h] = box, k = height / h;
  if (img.complete && img.naturalWidth) ctx.drawImage(img, sx * 2, sy * 2, w * 2, h * 2, x - (w * k) / 2, y - height, w * k, height);
}

export function board(g, label) {
  const el = document.createElement('canvas'), ratio = Math.min(2, window.devicePixelRatio || 1);
  el.width = W * ratio;
  el.height = H * ratio;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', label);
  g.stage.append(el);
  const ctx = el.getContext('2d');
  ctx.scale(ratio, ratio);
  ctx.textAlign = 'center';
  return {
    el, ctx,
    at(e) {
      const r = el.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    },
  };
}

// step(dt) tiap bingkai, dt dalam detik; tab yang lama tersembunyi tidak membuat loncatan.
export function loop(g, step) {
  let last = performance.now();
  const frame = now => {
    if (g.signal.aborted) return;
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    step(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export const wait = (g, ms) => new Promise(done => { setTimeout(() => { if (!g.signal.aborted) done(); }, ms); });

const button = (g, text, kind) => {
  const b = Object.assign(document.createElement('button'), { textContent: text, className: kind });
  g.controls.insertBefore(b, g.controls.querySelector('.quit'));
  return b;
};

export function choice(g, text, onClick, kind = '') {
  const b = button(g, text, kind);
  b.onclick = onClick;
  return b;
}

// Bereaksi saat ditekan, bukan saat dilepas: dipakai permainan yang butuh ketepatan. Papannya bisa ikut jadi tombol.
export function press(g, text, down, up = () => {}, surface = null) {
  const b = button(g, text, 'primary');
  let held = false;
  const start = () => { if (!held) { held = true; down(); } };
  const stop = () => { if (held) { held = false; up(); } };
  for (const el of [b, surface].filter(Boolean)) el.addEventListener('pointerdown', e => { if (!e.button) start(); }, { signal: g.signal });
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, stop, { signal: g.signal });
  const key = e => e.key === ' ' || e.key === 'Enter';
  b.onkeydown = e => { if (key(e)) { e.preventDefault(); if (!e.repeat) start(); } };
  b.onkeyup = e => { if (key(e)) { e.preventDefault(); stop(); } };
  // Pembaca layar mengirim klik tanpa pointer dan tanpa tombol keyboard.
  b.onclick = e => { if (!e.detail && !e.pointerType) { start(); stop(); } };
  return b;
}

// Panah keyboard; onKey(dx, dy).
export function arrows(g, onKey) {
  g.stage.closest('dialog').addEventListener('keydown', e => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (move) { e.preventDefault(); onKey(...move, e.repeat); }
  }, { signal: g.signal });
}

// Kios malam sebagai latar semua permainan bergambar.
export function booth(ctx, floor = H - 34) {
  const sky = ctx.createLinearGradient(0, 0, 0, floor);
  sky.addColorStop(0, '#2b2350');
  sky.addColorStop(1, '#8a3f63');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COLORS.wood;
  ctx.fillRect(0, floor, W, H - floor);
  ctx.fillStyle = '#a8693f';
  ctx.fillRect(0, floor, W, 4);
  for (let n = 0; n < 10; n++) {
    ctx.fillStyle = n % 2 ? COLORS.cream : COLORS.red;
    ctx.beginPath();
    ctx.rect(n * 34, 0, 34, 10);
    ctx.arc(n * 34 + 17, 10, 17, 0, Math.PI);
    ctx.fill();
  }
}

export function disc(ctx, x, y, r, fill, stroke = COLORS.ink, width = 2) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

export function bar(ctx, x, y, w, h, fill, stroke = COLORS.ink) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(6, w / 2, h / 2));
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

export function text(ctx, words, x, y, size = 14, fill = COLORS.cream) {
  ctx.font = `700 ${size}px "Baloo 2", sans-serif`;
  ctx.fillStyle = fill;
  ctx.fillText(words, x, y);
}

// Meteran tegak: zona hijau [a, b] dan penunjuk v, semuanya 0..1.
export function gauge(ctx, x, y, w, h, [a, b], v) {
  bar(ctx, x, y, w, h, '#40294a');
  ctx.fillStyle = COLORS.green;
  ctx.fillRect(x + 1, y + h * (1 - b), w - 2, h * (b - a));
  bar(ctx, x - 5, y + h * (1 - clamp(v)) - 3, w + 10, 6, COLORS.gold);
}
