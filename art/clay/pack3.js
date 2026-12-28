// Paket ketiga: fasilitas, kios pasar induk, dan motor.
import * as THREE from 'three';
import { mat, gold, glow, add, box, ball, cyl, pill, torus, puck, sign, canopy, limb, tube, character } from './kit.js';

const group = parent => { const g = new THREE.Group(); parent?.add(g); return g; };
const at = (parent, x, y, z, ry = 0) => { const g = group(parent); g.position.set(x, y, z); g.rotation.y = ry; return g; };
const FACE = Math.PI / 4;
const person = (parent, x, y, z, o, scale = 0.72) => {
  const g = at(parent, x, y, z, o.ry ?? FACE);
  g.scale.setScalar(scale);
  g.updateMatrixWorld(true);
  character(g, o);
  return g;
};
const cone = (g, r, h, color, x, y, z, seg = 24) => add(g, new THREE.ConeGeometry(r, h, seg), color, x, y, z);

// ---------- fasilitas ----------
function plinth(color = '#e8c9b6', w = 3.4) {
  const g = group();
  box(g, w, 0.24, w, color, 0, 0.1, 0, 0.1);
  return g;
}
// Atap limas membulat.
function hipRoof(g, color, y, w = 3.0, h = 1.1) {
  box(g, w, 0.2, w, color, 0, y, 0, 0.09);
  const r = cone(g, w * 0.66, h, color, 0, y + h / 2 + 0.08, 0, 4);
  r.rotation.y = Math.PI / 4;
  ball(g, 0.14, gold, 0, y + h + 0.1, 0);
}
function hut(wall, roof, label, signColor) {
  const g = plinth();
  box(g, 2.5, 1.75, 2.5, wall, 0, 1.08, 0, 0.3);
  hipRoof(g, roof, 2.06);
  const s = at(g, 0, 0, 0);
  sign(s, label, label.length > 9 ? 2.3 : 1.8, 0.42, 0, 0.42, 1.68, signColor);
  return g;
}
const door = (g, x, color, z = 1.27) => { box(g, 0.66, 1.1, 0.1, color, x, 0.78, z, 0.25); ball(g, 0.055, gold, x + 0.2, 0.75, z + 0.08); };
export const windowPane = (g, x, y, z, ry = 0, w = 0.8) => {
  const p = at(g, x, y, z, ry);
  box(p, w + 0.14, 0.74, 0.1, '#ffffff', 0, 0, 0, 0.12);
  box(p, w, 0.6, 0.12, mat('#9fd8ff', 0.1), 0, 0, 0.01, 0.08);
  box(p, 0.06, 0.6, 0.05, '#ffffff', 0, 0, 0.08, 0.02);
};
const bin = (g, x, z, color) => {
  cyl(g, 0.24, 0.2, 0.62, color, x, 0.53, z);
  puck(g, 0.27, 0.12, color, x, 0.83, z, 0.05);
  torus(g, 0.11, 0.025, '#ffffff', x, 0.54, z + 0.23);
};

