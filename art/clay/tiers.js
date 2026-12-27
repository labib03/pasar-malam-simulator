// Tahapan bangunan (seperti rumah -> hotel di Monopoly) dan Balai Pasar.
// Render: python art/clay/render.py 64 tier2,tier3,tier4,balai  lalu pindahkan ke src/assets/tier/.
import { add, box, ball, cyl, torus, gold, glow, group, canopy, sign } from './kit.js';
import { tierFrame, BALAI_FRAME } from '../../src/game/tier-frames.js';

const COLORS = { food: '#e4483f', fun: '#7a56c9', ride: '#2f8fd8', fac: '#2f9b6a' };
export const KINDS = [['food', 2], ['food', 3], ['fun', 2], ['fun', 3], ['ride', 4], ['fac', 2], ['fac', 3]];

const lantern = (g, x, y, z, color = '#ff5f57') => { ball(g, 0.17, glow(color), x, y, z).scale.y = 0.85; cyl(g, 0.08, 0.08, 0.07, gold, x, y + 0.16, z); };
const post = (g, x, z, h, color, r = 0.07) => { cyl(g, r, r, h, color, x, h / 2, z); };
const deck = (g, a, color, rim, h) => {
  box(g, a * 2 + 0.18, h * 0.6, a * 2 + 0.18, rim, 0, h * 0.3, 0, 0.06);
  box(g, a * 2 - 0.04, h * 0.5, a * 2 - 0.04, color, 0, h * 0.75, 0, 0.05);
};
const bunting = (g, a, y, colors) => {
  for (let k = 0; k <= 8; k++) {
    const t = k / 8, dip = Math.sin(t * Math.PI) * 0.22;
    for (const [x, z] of [[-a + 2 * a * t, -a], [-a, -a + 2 * a * t]]) ball(g, 0.09, colors[k % colors.length], x, y - dip, z);
  }
};

function back(tier, color, n) {
  const g = group(0, 0), a = n * 0.6;
  if (tier === 2) {
    deck(g, a, '#d9a566', color, 0.18);
    for (const [x, z] of [[-a, -a], [a, -a], [-a, a]]) post(g, x, z, 3.4, '#a5713f');
    bunting(g, a, 3.35, [color, '#fff1d0', '#ffb02e']);
    lantern(g, -a, 3.55, -a);
  } else if (tier === 3) {
    deck(g, a, '#f2e3c8', color, 0.28);
    for (const [x, z] of [[-a, -a], [a, -a], [-a, a], [-a * 0.1, -a], [-a, -a * 0.1]]) post(g, x, z, 4.3, '#fff1d0', 0.09);
    // atap bergaris di dua sisi belakang, tidak menutupi lapak
    const rear = group(0, -a, 1, 0, g); canopy(rear, a * 2 + 0.3, 0.9, 4.3, color, '#fff1d0', 2 * n + 3);
    const side = group(-a, 0, 1, Math.PI / 2, g); canopy(side, a * 2 + 0.3, 0.9, 4.3, color, '#fff1d0', 2 * n + 3);
    for (const [x, z] of [[a, -a], [-a, a]]) lantern(g, x, 4.0, z, '#ffb02e');
  } else {
    deck(g, a, '#fff4d8', '#ffc83d', 0.42);
    box(g, a * 1.2, 0.05, a * 2.02, '#c4302b', 0, 0.45, 0, 0.02);
    for (const [x, z] of [[-a, -a], [a, -a], [-a, a]]) { post(g, x, z, 5.0, '#c4302b', 0.13); ball(g, 0.2, gold, x, 5.12, z); }
    for (const [x, z, w, d] of [[0, -a, a * 2 + 0.5, 0.55], [-a, 0, 0.55, a * 2 + 0.5]]) {
      box(g, w, 0.28, d, gold, x, 4.75, z, 0.08);
      box(g, w * 0.82, 0.22, d * 0.82, '#c4302b', x, 5.05, z, 0.08);
    }
    // mahkota di sudut belakang
    cyl(g, 0.05, 0.55, 0.7, gold, -a, 5.55, -a, 8);
    ball(g, 0.22, glow('#ffd23f'), -a, 6.05, -a);
    bunting(g, a, 4.55, ['#ffd23f', '#fff1d0']);
  }
  return g;
}

function front(tier, color, n) {
  const g = group(0, 0), a = n * 0.6;
  const corner = [[a, a * 0.98], [a, -a * 0.5], [-a * 0.5, a]];
  if (tier === 2) {
    for (let k = -2; k <= 2; k++) for (const [x, z] of [[a, k * a * 0.42], [k * a * 0.42, a]]) if (Math.abs(k) === 2 || k === 1) post(g, x, z, 0.62, '#fff1d0', 0.055);
    for (const [x, z] of corner.slice(1)) { cyl(g, 0.19, 0.14, 0.3, '#c9713d', x, 0.3, z); ball(g, 0.22, '#5fa836', x, 0.6, z); ball(g, 0.07, color, x + 0.06, 0.78, z + 0.06); }
  } else if (tier === 3) {
    for (const [x, z] of corner) { post(g, x, z, 1.7, '#8a5233'); lantern(g, x, 1.86, z); }
    cyl(g, 0.36, 0.36, 0.08, color, a * 0.62, 0.82, a * 1.02); post(g, a * 0.62, a * 1.02, 0.8, '#8a5233');
    for (const dx of [-0.5, 0.5]) cyl(g, 0.17, 0.17, 0.36, '#fff1d0', a * 0.62 + dx, 0.4, a * 1.08);
  } else {
    for (const [x, z] of corner) { cyl(g, 0.16, 0.22, 0.3, gold, x, 0.55, z); post(g, x, z, 2.1, gold, 0.07); lantern(g, x, 2.3, z); ball(g, 0.12, gold, x, 2.66, z); }
    for (const x of [-0.45, 0.45]) { ball(g, 0.2, gold, x, 0.62, a + 0.1); torus(g, 0.14, 0.04, gold, x, 0.85, a + 0.1); }
  }
  return g;
}

