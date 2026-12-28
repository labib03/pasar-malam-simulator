// Bangunan pemasukan.
// Render: python art/clay/render.py 64 income  lalu pindahkan ke src/assets/tier/.
import * as THREE from 'three';
import { add, box, ball, cyl, torus, gold, glass, glow, group, canopy, sign, limb } from './kit.js';
import { ARMADA, MOTORS } from './pack3.js';
import { INCOME_FRAME } from '../../src/game/tier-frames.js';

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

// Fasilitas karyawan, kurir, dan hubungan warga. Pindahkan hasil set "warga" dan "armada" ke src/assets/tier/.
const WARGA = {
  poskaryawan() {
    const g = base('#e8e0ee'), f = turned(g);
    box(f, 2.2, 1.7, 1.3, '#fff4d8', 0, 0.99, -0.25, 0.1); box(f, 2.5, 0.24, 1.6, '#2f8fd8', 0, 1.96, -0.25, 0.08);
    for (let k = 0; k < 4; k++) { box(f, 0.4, 1.1, 0.08, k % 2 ? '#3fc4b0' : '#ffb02e', -0.72 + k * 0.48, 0.74, 0.42, 0.04); ball(f, 0.045, gold, -0.6 + k * 0.48, 0.78, 0.48); }
    sign(f, 'KARYAWAN', 1.9, 0.38, 0, 2.3, 0.2, '#1f5f9a');
    return g;
  },
  pangkalan() {
    const g = base('#d9d6de'), f = turned(g);
    for (const x of [-1.05, 1.05]) for (const z of [-0.75, 0.55]) cyl(f, 0.07, 0.07, 1.9, '#5a5470', x, 1.09, z);
    canopy(f, 2.6, 1.7, 2.1, '#2fa56a', '#fff1d0', 7);
    for (const [x, z, c, k] of [[-0.6, -0.3, '#d9a566', 0.62], [0.05, -0.35, '#c98a54', 0.5], [-0.55, -0.28, '#e8b878', 0.4]]) box(f, k, k, k, c, x, k === 0.4 ? 0.97 : 0.14 + k / 2, z, 0.07);
    for (const x of [0.62]) { torus(f, 0.28, 0.1, '#3a3450', x - 0.3, 0.45, 0.35); torus(f, 0.28, 0.1, '#3a3450', x + 0.4, 0.45, 0.35); box(f, 0.8, 0.26, 0.3, '#2fa56a', x + 0.05, 0.68, 0.35, 0.12); limb(f, [[x + 0.4, 0.7, 0.35], [x + 0.5, 1.15, 0.35]], 0.05, '#3a3450'); }
    sign(f, 'KURIR', 1.4, 0.38, 0, 2.75, 0.1, '#1f6b3a');
    return g;
  },
  balaiwarga() {
    const g = base('#f2e3c8'), f = turned(g);
    box(f, 2.4, 0.22, 2.0, '#c98a54', 0, 0.25, 0, 0.06);
    for (const x of [-1.0, 1.0]) for (const z of [-0.75, 0.75]) cyl(f, 0.08, 0.09, 1.6, '#8a5233', x, 1.16, z);
    const roof = (w, h, y, c) => { const m = cyl(f, 0.12, w, h, c, 0, y, 0, 4); m.rotation.y = Math.PI / 4; };
    roof(1.95, 0.6, 2.25, '#c4523a'); roof(1.1, 0.55, 2.75, '#a83f2c'); ball(f, 0.11, gold, 0, 3.1, 0);
    for (const x of [-0.5, 0.15, 0.7]) { cyl(f, 0.19, 0.22, 0.34, '#fff1d0', x, 0.53, 0.15); ball(f, 0.13, '#ffcba0', x, 0.84, 0.15); }
    sign(f, 'BALAI WARGA', 2.1, 0.36, 0, 0.3, 1.12, '#8a5233');
    return g;
  },
  taman() {
    const g = base('#bfe09a');
    for (const [x, z] of [[-0.9, -0.9], [0, -1.0], [0.9, -0.9], [-1.0, 0], [-0.9, 0.9]]) {
      cyl(g, 0.1, 0.13, 0.55, '#8a5233', x, 0.42, z);
      ball(g, 0.46, '#4f9a45', x, 0.98, z); ball(g, 0.32, '#63b453', x + 0.18, 1.3, z - 0.08);
    }
    for (let k = 0; k < 4; k++) { box(g, 0.56, 0.42, 0.42, '#5aa84a', -0.45 + k * 0.45, 0.34, 1.05 - k * 0.04, 0.2); box(g, 0.42, 0.42, 0.56, '#5aa84a', 1.05 - k * 0.04, 0.34, -0.45 + k * 0.45, 0.2); }
    for (const [x, z, c] of [[0.05, 0.25, '#ff86ad'], [0.4, -0.1, '#ffd23f'], [-0.2, -0.2, '#fff1d0'], [0.25, 0.45, '#ff6a5a']]) { cyl(g, 0.02, 0.02, 0.22, '#3f7a35', x, 0.25, z); ball(g, 0.1, c, x, 0.4, z); }
    return g;
  },
};
const VEHICLE_FRAME = [120, 144, 60, 106];

export const EXTRA_SETS = {
  income: Object.entries(BUILDINGS).map(([name, make]) => ({ name, make, frame: INCOME_FRAME })),
  warga: Object.entries(WARGA).map(([name, make]) => ({ name, make, frame: INCOME_FRAME })),
  motor: Object.entries(MOTORS).map(([name, make]) => ({ name, make, frame: VEHICLE_FRAME, shadow: [30, 11] })),
  armada: Object.entries(ARMADA).map(([name, make]) => ({ name, make, frame: VEHICLE_FRAME, shadow: [30, 11] })),
};
