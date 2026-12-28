// Mobil (dua arah jalan) dan atap parkir tingkat 3.
// Render: python art/clay/render.py 64 parkir  lalu pindahkan mobil*.png dan atap_parkir.png ke src/assets/tier/.
import { box, ball, cyl, torus, gold, glow, group } from './kit.js';
import { CAR_FRAME } from '../../src/game/tier-frames.js';

// Dimodelkan menghadap +x (kanan-bawah di layar), seperti motor.
function car(body) {
  const g = group(0, 0, 1);
  box(g, 2.5, 0.6, 1.3, body, 0, 0.66, 0, 0.26);
  box(g, 1.4, 0.55, 1.18, body, -0.2, 1.14, 0, 0.24);
  const window = '#9fd6ef';
  box(g, 0.06, 0.36, 0.96, window, 0.51, 1.17, 0, 0.02);
  box(g, 0.06, 0.34, 0.96, window, -0.91, 1.17, 0, 0.02);
  for (const z of [-0.6, 0.6]) for (const x of [-0.52, 0.13]) box(g, 0.5, 0.33, 0.05, window, x, 1.18, z, 0.02);
  for (const x of [-0.78, 0.8]) for (const z of [-0.62, 0.62]) {
    torus(g, 0.23, 0.11, '#3b3454', x, 0.34, z);
    cyl(g, 0.14, 0.14, 0.12, '#d4d8e8', x, 0.34, z).rotation.x = Math.PI / 2;
  }
  for (const z of [-0.38, 0.38]) { ball(g, 0.11, glow('#fff2a8'), 1.24, 0.72, z); ball(g, 0.09, glow('#ff5a4a'), -1.24, 0.72, z); }
  return g;
}

function roof() {
  const g = group(0, 0, 1);
  for (const x of [-2.1, 2.1]) for (const z of [-0.8, 0.8]) cyl(g, 0.09, 0.1, 2.3, '#8a5233', x, 1.15, z, 12);
  for (let k = 0; k < 8; k++) box(g, 0.62, 0.16, 2.1, k % 2 ? '#fff1d0' : '#d8433b', -2.17 + k * 0.62, 2.38, 0, 0.05);
  for (let k = 0; k <= 8; k++) ball(g, 0.08, glow('#ffd66b'), -2.4 + k * 0.6, 2.22, 1.08);
  ball(g, 0.12, gold, 0, 2.6, 0);
  return g;
}

const turned = (make, up) => () => { const outer = group(0, 0, 1), g = make(); if (up) g.rotation.y = Math.PI / 2; outer.add(g); return outer; };
const COLORS = ['#e5584a', '#2f8fd8', '#ffc23d'];

export const PARKING_SETS = {
  parkir: [
    ...COLORS.flatMap((color, n) => [['', false], ['_up', true]].map(([tail, up]) => ({ name: `mobil${n}${tail}`, make: turned(() => car(color), up), frame: CAR_FRAME, shadow: [44, 16] }))),
    { name: 'atap_parkir', make: roof, frame: CAR_FRAME },
  ],
};