export const FACILITIES = {
  toilet() {
    const g = hut('#e3f1fb', '#4f8fd8', 'TOILET', '#2f6fae');
    door(g, -0.55, '#5aaef0');
    door(g, 0.55, '#ff86ad');
    ball(g, 0.13, '#ffffff', -0.55, 1.6, 1.3); ball(g, 0.13, '#ffffff', 0.55, 1.6, 1.3);
    windowPane(g, 1.27, 1.45, 0, Math.PI / 2);
    cyl(g, 0.42, 0.42, 0.6, '#ffd23f', -0.75, 2.85, -0.5);
    return g;
  },
  sampah() {
    const g = hut('#eef6dd', '#57a85e', 'KEBERSIHAN', '#3f8a4a');
    door(g, -0.6, '#a9714a');
    bin(g, 1.55, 0.75, '#3fae5f'); bin(g, 1.55, 0.15, '#ffc93c'); bin(g, 1.55, -0.45, '#4a9be0');
    limb(g, [[-1.45, 0.25, 1.3], [-1.3, 1.5, 0.9]], 0.05, '#c98a54');
    cone(g, 0.24, 0.42, '#e8b04a', -1.47, 0.42, 1.33, 16);
    return g;
  },
  info() {
    const g = hut('#fdeccb', '#f08a3a', 'INFORMASI', '#c96a22');
    windowPane(g, -0.15, 1.2, 1.27, 0, 1.35);
    box(g, 1.7, 0.14, 0.4, '#c98a54', -0.15, 0.78, 1.4, 0.05);
    windowPane(g, 1.27, 1.35, 0, Math.PI / 2);
    ball(g, 0.46, '#4a9be0', 0, 3.75, 0);
    const s = at(g, 0, 3.75, 0, FACE);
    ball(s, 0.08, '#ffffff', 0, 0.2, 0.44);
    pill(s, 0.065, 0.2, '#ffffff', 0, -0.1, 0.45);
    const horn = cone(g, 0.22, 0.45, '#e5584a', 1.35, 2.45, 1.1);
    horn.rotation.set(0, 0, Math.PI / 2 + 0.3);
    return g;
  },
  keamanan() {
    const g = hut('#e6eaf5', '#5d6788', 'KEAMANAN', '#454f70');
    door(g, -0.6, '#6a76a0');
    windowPane(g, 0.45, 1.25, 1.27, 0, 0.7);
    windowPane(g, 1.27, 1.35, 0, Math.PI / 2);
    cyl(g, 0.24, 0.28, 0.14, '#3b3f58', 0, 3.35, 0);
    ball(g, 0.2, glow('#ff5a4a'), 0, 3.52, 0);
    person(g, 1.35, 0.22, 1.4, { shirt: '#4a5578', pants: '#2f3450', hair: '#2f2230', cap: '#2f3450' });
    return g;
  },
  mushola() {
    const g = plinth('#dfe8d8');
    box(g, 2.4, 1.6, 2.4, '#fdfaf0', 0, 1.02, 0, 0.26);
    box(g, 2.7, 0.18, 2.7, '#3fae95', 0, 1.9, 0, 0.08);
    add(g, new THREE.SphereGeometry(1.02, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), '#3fc4a6', 0, 1.98, 0).scale.y = 1.05;
    cone(g, 0.3, 0.5, '#3fc4a6', 0, 3.18, 0);
    cyl(g, 0.035, 0.035, 0.45, gold, 0, 3.55, 0);
    torus(g, 0.17, 0.055, gold, 0, 3.92, 0, Math.PI * 1.45).rotation.set(0, FACE, 2.3);
    door(g, 0, '#a9714a', 1.22);
    torus(g, 0.4, 0.07, gold, 0, 1.3, 1.26, Math.PI);
    for (const x of [-0.75, 0.75]) windowPane(g, x, 1.2, 1.22, 0, 0.3);
    windowPane(g, 1.22, 1.15, 0, Math.PI / 2, 0.9);
    cyl(g, 0.2, 0.22, 2.9, '#fdfaf0', -1.35, 1.6, 1.0);
    cone(g, 0.3, 0.5, '#3fc4a6', -1.35, 3.3, 1.0);
    sign(g, 'MUSHOLA', 1.7, 0.4, 0, 0.36, 1.72, '#2c8a74');
    return g;
  },
  panggung() {
    const g = group();
    // lantai rendah: penyanyi (sprite terpisah) berdiri di bagian depannya
    box(g, 5.2, 0.3, 4.0, '#c98a54', 0, 0.02, -0.35, 0.1);
    box(g, 5.3, 0.14, 4.1, '#e8605a', 0, -0.14, -0.35, 0.06);
    for (let k = 0; k < 11; k++) {
      const x = -2.25 + k * 0.45;
      pill(g, 0.27, 2.5, k % 2 ? '#7a3f9e' : '#63307f', x, 1.55, -2.05);
    }
    for (const x of [-2.55, 2.55]) {
      cyl(g, 0.1, 0.1, 3.6, gold, x, 1.95, -1.75);
      box(g, 0.75, 1.3, 0.65, '#3b3454', x, 0.82, -0.6, 0.16);
      for (const [y, r] of [[0.55, 0.22], [1.12, 0.14]]) { torus(g, r, 0.05, '#8a84a8', x, y, -0.26); ball(g, r * 0.5, '#5a5478', x, y, -0.27); }
    }
    box(g, 5.5, 0.55, 0.3, '#e8605a', 0, 3.75, -1.75, 0.14);
    for (let k = 0; k < 12; k++) ball(g, 0.1, glow(['#ffd86a', '#6fd8ff', '#ff8fd0'][k % 3]), -2.4 + k * 0.437, 3.4, -1.6);
    sign(g, 'PANGGUNG', 2.6, 0.5, 0, 3.76, -1.56, '#8a2f5f');
    return g;
  },
  lesehan() {
    const g = plinth('#f0dcc8', 3.5);
    for (const [x, z, c] of [[-0.8, -0.7, '#e5584a'], [0.8, -0.7, '#3d86d0'], [-0.8, 0.85, '#2fa56a'], [0.8, 0.85, '#e8a12f']]) {
      box(g, 1.35, 0.1, 1.35, c, x, 0.27, z, 0.05);
      box(g, 0.66, 0.12, 0.5, '#d9a566', x, 0.58, z, 0.05);
      for (const s of [-1, 1]) cyl(g, 0.045, 0.045, 0.26, '#a9714a', x + s * 0.24, 0.43, z);
      cyl(g, 0.09, 0.07, 0.22, '#f6a94a', x - 0.12, 0.75, z);
      cyl(g, 0.15, 0.09, 0.1, mat('#fdf8f0', 0.25), x + 0.16, 0.69, z);
      ball(g, 0.2, '#fff1d6', x - 0.42, 0.4, z + 0.36).scale.y = 0.45;
    }
    cyl(g, 0.07, 0.07, 3.0, '#f2d29a', 0, 1.7, 0);
    for (let k = 0; k < 12; k++) add(g, new THREE.SphereGeometry(1.6, 8, 14, (k / 12) * Math.PI * 2, Math.PI / 6, 0, Math.PI * 0.32), mat(k % 2 ? '#fff4dc' : '#f4694e'), 0, 1.85, 0);
    ball(g, 0.11, gold, 0, 3.5, 0);
    sign(g, 'LESEHAN', 1.7, 0.4, 0, 0.3, 1.82, '#8a5a3c');
    return g;
  },
  wastafel() {
    const g = plinth('#d4e8ee');
    for (const x of [-1.2, 1.2]) cyl(g, 0.09, 0.09, 2.6, '#f2d29a', x, 1.5, -0.9);
    cyl(g, 0.75, 0.75, 0.85, '#f08a4b', 0, 3.1, -0.9);
    puck(g, 0.8, 0.18, '#c96a22', 0, 3.5, -0.9);
    cyl(g, 0.07, 0.07, 1.9, '#9a9ab8', 0, 1.9, -0.9);
    for (const [x, z] of [[-0.95, 0.25], [0.95, 0.25], [0, 0.9]]) {
      box(g, 0.72, 0.8, 0.72, '#9fd8ee', x, 0.62, z, 0.16);
      puck(g, 0.45, 0.2, mat('#ffffff', 0.2), x, 1.0, z, 0.08);
      puck(g, 0.33, 0.04, mat('#5cc8ea', 0.1), x, 1.17, z, 0.015);
      tube(g, [[x - 0.2, 1.15, z - 0.3], [x - 0.2, 1.6, z - 0.3], [x, 1.58, z - 0.05], [x, 1.42, z]], 0.045, '#8a8aa8');
    }
    sign(g, 'CUCI TANGAN', 2.3, 0.4, 0, 0.36, 1.72, '#2f7fbe');
    return g;
  },
  banksampah() {
    const g = hut('#dcf2e6', '#2f9b84', 'BANK SAMPAH', '#23806c');
    door(g, -0.65, '#8a5a3c');
    bin(g, 1.55, 0.8, '#3fae5f'); bin(g, 1.55, 0.25, '#ffc93c'); bin(g, 1.55, -0.3, '#e5584a');
    sign(g, 'Rp', 0.7, 0.45, 0.55, 1.5, 1.29, '#ffd23f', '#2f7d4a');
    for (const [x, y, z] of [[1.55, 0.45, -0.85], [1.55, 0.9, -0.85]]) box(g, 0.5, 0.45, 0.6, '#c98a54', x, y, z, 0.1);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; const l = cone(g, 0.2, 0.36, '#ffffff', Math.cos(a) * 0.34, 3.62 + Math.sin(a) * 0.34, 0.05, 3); l.rotation.z = a; }
    return g;
  },
  pendingin() {
    const g = hut('#eaf8ff', '#4a9be0', 'GUDANG ES', '#2f7fbe');
    box(g, 1.0, 1.25, 0.14, mat('#bfe9f8', 0.15), -0.5, 0.86, 1.28, 0.1);
    for (const x of [-0.75, -0.5, -0.25]) box(g, 0.05, 1.05, 0.04, '#ffffff', x, 0.86, 1.37, 0.01);
    for (const [x, y, z] of [[1.55, 0.5, 0.75], [1.55, 0.5, 0.15], [1.55, 1.02, 0.45]]) box(g, 0.52, 0.52, 0.52, new THREE.MeshPhysicalMaterial({ color: '#d8f4ff', roughness: 0.08, transmission: 0.85, ior: 1.3, thickness: 0.4, transparent: true }), x, y, z, 0.12);
    for (let k = 0; k < 3; k++) box(g, 0.95, 0.11, 0.11, '#ffffff', 0, 3.75, 0, 0.04).rotation.set(0, FACE, (k / 3) * Math.PI);
    windowPane(g, 1.27, 1.45, -0.7, Math.PI / 2, 0.55);
    return g;
  },
  genset() {
    const g = plinth('#cfc8d8');
    box(g, 2.7, 1.35, 1.9, '#ffc93c', 0, 0.95, 0, 0.28);
    box(g, 2.8, 0.22, 2.0, '#4a4458', 0, 0.33, 0, 0.08);
    box(g, 1.05, 0.72, 0.1, '#4a4458', -0.65, 1.0, 0.96, 0.08);
    for (let k = 0; k < 4; k++) box(g, 0.85, 0.07, 0.06, '#8a86a8', -0.65, 0.78 + k * 0.15, 1.04, 0.02);
    cyl(g, 0.3, 0.3, 0.1, '#ffffff', 0.55, 1.2, 0.98).rotation.x = Math.PI / 2;
    box(g, 0.04, 0.22, 0.03, '#e5584a', 0.6, 1.27, 1.06, 0.01).rotation.z = -0.6;
    for (const [x, c] of [[0.3, '#e5584a'], [0.65, '#3fae5f'], [1.0, '#4a9be0']]) ball(g, 0.09, glow(c), x, 0.7, 0.97);
    cyl(g, 0.17, 0.17, 1.2, '#5d6788', 0.85, 2.1, -0.4);
    for (const [x, y, r] of [[0.9, 3.0, 0.24], [1.15, 3.4, 0.33], [0.95, 3.85, 0.22]]) ball(g, r, '#e4e2ee', x, y, -0.4);
    sign(g, 'GENSET', 1.6, 0.4, 0, 0.34, 1.72, '#8a5a1a');
    return g;
  },
  damkar() {
    const g = hut('#fde6d8', '#d8403a', 'DAMKAR', '#b02f2a');
    door(g, -0.65, '#c4302b');
    for (const [x, z] of [[0.3, 1.5], [0.72, 1.55], [1.14, 1.45]]) {
      cyl(g, 0.17, 0.17, 0.7, '#e5453c', x, 0.58, z);
      ball(g, 0.17, '#e5453c', x, 0.93, z);
      cyl(g, 0.06, 0.06, 0.14, '#4a4458', x, 1.12, z);
      tube(g, [[x, 1.14, z], [x + 0.22, 1.1, z], [x + 0.2, 0.75, z + 0.1]], 0.03, '#2f2a40');
    }
    torus(g, 0.36, 0.1, '#ffc93c', 1.3, 1.35, -0.1).rotation.y = Math.PI / 2;
    cyl(g, 0.22, 0.26, 0.14, '#4a4458', 0, 3.35, 0);
    ball(g, 0.18, glow('#ffc93c'), 0, 3.5, 0);
    return g;
  },
  posko() {
    const g = hut('#fbfdf8', '#35b7a4', 'POSKO MEDIS', '#1f8f80');
    door(g, -0.6, '#4a9be0');
    box(g, 0.82, 0.82, 0.1, '#ffffff', 0.55, 1.2, 1.29, 0.14);
    box(g, 0.2, 0.62, 0.08, '#e5453c', 0.55, 1.2, 1.36, 0.04);
    box(g, 0.62, 0.2, 0.08, '#e5453c', 0.55, 1.2, 1.37, 0.04);
    box(g, 0.55, 0.14, 1.25, '#ffffff', 1.55, 0.62, 0, 0.06);
    box(g, 0.5, 0.12, 0.35, '#9fd8ee', 1.55, 0.73, -0.38, 0.05);
    for (const z of [-0.45, 0.45]) cyl(g, 0.04, 0.04, 0.34, '#8a8aa8', 1.55, 0.4, z);
    ball(g, 0.38, '#ffffff', 0, 3.6, 0);
    const s = at(g, 0, 3.6, 0, FACE);
    box(s, 0.14, 0.44, 0.08, '#e5453c', 0, 0, 0.36, 0.03);
    box(s, 0.44, 0.14, 0.08, '#e5453c', 0, 0, 0.37, 0.03);
    return g;
  },
};

