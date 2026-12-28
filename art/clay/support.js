// Pos pendukung: Bengkel, Pos Promosi, Pos Air Minum; tiap bangunan dengan empat arah hadap.
// Render: python art/clay/render.py 64 pendukung  lalu pindahkan bengkel*, promosi*, airminum*.png ke src/assets/tier/.
import { add, box, ball, cyl, gold, group, canopy, sign, limb } from './kit.js';
import { INCOME_FRAME } from '../../src/game/tier-frames.js';

const FRONT = Math.PI / 4; // bidang depan menghadap kamera
const post = (g, x, z, h, color) => cyl(g, 0.08, 0.09, h, color, x, h / 2 + 0.14, z, 12);

const BUILDINGS = {
  bengkel: ['#d9dde8', f => {
    box(f, 2.4, 1.6, 1.3, '#f2b441', 0, 0.94, -0.25, 0.12); box(f, 2.6, 0.2, 1.5, '#4a4458', 0, 1.84, -0.25, 0.06);
    box(f, 1.2, 1.15, 0.08, '#6a6f86', -0.35, 0.72, 0.43, 0.04);
    for (let k = 0; k < 4; k++) box(f, 1.2, 0.05, 0.03, '#8d93a8', -0.35, 0.35 + k * 0.26, 0.49, 0.01);
    for (let k = 0; k < 2; k++) { cyl(f, 0.26, 0.26, 0.2, '#2f2a40', 0.78, 0.24 + k * 0.22, 0.62); cyl(f, 0.11, 0.11, 0.21, '#d4d8e8', 0.78, 0.24 + k * 0.22, 0.62); }
    limb(f, [[-0.55, 2.16, 0.4], [0.05, 2.55, 0.4]], 0.09, '#d4d8e8'); ball(f, 0.19, '#d4d8e8', 0.14, 2.6, 0.4);
    sign(f, 'BENGKEL', 1.5, 0.34, 0, 1.6, 0.46, '#3b3454', '#ffd23f');
  }],
  promosi: ['#f8dde8', f => {
    for (const x of [-1.0, 1.0]) for (const z of [-0.6, 0.6]) post(f, x, z, 1.7, '#fff1d0');
    const roof = group(0, 0, 1, 0, f); canopy(roof, 2.4, 1.7, 1.86, '#e4483f', '#fff1d0', 7);
    box(f, 2.0, 0.75, 0.6, '#7a56c9', 0, 0.52, 0.3, 0.08); sign(f, 'PROMO', 1.4, 0.36, 0, 0.55, 0.62, '#ffd23f', '#8a1f4a');
    for (const [x, y, c] of [[-1.25, 2.55, '#ff6a8a'], [-0.95, 2.85, '#6fc3ff'], [1.2, 2.65, '#ffd23f']]) { limb(f, [[x * 0.85, 1.4, 0.6], [x, y - 0.25, 0.6]], 0.012, '#8a86a0'); ball(f, 0.24, c, x, y, 0.6).scale.y = 1.2; }
    ball(f, 0.1, gold, 0, 2.45, 0);
  }],
  airminum: ['#dcefe8', f => {
    box(f, 2.3, 0.85, 1.0, '#c98a54', 0, 0.57, 0.1, 0.08); box(f, 2.45, 0.1, 1.15, '#8a5233', 0, 1.04, 0.1, 0.03);
    for (const [x, c] of [[-0.65, '#9fdcf2'], [0.15, '#9fdcf2']]) { cyl(f, 0.3, 0.3, 0.62, c, x, 1.4, 0.05); cyl(f, 0.12, 0.16, 0.18, '#2f8fd8', x, 1.8, 0.05); ball(f, 0.05, '#e4483f', x, 1.22, 0.36); }
    for (const x of [0.66, 0.9]) cyl(f, 0.09, 0.07, 0.24, '#fff1d0', x, 1.21, 0.35);
    for (const x of [-1.05, 1.05]) post(f, x, -0.55, 2.1, '#8a5233');
    box(f, 2.5, 0.16, 1.2, '#35b7a4', 0, 2.3, -0.4, 0.06); sign(f, 'AIR MINUM', 1.6, 0.34, 0, 2.28, 0.22, '#1f8f80', '#fff8e8');
  }],
};

const make = ([floor, build], turn) => () => {
  const g = group(0, 0, 0.82);
  box(g, 2.7, 0.14, 2.7, floor, 0, 0.07, 0, 0.05);
  const front = group(0, 0, 1, FRONT + (turn * Math.PI) / 2, g);
  build(front);
  return g;
};

export const SUPPORT_SETS = {
  pendukung: Object.entries(BUILDINGS).flatMap(([name, spec]) => ['', '_d1', '_d2', '_d3'].map((tail, turn) =>
    ({ name: name + tail, make: make(spec, turn), frame: INCOME_FRAME, shadow: [42, 17] }))),
};