// Balai Pasar: pos kayu -> pendopo -> gedung dua lantai -> istana lentera.
function balai(stage) {
  const g = group(0, 0, 0.92);
  const roof = (w, y, color, h = 0.9) => { const m = cyl(g, 0.12, w * 0.76, h, color, 0, y + h / 2, 0, 4); m.rotation.y = Math.PI / 4; };
  const room = (w, y, h, color) => {
    box(g, w, h, w, color, 0, y + h / 2, 0, 0.08);
    for (const s of [-0.26, 0.26]) { box(g, w * 0.18, h * 0.42, 0.06, '#ffd23f', s * w, y + h * 0.56, w / 2, 0.02); box(g, 0.06, h * 0.42, w * 0.18, '#ffd23f', w / 2, y + h * 0.56, s * w, 0.02); }
  };
  const flag = (x, y, z) => { cyl(g, 0.04, 0.04, 1.1, '#8a5233', x, y + 0.55, z); box(g, 0.5, 0.3, 0.05, '#e4483f', x + 0.28, y + 0.95, z, 0.02); };
  deck(g, 1.7 + stage * 0.1, stage === 4 ? '#fff4d8' : '#e8d2a8', stage === 4 ? '#ffc83d' : '#a5713f', 0.2 + stage * 0.08);
  const base = 0.2 + stage * 0.08;
  if (stage === 1) {
    room(1.8, base, 1.2, '#fff1d0'); roof(2.4, base + 1.2, '#c9713d'); flag(0.9, base + 1.2, -0.9);
  } else if (stage === 2) {
    room(2.0, base, 0.9, '#fff1d0');
    for (const [x, z] of [[1.4, 1.4], [1.4, -1.4], [-1.4, 1.4]]) post(g, x, z, base + 1.6, '#8a5233', 0.1);
    roof(3.4, base + 1.5, '#e4483f'); roof(1.7, base + 2.25, '#c4302b', 0.7); flag(0, base + 2.9, 0);
  } else if (stage === 3) {
    room(2.6, base, 1.3, '#fff1d0'); roof(3.3, base + 1.3, '#2f8fd8', 0.6);
    room(1.8, base + 1.75, 1.1, '#fff1d0'); roof(2.4, base + 2.85, '#2f8fd8'); flag(0, base + 3.6, 0);
    sign(g, 'BALAI', 1.3, 0.38, 0, base + 1.1, 1.36, '#8a5233');
    for (const [x, z] of [[1.6, 1.6], [1.6, -1.3], [-1.3, 1.6]]) { post(g, x, z, base + 1.0, '#8a5233'); lantern(g, x, base + 1.15, z); }
  } else {
    room(2.8, base, 1.4, '#fff4d8'); roof(3.7, base + 1.4, '#c4302b', 0.6); box(g, 3.0, 0.1, 3.0, gold, 0, base + 1.42, 0, 0.03);
    room(2.0, base + 1.9, 1.1, '#fff4d8'); roof(2.7, base + 3.0, '#c4302b', 0.6); box(g, 2.2, 0.1, 2.2, gold, 0, base + 3.02, 0, 0.03);
    room(1.2, base + 3.5, 0.8, '#fff4d8'); roof(1.7, base + 4.3, gold, 0.8); ball(g, 0.24, glow('#ffd23f'), 0, base + 5.2, 0);
    sign(g, 'BALAI', 1.4, 0.4, 0, base + 1.1, 1.46, '#8a1f1a', '#ffd23f');
    for (const [x, z] of [[1.75, 1.75], [1.75, -1.4], [-1.4, 1.75]]) { post(g, x, z, base + 1.6, gold); lantern(g, x, base + 1.8, z); }
  }
  return g;
}

export const TIER_SETS = {
  ...Object.fromEntries([2, 3, 4].map(tier => [`tier${tier}`, KINDS.flatMap(([kind, n]) => [
    { name: `tier${tier}_${kind}${n}`, make: () => back(tier, COLORS[kind], n), frame: tierFrame(n) },
    { name: `tier${tier}_${kind}${n}_front`, make: () => front(tier, COLORS[kind], n), frame: tierFrame(n) },
  ])])),
  balai: [1, 2, 3, 4].map(stage => ({ name: `balai${stage}`, make: () => balai(stage), frame: BALAI_FRAME })),
};