// ---------- kios pasar induk ----------
const sack = (g, x, y, z, grain) => {
  add(g, new THREE.SphereGeometry(0.3, 28, 20), '#d9b36c', x, y, z).scale.set(1, 1.1, 0.95);
  torus(g, 0.19, 0.06, '#c99a58', x, y + 0.29, z).rotation.x = Math.PI / 2;
  for (let k = 0; k < 9; k++) ball(g, 0.075, grain, x + Math.cos(k * 2.4) * 0.13 * (k % 3), y + 0.32, z + Math.sin(k * 2.4) * 0.13 * (k % 3));
};
const jerry = (g, x, y, z, c) => { box(g, 0.42, 0.62, 0.3, c, x, y, z, 0.1); cyl(g, 0.06, 0.06, 0.12, '#4a4458', x + 0.12, y + 0.36, z); torus(g, 0.09, 0.03, c, x - 0.08, y + 0.33, z); };
const crate = (g, x, y, z, fruit) => { box(g, 0.6, 0.34, 0.5, '#c98a54', x, y, z, 0.06); for (let k = 0; k < 6; k++) ball(g, 0.11, fruit, x - 0.18 + (k % 3) * 0.18, y + 0.2 + (k % 2) * 0.02, z - 0.08 + Math.floor(k / 3) * 0.17); };
const toy = (g, x, y, z, k) => {
  const c = ['#ff6b81', '#3fc4b0', '#ffd23f', '#6fb3ff'][k % 4];
  if (k % 3 === 0) ball(g, 0.16, c, x, y, z);
  else if (k % 3 === 1) box(g, 0.28, 0.28, 0.28, c, x, y, z, 0.06);
  else { ball(g, 0.14, '#c98a54', x, y - 0.03, z); ball(g, 0.11, '#c98a54', x, y + 0.16, z); for (const s of [-1, 1]) ball(g, 0.045, '#c98a54', x + s * 0.08, y + 0.26, z); }
};
function kiosk(color, label, stock, goods) {
  const base = group();
  box(base, 3.1, 0.9, 1.35, color, 0, 0.72, 0, 0.18);
  box(base, 3.34, 0.17, 1.56, '#ffd9a0', 0, 1.24, 0, 0.08);
  // rak di belakang penjual
  box(base, 3.1, 1.75, 0.18, '#f2d29a', 0, 2.2, -0.86, 0.07);
  for (const y of [1.95, 2.62]) box(base, 2.95, 0.09, 0.42, '#a9714a', 0, y, -0.66, 0.03);
  for (let k = 0; k < 6; k++) { stock(base, -1.2 + k * 0.48, 2.2, -0.62, k); stock(base, -1.2 + k * 0.48, 2.87, -0.62, k + 2); }
  for (const x of [-1.62, 1.62]) for (const z of [-0.85, 0.72]) cyl(base, 0.07, 0.07, 2.5, '#d9a94e', x, 2.05, z);
  canopy(base, 3.7, 2.0, 3.42, color, '#fff4dc', 9);
  const front = group();
  sign(front, label, 2.6, 0.46, 0, 0.78, 0.72, '#4a3550');
  goods(front);
  return { base, front };
}
const bottle = (g, x, y, z, k) => { const c = ['#e5584a', '#ffd23f', '#4a9be0', '#7fbf5a'][k % 4]; cyl(g, 0.11, 0.11, 0.34, c, x, y - 0.02, z); cyl(g, 0.05, 0.07, 0.12, '#fff4dc', x, y + 0.2, z); };
export const KIOSKS = {
  vendor0: () => kiosk('#1f9b8a', 'SEMBAKO', bottle, f => { sack(f, -1.1, 1.62, 0.42, '#ffffff'); sack(f, -0.5, 1.6, 0.55, '#8a5a3c'); sack(f, 1.1, 1.62, 0.42, '#ffd23f'); }),
  vendor1: () => kiosk('#e8694a', 'BAHAN MASAK', bottle, f => { crate(f, -1.05, 1.5, 0.45, '#e5453c'); crate(f, -0.38, 1.5, 0.55, '#7fc24a'); crate(f, 1.05, 1.5, 0.45, '#ffb02e'); for (let k = 0; k < 4; k++) ball(f, 0.11, '#fdf3e0', 0.35 + (k % 2) * 0.19, 1.43, 0.45 + Math.floor(k / 2) * 0.18).scale.y = 1.25; }),
  vendor2: () => kiosk('#8a63d2', 'GROSIR MAINAN', toy, f => { toy(f, -1.15, 1.5, 0.5, 2); toy(f, -0.7, 1.5, 0.55, 0); toy(f, 0.75, 1.48, 0.55, 1); toy(f, 1.2, 1.5, 0.45, 5); torus(f, 0.2, 0.045, '#ff9f43', 0.1, 1.4, 0.55).rotation.x = Math.PI / 2; }),
  vendor3: () => kiosk('#5d6788', 'SOLAR', (g, x, y, z, k) => jerry(g, x, y - 0.02, z + 0.04, ['#4a9be0', '#e5584a', '#ffc93c'][k % 3]), f => { jerry(f, -1.1, 1.65, 0.45, '#ffc93c'); jerry(f, -0.6, 1.65, 0.55, '#e5584a'); cyl(f, 0.32, 0.32, 0.72, '#4a9be0', 1.1, 1.7, 0.4); torus(f, 0.32, 0.035, '#2f5f8f', 1.1, 1.85, 0.4).rotation.x = Math.PI / 2; }),
  vendor4: () => kiosk('#c4473f', 'DAGING', (g, x, y, z) => { cyl(g, 0.015, 0.015, 0.18, '#8a8aa8', x, y + 0.25, z); pill(g, 0.12, 0.22, '#d9604c', x, y, z); ball(g, 0.05, '#fff1d6', x - 0.04, y + 0.08, z + 0.1); }, f => {
    for (const [x, z] of [[-1.05, 0.45], [-0.4, 0.55], [1.0, 0.45]]) { puck(f, 0.3, 0.06, mat('#fdf8f0', 0.25), x, 1.33, z); ball(f, 0.2, '#d9604c', x, 1.45, z).scale.set(1.2, 0.6, 1); ball(f, 0.06, '#fff1d6', x + 0.1, 1.55, z); }
    for (let k = 0; k < 3; k++) ball(f, 0.14, '#c98f74', 0.28 + k * 0.14, 1.45 + (k % 2) * 0.12, 0.55);
  }),
};

