// Bangunan pemasukan dan aksesori cuaca.
// Render: python art/clay/render.py 64 income,acc  lalu pindahkan ke src/assets/tier/.
import * as THREE from 'three';
import { add, box, ball, cyl, torus, gold, glass, glow, group, canopy, sign, limb } from './kit.js';
import { INCOME_FRAME, ACC_FRAME } from '../../src/game/tier-frames.js';

const FRONT = Math.PI / 4; // bidang depan menghadap kamera
const base = color => { const g = group(0, 0, 0.82); box(g, 2.7, 0.14, 2.7, color, 0, 0.07, 0, 0.05); return g; };
const turned = g => group(0, 0, 1, FRONT, g);

const BUILDINGS = {
  toiletbayar() {
    const g = base('#e8d2a8'), f = turned(g);
    box(f, 2.3, 1.9, 1.4, '#fff4d8', 0, 1.09, -0.2, 0.1); box(f, 2.5, 0.22, 1.6, gold, 0, 2.14, -0.2, 0.07);
    for (const [x, c] of [[-0.52, '#5aaef0'], [0.52, '#ff86ad']]) { box(f, 0.7, 1.35, 0.08, c, x, 0.82, 0.52, 0.04); ball(f, 0.06, gold, x + 0.22, 0.82, 0.58); }
    sign(f, 'VIP', 1.0, 0.36, 0, 2.5, 0.4, '#8a1f4a', '#ffd23f');
    return g;
  },
  atm() {
    const g = base('#dfe4fb'), f = turned(g);
    box(f, 1.5, 2.2, 1.1, '#2f8fd8', 0, 1.24, -0.1, 0.18); box(f, 1.0, 0.62, 0.08, glow('#bfe6f5'), 0, 1.62, 0.46, 0.03);
    box(f, 1.0, 0.16, 0.34, '#fff1d0', 0, 1.02, 0.55, 0.05);
    for (let k = 0; k < 6; k++) box(f, 0.13, 0.06, 0.09, '#4a4458', -0.2 + (k % 3) * 0.2, 1.12, 0.5 + Math.floor(k / 3) * 0.13, 0.02);
    sign(f, 'ATM', 1.2, 0.44, 0, 2.55, 0.35, '#ffd23f', '#3a2a10');
    return g;
  },
  capit() {
    const g = base('#f6dcc0'), f = turned(g);
    box(f, 1.7, 0.85, 1.4, '#e4483f', 0, 0.56, 0, 0.14); box(f, 1.56, 1.25, 1.26, glass, 0, 1.62, 0, 0.05); box(f, 1.76, 0.34, 1.46, '#e4483f', 0, 2.4, 0, 0.14);
    for (const [x, z, c] of [[-0.45, 0.2, '#ffd23f'], [0, -0.1, '#7fc24a'], [0.45, 0.15, '#ff9ac4'], [-0.15, 0.35, '#6fc3ff'], [0.25, -0.3, '#c98a54']]) { ball(f, 0.2, c, x, 1.18, z); ball(f, 0.13, c, x, 1.43, z); }
    cyl(f, 0.03, 0.03, 0.4, '#b9b2c6', 0.1, 2.05, 0); for (const s of [-1, 1]) limb(f, [[0.1, 1.86, 0], [0.1 + s * 0.14, 1.66, 0]], 0.03, '#b9b2c6');
    ball(f, 0.1, gold, -0.45, 0.72, 0.76); box(f, 0.4, 0.3, 0.06, '#5a3346', 0.4, 0.5, 0.71, 0.02);
    return g;
  },
  photobooth() {
    const g = base('#e8e0ee'), f = turned(g);
    box(f, 2.0, 2.1, 1.2, '#7a56c9', 0, 1.19, -0.2, 0.14);
    for (let k = 0; k < 5; k++) cyl(f, 0.11, 0.13, 1.6, k % 2 ? '#e4483f' : '#c4302b', -0.66 + k * 0.2, 0.94, 0.46);
    box(f, 0.72, 0.9, 0.08, '#fff1d0', 0.5, 1.25, 0.46, 0.04); ball(f, 0.2, '#3a3450', 0.5, 1.42, 0.52); ball(f, 0.1, glow('#bfe6f5'), 0.5, 1.42, 0.69);
    sign(f, 'FOTO', 1.5, 0.45, 0, 2.55, 0.3, '#ffd23f', '#3a2a10');
    return g;
  },
  pijat() {
    const g = base('#dff0dd'), f = turned(g);
    for (const x of [-0.62, 0.62]) {
      box(f, 0.82, 0.34, 0.85, '#8a5233', x, 0.5, 0.1, 0.14); box(f, 0.82, 1.0, 0.3, '#a8693f', x, 1.05, -0.32, 0.14); ball(f, 0.2, '#fff1d0', x, 1.62, -0.24);
      for (const s of [-1, 1]) box(f, 0.16, 0.3, 0.8, '#5b3424', x + s * 0.42, 0.76, 0.12, 0.07);
    }
    for (const x of [-1.15, 1.15]) cyl(f, 0.06, 0.06, 2.3, '#fff1d0', x, 1.29, -0.7);
    const roof = group(0, -0.55, 1, 0, f); canopy(roof, 2.6, 0.9, 2.45, '#2f9b6a', '#fff1d0', 7);
    sign(f, 'PIJAT', 1.3, 0.34, 0, 2.95, -0.4, '#8a5233');
    return g;
  },
  kiossewa() {
    const g = base('#f2e3c8'), f = turned(g);
    box(f, 2.2, 2.0, 0.9, '#fff1d0', 0, 1.14, -0.55, 0.08); box(f, 2.3, 0.8, 0.5, '#d9a566', 0, 0.54, 0.45, 0.08); box(f, 2.4, 0.12, 0.66, '#8a5233', 0, 0.99, 0.45, 0.05);
    for (const [x, c] of [[-0.75, '#e4483f'], [-0.25, '#ffd23f'], [0.25, '#3fc4b0'], [0.75, '#7a56c9']]) box(f, 0.34, 0.42, 0.3, c, x, 1.28, 0.42, 0.08);
    for (const x of [-1.05, 1.05]) cyl(f, 0.05, 0.05, 1.3, '#8a5233', x, 1.7, 0.45);
    canopy(f, 2.5, 1.0, 2.35, '#c4302b', '#fff1d0', 7);
    sign(f, 'KIOS SEWA', 1.8, 0.36, 0, 2.9, -0.1, '#8a5233');
    return g;
  },
};

