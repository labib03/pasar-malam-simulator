// Ikon Dunia: bangunan besar dan miniaturnya (model yang sama, diperkecil di atas meja pajang berlampu).
// Render: python art/clay/render.py 64 ikon  lalu pindahkan ikon_*.png ke src/assets/tier/.
import * as THREE from 'three';
import { add, box, ball, cyl, torus, gold, glow, group } from './kit.js';
import { INCOME_FRAME, LANDMARK_FRAME } from '../../src/game/tier-frames.js';

const lit = glow('#ffd66b'), red = glow('#ff6a4a');
const SQUARE = Math.PI / 4; // silinder bersegi empat sejajar petak
// Limas terpancung: r = setengah lebar sisi.
const taper = (g, top, bottom, h, c, y, seg = 4) => { const m = cyl(g, top * Math.SQRT2, bottom * Math.SQRT2, h, c, 0, y + h / 2, 0, seg); m.rotation.y = SQUARE; return m; };
const slab = (g, w, h, c, y, r = 0.06) => box(g, w, h, w, c, 0, y + h / 2, 0, r);
// Deretan lampu di keliling persegi setengah-sisi a.
const lamps = (g, a, y, n = 6, r = 0.06) => {
  for (let k = 0; k <= n; k++) {
    const t = -a + (2 * a * k) / n;
    for (const [x, z] of [[t, a], [a, t], [t, -a], [-a, t]]) ball(g, r, lit, x, y, z);
  }
};
const bell = (g, r, x, y, z, c = '#8f8a93') => {
  const m = add(g, new THREE.SphereGeometry(r, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z);
  m.scale.y = 1.25;
  cyl(g, r * 0.08, r * 0.2, r * 0.8, c, x, y + r * 1.55, z, 12);
};

const MODELS = {
  borobudur(g) {
    const stone = ['#8d8780', '#989189'];
    for (let k = 0; k < 4; k++) {
      const w = 6 - k * 0.8, y = k * 0.5;
      slab(g, w, 0.5, stone[k % 2], y);
      lamps(g, w / 2 - 0.12, y + 0.56, 6 - k);
      for (let n = -2; n <= 2; n++) for (const [x, z] of [[n * w / 6, w / 2 - 0.22], [w / 2 - 0.22, n * w / 6]]) bell(g, 0.13, x, y + 0.5, z);
    }
    [[1.55, 8, 2.0], [1.05, 6, 2.3], [0.62, 0, 2.6]].forEach(([r, n, y]) => {
      cyl(g, r, r + 0.05, 0.3, '#a29b92', 0, y + 0.15, 0);
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; bell(g, 0.17, Math.cos(a) * (r - 0.2), y + 0.3, Math.sin(a) * (r - 0.2)); }
    });
    bell(g, 0.56, 0, 2.9, 0, '#a7a097');
    ball(g, 0.11, lit, 0, 4.2, 0);
  },
  mercusuar(g) {
    cyl(g, 2.3, 2.7, 0.6, '#9a8f86', 0, 0.3, 0, 12);
    for (let k = 0; k < 5; k++) {
      const r = 1.35 - k * 0.14;
      cyl(g, r - 0.14, r, 1.4, k % 2 ? '#d8433b' : '#fff4e2', 0, 1.3 + k * 1.4, 0);
    }
    cyl(g, 1.0, 1.0, 0.16, '#4a4458', 0, 7.7, 0);
    torus(g, 0.95, 0.05, '#4a4458', 0, 8.05, 0).rotation.x = Math.PI / 2;
    cyl(g, 0.55, 0.55, 0.9, lit, 0, 8.23, 0);
    cyl(g, 0.05, 0.8, 0.8, '#d8433b', 0, 9.08, 0);
    ball(g, 0.14, gold, 0, 9.55, 0);
  },
  monas(g) {
    slab(g, 5.4, 0.35, '#d8d2c4', 0); slab(g, 4.2, 0.3, '#e8e2d4', 0.35);
    lamps(g, 2.55, 0.45, 8);
    taper(g, 1.6, 0.8, 1.0, '#f1ece0', 0.65); slab(g, 3.4, 0.3, '#fff8ea', 1.65);
    lamps(g, 1.62, 2.0, 6);
    taper(g, 0.28, 0.52, 6.6, '#f7f2e6', 1.95);
    slab(g, 1.1, 0.3, '#e8e2d4', 8.55);
    cyl(g, 0.42, 0.2, 0.35, gold, 0, 9.02, 0);
    ball(g, 0.34, glow('#ffb52e'), 0, 9.5, 0).scale.y = 1.35;
    ball(g, 0.2, lit, 0, 10.0, 0).scale.y = 1.5;
  },
  kembar(g) {
    slab(g, 6, 0.3, '#cfd3de', 0);
    lamps(g, 2.85, 0.4, 8);
    // Berjajar menyamping terhadap kamera supaya keduanya terlihat.
    for (const s of [-1, 1]) {
      const t = group(s * 1.25, -s * 1.25, 1, 0, g);
      [[0.95, 0.3, 4.6], [0.78, 4.9, 1.9], [0.6, 6.8, 1.3], [0.42, 8.1, 0.9]].forEach(([r, y, h]) => {
        cyl(t, r, r, h, '#b9c6d6', 0, y + h / 2, 0, 16);
        for (let f = y + 0.45; f < y + h; f += 0.55) torus(t, r + 0.01, 0.035, lit, 0, f, 0).rotation.x = Math.PI / 2;
      });
      cyl(t, 0.02, 0.3, 1.1, '#dfe6f0', 0, 9.55, 0, 12);
      ball(t, 0.09, lit, 0, 10.15, 0);
    }
    const bridge = box(g, 2.6, 0.32, 0.4, '#dfe6f0', 0, 4.9, 0, 0.08);
    bridge.rotation.y = SQUARE;
  },
  watarun(g) {
    slab(g, 5.6, 0.4, '#e9dcc6', 0); slab(g, 4.4, 0.6, '#f4ead6', 0.4);
    lamps(g, 2.65, 0.5, 8); lamps(g, 2.1, 1.08, 7);
    const prang = (p, scale) => {
      const t = group(p[0], p[1], scale, 0, g);
      t.position.y = 1.0;
      [[1.25, 0, 1.0], [1.0, 1.0, 1.0], [0.78, 2.0, 1.1]].forEach(([r, y, h], i) => {
        taper(t, r * 0.82, r, h, i % 2 ? '#e8d3b0' : '#fbf1dc', y);
        slab(t, r * 1.95, 0.16, gold, y + h - 0.08, 0.03);
      });
      cyl(t, 0.22, 0.55, 2.4, '#fbf1dc', 0, 4.3, 0, 16);
      for (const y of [3.5, 4.2, 4.9]) torus(t, 0.55 - (y - 3.1) * 0.14, 0.06, gold, 0, y, 0).rotation.x = Math.PI / 2;
      ball(t, 0.24, lit, 0, 5.6, 0).scale.y = 1.4;
      cyl(t, 0.02, 0.05, 0.6, gold, 0, 6.15, 0, 8);
    };
    prang([0, 0], 1.15);
    for (const [x, z] of [[1.75, 1.75], [-1.75, 1.75], [1.75, -1.75], [-1.75, -1.75]]) prang([x, z], 0.4);
  },
  taipei(g) {
    slab(g, 5, 0.4, '#cfd3de', 0);
    lamps(g, 2.35, 0.5, 7);
    taper(g, 1.0, 1.5, 1.9, '#4f9d94', 0.4);
    for (let k = 0; k < 8; k++) {
      const y = 2.3 + k * 0.82;
      taper(g, 1.05, 0.8, 0.74, '#5cb3a8', y);
      slab(g, 2.16, 0.1, '#c8ece4', y + 0.72, 0.02);
      lamps(g, 1.06, y + 0.82, 3, 0.05);
    }
    slab(g, 1.3, 0.5, '#4f9d94', 8.86); slab(g, 0.8, 0.5, '#5cb3a8', 9.36);
    cyl(g, 0.04, 0.14, 1.4, '#dfe6f0', 0, 10.55, 0, 10);
    ball(g, 0.1, red, 0, 11.3, 0);
  },
  menarajam(g) {
    slab(g, 4.4, 0.35, '#d8cbb8', 0);
    lamps(g, 2.05, 0.45, 7);
    slab(g, 2.4, 1.3, '#f2e6cf', 0.35); slab(g, 2.0, 4.4, '#b4523c', 1.65);
    for (const y of [2.6, 3.8, 5.0]) for (const s of [-0.45, 0.45]) { box(g, 0.3, 0.62, 0.06, lit, s, y, 1.01, 0.03); box(g, 0.06, 0.62, 0.3, lit, 1.01, y, s, 0.03); }
    slab(g, 2.4, 0.25, '#f2e6cf', 6.05); slab(g, 1.9, 1.5, '#f2e6cf', 6.3);
    // Muka jam di dua sisi yang menghadap kamera.
    for (const side of [false, true]) {
      const face = group(side ? 0.97 : 0, side ? 0 : 0.97, 1, side ? Math.PI / 2 : 0, g);
      face.position.y = 7.05;
      cyl(face, 0.6, 0.6, 0.06, lit, 0, 0, 0).rotation.x = Math.PI / 2;
      torus(face, 0.6, 0.05, '#4a3a30', 0, 0, 0.03);
      box(face, 0.07, 0.42, 0.04, '#4a3a30', 0, 0.16, 0.06, 0.01);
      box(face, 0.3, 0.07, 0.04, '#4a3a30', 0.12, 0, 0.06, 0.01);
    }
    slab(g, 2.3, 0.22, '#b4523c', 7.8);
    cyl(g, 0.75, 0.9, 0.8, '#f2e6cf', 0, 8.42, 0, 8);
    add(g, new THREE.SphereGeometry(0.8, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), '#3f8f7a', 0, 8.82, 0);
    cyl(g, 0.03, 0.07, 0.9, gold, 0, 10.0, 0, 8);
    ball(g, 0.12, lit, 0, 10.5, 0);
  },
};

const full = build => () => { const g = group(0, 0, 1); build(g); return g; };
const miniature = build => () => {
  const g = group(0, 0, 1);
  box(g, 2.7, 0.14, 2.7, '#8a5233', 0, 0.07, 0, 0.05);
  box(g, 2.4, 0.5, 2.4, '#c4302b', 0, 0.39, 0, 0.1);
  lamps(g, 1.24, 0.66, 6, 0.08);
  const small = group(0, 0, 0.34, 0, g);
  small.position.y = 0.62;
  build(small);
  return g;
};

export const LANDMARK_SETS = {
  ikon: Object.entries(MODELS).flatMap(([id, build]) => [
    { name: `ikon_${id}`, make: full(build), frame: LANDMARK_FRAME, shadow: [96, 34] },
    { name: `ikon_${id}_mini`, make: miniature(build), frame: INCOME_FRAME, shadow: [42, 17] },
  ]),
};