// ---------- motor ----------
// Dimodelkan menghadap +x (kanan-bawah di layar).
function scooter(body, { rider, parcel }) {
  const g = group();
  for (const x of [-0.82, 0.86]) {
    const w = at(g, x, 0.34, 0);
    torus(w, 0.27, 0.12, '#3b3454', 0, 0, 0);
    cyl(w, 0.17, 0.17, 0.16, '#d4d8e8', 0, 0, 0).rotation.x = Math.PI / 2;
  }
  box(g, 1.5, 0.22, 0.46, '#4a4458', 0.02, 0.4, 0, 0.1);
  box(g, 0.92, 0.55, 0.6, body, -0.55, 0.72, 0, 0.26);
  box(g, 0.82, 0.16, 0.44, '#4a3550', -0.42, 1.05, 0, 0.07);
  const shield = box(g, 0.26, 0.82, 0.62, body, 0.66, 0.82, 0, 0.13);
  shield.rotation.z = 0.28;
  box(g, 0.5, 0.2, 0.5, body, 0.88, 0.66, 0, 0.09);
  limb(g, [[0.64, 1.1, 0], [0.36, 1.38, 0]], 0.07, '#4a4458');
  limb(g, [[0.34, 1.39, -0.46], [0.34, 1.39, 0.46]], 0.045, '#4a4458');
  for (const z of [-0.42, 0.42]) limb(g, [[0.34, 1.39, z - 0.07], [0.34, 1.39, z + 0.07]], 0.075, '#2f2a40');
  ball(g, 0.14, body, 0.46, 1.38, 0);
  ball(g, 0.09, glow('#fff2a8'), 0.6, 1.36, 0);
  ball(g, 0.08, glow('#ff5a4a'), -1.04, 0.86, 0);
  if (parcel) {
    const k = parcel.size ?? 1, y = (rider ? 1.32 : 1.4) + (k - 1) * 0.3;
    box(g, 0.72 * k, 0.62 * k, 0.66 * k, parcel.color ?? '#d9a566', -1.02, y, 0, 0.1);
    box(g, 0.74 * k, 0.1, 0.68 * k, parcel.trim ?? '#a9714a', -1.02, y, 0, 0.03);
  }
  if (rider) {
    const seat = at(g, -0.3, 0.72, 0, Math.PI / 2);
    seat.scale.setScalar(0.82);
    seat.updateMatrixWorld(true);
    // genggaman dihitung di ruang pengendara: setang ada di (0.34, 1.39, ±0.4) pada motor
    const person = character(seat, { ...rider, noLegs: true, grip: [0.48, (1.39 - 0.72) / 0.82, (0.34 + 0.3) / 0.82] });
    // kaki duduk: paha ke depan, betis turun ke pijakan
    for (const s of [-1, 1]) {
      limb(person, [[s * 0.18, 0.52, 0], [s * 0.2, 0.52, 0.55]], 0.11, rider.pants);
      limb(person, [[s * 0.2, 0.52, 0.55], [s * 0.2, 0.02, 0.72]], 0.1, rider.pants);
      ball(person, 0.14, '#4a3035', s * 0.2, -0.03, 0.78).scale.set(0.95, 0.7, 1.35);
    }
    add(person, new THREE.SphereGeometry(0.62, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.46), mat(rider.helmet, 0.25), 0, 1.55, -0.02).rotation.x = -0.18;
  }
  return g;
}
const driver = { shirt: '#f08a4b', pants: '#3f4470', hair: '#3b2a2f', helmet: '#2f9b8a' };
const kurir = { shirt: '#43a047', pants: '#3f4470', hair: '#3b2a2f', helmet: '#1f6b3a' };
const turned = (make, up) => () => { const outer = group(), g = make(); if (up) g.rotation.y = Math.PI / 2; outer.add(g); return outer; };
export const VEHICLES = {
  rider: turned(() => scooter('#e5584a', { rider: driver })),
  rider_up: turned(() => scooter('#e5584a', { rider: driver }), true),
  courier: turned(() => scooter('#2fa56a', { rider: kurir, parcel: true })),
  courier_up: turned(() => scooter('#2fa56a', { rider: kurir, parcel: true }), true),
  courierbike: turned(() => scooter('#2fa56a', { parcel: true })),
  motor: turned(() => scooter('#e5584a', {})),
};