// Kepala orang berpusat kira-kira di y = 1,5 (lihat character() di kit.js).
const acc = build => () => { const g = group(0, 0.05, 1, FRONT); build(g); return g; };
const umbrella = color => acc(g => {
  cyl(g, 0.03, 0.03, 1.6, '#8a5233', 0.34, 1.72, 0.16).rotation.z = 0.14;
  const top = add(g, new THREE.SphereGeometry(0.86, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), color, 0.18, 2.22, 0.12);
  top.scale.y = 0.52;
  ball(g, 0.06, gold, 0.18, 2.68, 0.12);
});
const balloon = color => acc(g => {
  limb(g, [[0.42, 0.82, 0.12], [0.56, 1.6, 0.1], [0.5, 2.3, 0.05]], 0.012, '#8a86a0');
  ball(g, 0.34, color, 0.5, 2.68, 0.05).scale.y = 1.2;
});

const ACCESSORIES = {
  acc_payung0: umbrella('#e4483f'), acc_payung1: umbrella('#2f8fd8'), acc_payung2: umbrella('#ffb02e'),
  acc_jas: acc(g => {
    cyl(g, 0.27, 0.45, 0.72, '#ffd23f', 0, 0.78, 0); torus(g, 0.45, 0.03, '#e8a53f', 0, 0.43, 0).rotation.x = Math.PI / 2;
    add(g, new THREE.SphereGeometry(0.6, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.34), '#ffd23f', 0, 1.56, 0);
    torus(g, 0.52, 0.04, '#e8a53f', 0, 1.85, 0).rotation.x = Math.PI / 2;
  }),
  acc_topi: acc(g => { cyl(g, 0.72, 0.74, 0.06, '#f0c95a', 0, 1.95, 0); ball(g, 0.4, '#f0c95a', 0, 1.97, 0).scale.y = 0.7; torus(g, 0.39, 0.05, '#e4483f', 0, 2.02, 0).rotation.x = Math.PI / 2; }),
  acc_es: acc(g => { cyl(g, 0.13, 0.1, 0.34, '#e8943a', 0.44, 0.92, 0.22); cyl(g, 0.145, 0.145, 0.05, '#ffffff', 0.44, 1.11, 0.22); cyl(g, 0.02, 0.02, 0.28, '#e4483f', 0.48, 1.24, 0.22).rotation.z = -0.3; }),
  acc_kipas: acc(g => { cyl(g, 0.025, 0.025, 0.3, '#8a5233', 0.46, 0.86, 0.22); const fan = cyl(g, 0.26, 0.26, 0.05, '#3fc4b0', 0.48, 1.18, 0.22); fan.rotation.x = Math.PI / 2; torus(g, 0.26, 0.03, '#fff1d0', 0.48, 1.18, 0.22); }),
  acc_balon0: balloon('#ff5f57'), acc_balon1: balloon('#6fc3ff'),
  acc_bando: acc(g => { torus(g, 0.5, 0.04, '#e4483f', 0, 1.56, 0, Math.PI); for (const x of [-0.34, 0.34]) { ball(g, 0.18, glow('#ffd23f'), x, 2.14, 0); limb(g, [[x * 0.8, 1.95, 0], [x, 2.1, 0]], 0.025, '#e4483f'); } }),
  acc_syal: acc(g => { torus(g, 0.19, 0.085, '#c4302b', 0, 1.04, 0.02).rotation.x = Math.PI / 2; box(g, 0.14, 0.38, 0.08, '#c4302b', 0.12, 0.82, 0.24, 0.03); }),
};

export const EXTRA_SETS = {
  income: Object.entries(BUILDINGS).map(([name, make]) => ({ name, make, frame: INCOME_FRAME })),
  acc: Object.entries(ACCESSORIES).map(([name, make]) => ({ name, make, frame: ACC_FRAME })),
};