// Kendaraan kurir setelah Pangkalan Kurir ditingkatkan (Lv3 dan Lv5).
const armada = (name, body, helmet, parcel) => {
  const rider = { ...kurir, shirt: body, helmet };
  return { [name]: turned(() => scooter(body, { rider, parcel })), [`${name}_up`]: turned(() => scooter(body, { rider, parcel }), true), [`${name}bike`]: turned(() => scooter(body, { parcel })) };
};
export const ARMADA = {
  ...armada('kurir3', '#2f8fd8', '#1f5f9a', { size: 1.3, color: '#ffd23f', trim: '#c4302b' }),
  ...armada('kurir5', '#c4302b', '#ffc83d', { size: 1.55, color: '#ffc83d', trim: '#8a1f4a' }),
};

// Variasi motor lalu lintas dan parkiran; tiap jenis punya bunyinya sendiri (lihat engine di src/audio.js).
const jenis = {
  bebek: ['#2f6fd8', { shirt: '#f4f6fb', pants: '#3f4470', hair: '#3b2a2f', helmet: '#e4483f' }, g => { // keranjang depan
    box(g, 0.42, 0.34, 0.5, '#d9a566', 1.12, 1.02, 0, 0.08); box(g, 0.46, 0.06, 0.54, '#a9714a', 1.12, 1.21, 0, 0.02);
  }],
  duatak: ['#3f9e58', { shirt: '#3a3450', pants: '#5a4a3a', hair: '#2f2230', helmet: '#ffd23f' }, g => { // knalpot panjang dan spakbor tinggi
    limb(g, [[-0.2, 0.42, 0.36], [-1.25, 0.72, 0.36]], 0.09, '#d4d8e8'); box(g, 0.55, 0.09, 0.34, '#3f9e58', 0.98, 0.92, 0, 0.04);
  }],
  sport: ['#d8382f', { shirt: '#22304f', pants: '#22304f', hair: '#2f2230', helmet: '#d8382f' }, g => { // fairing dan kaca depan
    box(g, 0.6, 0.62, 0.68, '#d8382f', 0.72, 0.84, 0, 0.24); box(g, 0.08, 0.36, 0.48, '#9fd6ef', 0.86, 1.34, 0, 0.03).rotation.z = 0.5;
    box(g, 0.5, 0.2, 0.46, '#fff6e6', -0.95, 1.02, 0, 0.08);
  }],
  matic: ['#ff86ad', { shirt: '#ffd23f', pants: '#35557a', hair: '#7a4630', helmet: '#fff1d0' }, g => { // berboncengan
    const seat = at(g, -0.82, 0.74, 0, Math.PI / 2);
    seat.scale.setScalar(0.7);
    const child = character(seat, { shirt: '#6fc3ff', pants: '#3f4470', hair: '#2f2230', noLegs: true });
    add(child, new THREE.SphereGeometry(0.62, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.46), mat('#3fc4b0', 0.25), 0, 1.55, -0.02).rotation.x = -0.18;
  }],
};
const hias = (body, opts, extra) => () => { const g = scooter(body, opts); extra(g); return g; };
export const MOTORS = Object.fromEntries(Object.entries(jenis).flatMap(([name, [body, rider, extra]]) => [
  [name, turned(hias(body, { rider }, extra))],
  [`${name}_up`, turned(hias(body, { rider }, extra), true)],
  [`${name}bike`, turned(hias(body, {}, name === 'matic' ? () => {} : extra))],
]));
