// Lapangan Acara: rangka yang dibangun bertahap, enam panggung/hiasan utama, truk, bahan, dan tenda panitia.
// Render: python art/clay/render.py 64 acara  lalu pindahkan acara_*.png ke src/assets/tier/.
import * as THREE from 'three';
import { add, box, ball, cyl, torus, pill, puck, gold, glow, group, canopy, sign, limb, tube } from './kit.js';
import { CAR_FRAME, INCOME_FRAME, LANDMARK_FRAME } from '../../src/game/tier-frames.js';

const STEEL = '#8f96ad', WOOD = '#c98a54', LAMPS = ['#ffd86a', '#6fd8ff', '#ff8fd0'];
const cone = (g, r, h, c, x, y, z, seg = 32) => cyl(g, 0.01, r, h, c, x, y, z, seg);
const rod = (g, a, b, r = 0.05, c = STEEL) => limb(g, [a, b], r, c);

// Menara rangka besi: empat kaki dengan palang silang.
function tower(g, x, z, h, w = 0.5) {
  for (const dx of [-w / 2, w / 2]) for (const dz of [-w / 2, w / 2]) cyl(g, 0.05, 0.05, h, STEEL, x + dx, h / 2, z + dz, 10);
  for (let y = 0.3; y < h - 0.3; y += 0.7) {
    rod(g, [x - w / 2, y, z + w / 2], [x + w / 2, y + 0.6, z + w / 2], 0.035);
    rod(g, [x + w / 2, y, z + w / 2], [x + w / 2, y + 0.6, z - w / 2], 0.035);
  }
}
function beam(g, y, z, half) {
  for (const dy of [0, 0.4]) rod(g, [-half, y + dy, z], [half, y + dy, z], 0.055);
  for (let x = -half, n = 0; x < half - 0.1; x += 0.5, n++) rod(g, [x, y + (n % 2) * 0.4, z], [x + 0.5, y + (1 - (n % 2)) * 0.4, z], 0.035);
}
const ladder = (g, x, z, h) => {
  for (const dx of [-0.2, 0.2]) rod(g, [x + dx, 0, z + 0.8], [x + dx, h, z], 0.045, '#f2b441');
  for (let k = 1; k < h / 0.4; k++) { const t = (k * 0.4) / h; rod(g, [x - 0.2, h * t, z + 0.8 * (1 - t)], [x + 0.2, h * t, z + 0.8 * (1 - t)], 0.035, '#f2b441'); }
};
const planks = (g, x, z, n = 5) => { for (let k = 0; k < n; k++) box(g, 1.9, 0.12, 0.3, k % 2 ? WOOD : '#dba66e', x + (k % 2) * 0.12, 0.07 + Math.floor(k / 2) * 0.13, z + (k % 2) * 0.34, 0.03); };
function deck(g, skirt, trim) {
  box(g, 6.6, 0.6, 3.2, skirt, 0, 0.3, -0.5, 0.08);
  box(g, 6.8, 0.14, 3.4, trim, 0, 0.66, -0.5, 0.05);
  for (let k = 0; k < 3; k++) box(g, 1.1, 0.2 + k * 0.2, 0.3, WOOD, 2.3, 0.1 + k * 0.1, 1.95 - k * 0.28, 0.03);
}
function speakers(g, body = '#3b3454') {
  for (const x of [-3.75, 3.75]) for (let k = 0; k < 3; k++) {
    box(g, 0.9, 0.85, 0.8, body, x, 0.45 + k * 0.88, 0.2, 0.12);
    torus(g, 0.24, 0.05, '#8a84a8', x, 0.45 + k * 0.88, 0.62);
    ball(g, 0.13, '#6a6488', x, 0.45 + k * 0.88, 0.6);
  }
}
// Atap rangka berlampu dengan papan nama; dipakai semua panggung musik.
function roof(g, text, bg, fg) {
  for (const x of [-3.2, 3.2]) tower(g, x, -1.7, 5.2);
  beam(g, 4.8, -1.45, 3.4);
  for (let k = 0; k < 9; k++) { const x = -2.8 + k * 0.7; cyl(g, 0.12, 0.17, 0.26, '#3b3454', x, 4.6, -1.3); ball(g, 0.13, glow(LAMPS[k % 3]), x, 4.42, -1.26); }
  sign(g, text, 4.2, 0.72, 0, 5.55, -1.3, bg, fg);
}
const backdrop = (g, colors) => { for (let k = 0; k < 15; k++) pill(g, 0.24, 3.1, colors[k % colors.length], -2.8 + k * 0.4, 2.5, -1.75); };
const mic = (g, x, z) => { rod(g, [x, 0.72, z], [x, 1.7, z], 0.03, '#4a4458'); ball(g, 0.09, '#2f2a40', x, 1.76, z); };
const balloons = (g, x, y, z, list) => list.forEach((c, k) => {
  const bx = x + (k - (list.length - 1) / 2) * 0.42, by = y + (k % 2) * 0.4;
  rod(g, [x, y - 1.5, z], [bx, by - 0.25, z], 0.012, '#8a86a0');
  ball(g, 0.27, c, bx, by, z).scale.y = 1.2;
});

const BIG = {
  rangka1(g) {
    for (const x of [-3, -1, 1, 3]) for (const z of [-1.9, 0.9]) cyl(g, 0.07, 0.07, 0.62, STEEL, x, 0.31, z, 10);
    for (const z of [-1.9, 0.9]) rod(g, [-3.1, 0.6, z], [3.1, 0.6, z]);
    for (const x of [-3, -1, 1, 3]) rod(g, [x, 0.6, -1.9], [x, 0.6, 0.9]);
    for (let k = 0; k < 6; k++) box(g, 0.42, 0.1, 3.0, k % 2 ? WOOD : '#dba66e', -2.9 + k * 0.45, 0.7, -0.5, 0.03);
    tower(g, -3.2, -1.7, 2.6);
    ladder(g, -2.4, -1.2, 2.3);
    planks(g, 2.4, 1.9);
    for (const x of [0.2, 0.75]) { cone(g, 0.2, 0.55, '#ff8a3d', x, 0.3, 2.3); cyl(g, 0.12, 0.14, 0.1, '#fff4e2', x, 0.32, 2.3); }
  },
  rangka2(g) {
    deck(g, '#a9714a', WOOD);
    for (const x of [-3.2, 3.2]) tower(g, x, -1.7, 5.2);
    beam(g, 4.8, -1.45, 3.4);
    for (let k = 0; k < 7; k++) pill(g, 0.24, 2.6, k % 2 ? '#3d86d0' : '#4f9be0', -2.7 + k * 0.4, 2.7, -1.75); // terpal baru setengah terpasang
    ladder(g, 1.9, -1.2, 4.6);
    box(g, 0.9, 0.85, 0.8, '#3b3454', -3.75, 0.45, 0.4, 0.12);
    tube(g, [[-3.6, 0.1, 1], [-2.4, 0.05, 1.9], [-1, 0.05, 1.6], [0.4, 0.05, 2.2]], 0.05, '#2f2a40');
    for (const x of [-0.3, 0.3]) box(g, 0.55, 0.5, 0.5, '#dba66e', x, 0.98 + (x > 0 ? 0 : 0.02), 0.3, 0.05);
  },
  dangdut(g) {
    deck(g, '#7a3f9e', '#ffc83d');
    backdrop(g, ['#e4488f', '#c43a7c']);
    roof(g, 'PANGGUNG DANGDUT', '#8a1f6a', '#ffe27a');
    speakers(g);
    mic(g, -0.9, 0.6); mic(g, 0.9, 0.6);
    box(g, 1.3, 0.14, 0.45, '#2f2a40', -1.9, 1.5, -0.7, 0.04); box(g, 1.2, 0.05, 0.2, '#fff8e8', -1.9, 1.59, -0.6, 0.01);
    for (const x of [-2.4, -1.4]) rod(g, [x, 0.72, -0.7], [x, 1.45, -0.7], 0.04, '#4a4458');
    for (const [x, r] of [[1.6, 0.42], [2.25, 0.32]]) { cyl(g, r, r * 0.85, 0.7, '#c4462f', x, 1.1, -0.7); cyl(g, r * 0.95, r * 0.95, 0.05, '#fff1d6', x, 1.47, -0.7); }
  },
  agustus(g) {
    deck(g, '#e4303a', '#ffffff');
    backdrop(g, ['#e4303a', '#ffffff']);
    roof(g, 'HUT KEMERDEKAAN', '#c4202a', '#ffffff');
    // Panjat pinang: batang licin dengan roda hadiah di puncak.
    cyl(g, 0.15, 0.2, 7.2, '#b9794a', -3.9, 3.6, 1.3);
    torus(g, 0.95, 0.07, '#f2b441', -3.9, 6.7, 1.3).rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 4; rod(g, [-3.9 - Math.cos(a) * 0.95, 6.7, 1.3 - Math.sin(a) * 0.95], [-3.9 + Math.cos(a) * 0.95, 6.7, 1.3 + Math.sin(a) * 0.95], 0.035, '#f2b441'); }
    ['#3d86d0', '#ffc23d', '#2fa56a', '#e4488f', '#7a56c9', '#ff8a3d'].forEach((c, k) => { const a = (k / 6) * Math.PI * 2, x = -3.9 + Math.cos(a) * 0.95, z = 1.3 + Math.sin(a) * 0.95; rod(g, [x, 6.7, z], [x, 6.3, z], 0.015, '#8a86a0'); box(g, 0.36, 0.36, 0.36, c, x, 6.1, z, 0.06); });
    box(g, 1.0, 0.32, 0.05, '#e4303a', -3.35, 7.65, 1.3, 0.02); box(g, 1.0, 0.32, 0.05, '#ffffff', -3.35, 7.33, 1.3, 0.02);
    cyl(g, 0.03, 0.03, 0.9, gold, -3.88, 7.55, 1.3, 10);
    mic(g, 0, 0.6);
  },
  lebaran(g) {
    deck(g, '#1f7a5c', '#ffc83d');
    backdrop(g, ['#2c9a78', '#23866a']);
    for (const x of [-3.2, 3.2]) { cyl(g, 0.28, 0.32, 4.9, '#fff4dc', x, 2.45, -1.5); puck(g, 0.45, 0.3, gold, x, 4.9, -1.5); ball(g, 0.42, '#2c9a78', x, 5.5, -1.5); cone(g, 0.1, 0.5, gold, x, 6.05, -1.5); }
    box(g, 6.6, 0.5, 0.4, '#fff4dc', 0, 4.65, -1.5, 0.1);
    sign(g, 'SELAMAT LEBARAN', 4.2, 0.66, 0, 4.68, -1.24, '#1f7a5c', '#ffe27a');
    // Bulan sabit dan bintang.
    torus(g, 0.62, 0.15, gold, 0, 5.95, -1.4, Math.PI * 1.35).rotation.z = Math.PI * 0.35;
    const star = ball(g, 0.2, glow('#ffe27a'), 0.28, 6.05, -1.35); star.scale.z = 0.5;
    // Ketupat bergantung.
    for (let k = 0; k < 6; k++) { const x = -2.4 + k * 0.96, y = 3.65 - (k % 2) * 0.35; rod(g, [x, 4.4, -1.1], [x, y, -1.1], 0.02, '#e8d27a'); const k1 = box(g, 0.46, 0.46, 0.22, k % 2 ? '#8fce5a' : '#c4e07a', x, y - 0.2, -1.1, 0.05); k1.rotation.z = Math.PI / 4; }
    // Bedug.
    const drum = cyl(g, 0.8, 0.8, 1.5, '#a5462f', -1.5, 1.75, 0.1); drum.rotation.x = Math.PI / 2;
    const skin = cyl(g, 0.74, 0.74, 0.08, '#fff1d6', -1.5, 1.75, 0.88); skin.rotation.x = Math.PI / 2;
    torus(g, 0.78, 0.06, gold, -1.5, 1.75, 0.86);
    for (const x of [-2.2, -0.8]) box(g, 0.2, 1.0, 1.4, '#6b3a24', x, 1.2, 0.1, 0.05);
    for (const x of [1.0, 1.8]) { cyl(g, 0.3, 0.24, 0.5, '#fff4dc', x, 0.98, 0.3); ball(g, 0.42, '#3f9e58', x, 1.45, 0.3); }
  },
  tahunbaru(g) {
    deck(g, '#27336f', '#ffc83d');
    backdrop(g, ['#34449a', '#2b3a86']);
    roof(g, 'TAHUN BARU', '#1c2558', '#ffe27a');
    speakers(g, '#27336f');
    // Jam menjelang tengah malam.
    const face = cyl(g, 1.25, 1.25, 0.16, '#fff8e8', 0, 2.75, -1.25); face.rotation.x = Math.PI / 2;
    torus(g, 1.27, 0.12, gold, 0, 2.75, -1.18);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ball(g, k % 3 ? 0.05 : 0.09, k % 3 ? '#3b3454' : '#e4483f', Math.sin(a) * 1.02, 2.75 + Math.cos(a) * 1.02, -1.14); }
    rod(g, [0, 2.75, -1.1], [-0.1, 3.4, -1.1], 0.06, '#3b3454'); rod(g, [0, 2.75, -1.08], [-0.34, 3.58, -1.08], 0.04, '#e4483f');
    balloons(g, -2.3, 2.6, 0.2, ['#ffc23d', '#e4488f', '#6fd8ff']); balloons(g, 2.3, 2.6, 0.2, ['#6fd8ff', '#ffc23d', '#e4488f']);
    for (const s of [-1, 1]) { const horn = cone(g, 0.34, 1.3, s > 0 ? '#e4488f' : '#ffc23d', s * 1.35, 1.25, 0.7); horn.rotation.z = Math.PI + s * 0.5; }
    mic(g, 0, 0.8);
  },
  liburan(g) {
    // Istana balon.
    box(g, 6.2, 0.75, 4.2, '#3d9be0', 0, 0.4, -0.5, 0.34);
    for (let k = 0; k < 6; k++) pill(g, 0.36, 3.2, k % 2 ? '#ffc23d' : '#ff6a5a', -2.0 + k * 0.8, 0.85, -0.3).rotation.x = Math.PI / 2;
    const wall = (x1, z1, x2, z2, c) => { for (let y = 1.2; y < 2.4; y += 0.42) limb(g, [[x1, y, z1], [x2, y, z2]], 0.24, c[Math.round((y - 1.2) / 0.42) % c.length]); };
    wall(-2.6, -2.2, 2.6, -2.2, ['#ff8fd0', '#ffe27a']); wall(-2.7, -2.0, -2.7, 0.9, ['#6fd8ff', '#ffe27a']); wall(2.7, -2.0, 2.7, 0.9, ['#6fd8ff', '#ffe27a']);
    for (const [x, z, c, h] of [[-2.7, -2.2, '#7a56c9', 3.6], [2.7, -2.2, '#7a56c9', 3.6], [-2.7, 1.2, '#2fa56a', 2.7], [2.7, 1.2, '#2fa56a', 2.7]]) {
      pill(g, 0.5, h - 0.9, c, x, h / 2 + 0.4, z); cone(g, 0.68, 1.15, '#e4483f', x, h + 0.95, z); ball(g, 0.14, gold, x, h + 1.6, z);
    }
    tube(g, [[-2.2, 2.7, 1.3], [-1.3, 3.5, 1.3], [0, 3.8, 1.3], [1.3, 3.5, 1.3], [2.2, 2.7, 1.3]], 0.3, '#ff6a5a');
    sign(g, 'LIBUR SEKOLAH', 3.0, 0.6, 0, 3.75, 1.62, '#7a56c9', '#fff8e8');
    box(g, 1.5, 0.3, 1.4, '#ffc23d', 0, 0.2, 2.1, 0.14);
    balloons(g, -3.5, 3.4, 1.7, ['#ffc23d', '#ff6a5a']); balloons(g, 3.5, 3.4, 1.7, ['#6fd8ff', '#ff8fd0']);
  },
  kuliner(g) {
    // Tiga tenda jajanan mengelilingi wajan raksasa.
    [[-2.75, -0.6, '#e4483f', '#d9a05a'], [0, -1.9, '#2fa56a', '#c98a54'], [2.75, -0.6, '#f2a52f', '#d9a05a']].forEach(([x, z, c, table]) => {
      const t = group(x, z, 1, 0, g);
      for (const dx of [-1.0, 1.0]) for (const dz of [-0.7, 0.7]) cyl(t, 0.07, 0.08, 2.3, '#fff1d0', dx, 1.15, dz, 12);
      canopy(t, 2.4, 1.8, 2.35, c, '#fff1d0', 7);
      box(t, 2.1, 0.85, 0.7, table, 0, 0.43, 0.45, 0.08);
      for (let k = 0; k < 4; k++) { puck(t, 0.2, 0.08, '#fdf8f0', -0.72 + k * 0.48, 0.86, 0.45, 0.03); ball(t, 0.13, ['#ffb03d', '#e4483f', '#8fce5a', '#ff8a3d'][k], -0.72 + k * 0.48, 1.0, 0.45); }
    });
    for (const x of [-3.9, 3.9]) cyl(g, 0.12, 0.14, 5.2, '#8a5233', x, 2.6, -1.9);
    rod(g, [-3.9, 5.0, -1.9], [3.9, 5.0, -1.9], 0.09, '#8a5233');
    sign(g, 'FESTIVAL KULINER', 4.6, 0.8, 0, 4.7, -1.75, '#c4402f', '#ffe27a');
    for (let k = 0; k < 9; k++) ball(g, 0.14, glow(LAMPS[k % 3]), -3.4 + k * 0.85, 4.05 + Math.abs(k - 4) * 0.07, -1.7);
    cyl(g, 0.75, 0.9, 0.45, '#8d5a44', 0, 0.23, 1.5); for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; ball(g, 0.12, glow('#ff7a2a'), Math.cos(a) * 0.82, 0.35, 1.5 + Math.sin(a) * 0.82); }
    const wok = add(g, new THREE.SphereGeometry(1.35, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#3b3454', 0, 1.25, 1.5); wok.scale.y = 0.55;
    puck(g, 1.3, 0.14, '#e8a04a', 0, 1.14, 1.5, 0.05); torus(g, 1.35, 0.07, '#5a5478', 0, 1.27, 1.5).rotation.x = Math.PI / 2;
    for (let k = 0; k < 10; k++) { const a = k * 2.4, r = 0.25 + (k % 4) * 0.25; ball(g, 0.12, ['#e4483f', '#8fce5a', '#fff1d6'][k % 3], Math.cos(a) * r, 1.32, 1.5 + Math.sin(a) * r); }
    rod(g, [0.6, 1.4, 1.5], [1.7, 2.5, 1.1], 0.06, '#b9794a');
  },
};

// Pikap pengangkut, menghadap +x seperti mobil parkiran.
function truck() {
  const g = group(0, 0, 1);
  box(g, 0.95, 1.15, 1.3, '#2fa56a', 0.95, 0.95, 0, 0.2); box(g, 0.06, 0.45, 1.0, '#9fd6ef', 1.42, 1.2, 0, 0.02);
  for (const z of [-0.63, 0.63]) box(g, 0.5, 0.4, 0.05, '#9fd6ef', 0.98, 1.2, z, 0.02);
  box(g, 2.0, 0.16, 1.35, '#6a6f86', -0.5, 0.58, 0, 0.04);
  for (const z of [-0.64, 0.64]) box(g, 1.95, 0.4, 0.08, '#e8c04a', -0.5, 0.82, z, 0.03);
  box(g, 0.08, 0.4, 1.3, '#e8c04a', -1.46, 0.82, 0, 0.03);
  for (let k = 0; k < 6; k++) rod(g, [-1.75, 0.95 + Math.floor(k / 3) * 0.16, -0.36 + (k % 3) * 0.34], [0.35, 1.0 + Math.floor(k / 3) * 0.16, -0.36 + (k % 3) * 0.34], 0.08, k % 2 ? STEEL : WOOD);
  for (const x of [-0.9, 0.95]) for (const z of [-0.62, 0.62]) { torus(g, 0.23, 0.11, '#3b3454', x, 0.34, z); cyl(g, 0.14, 0.14, 0.12, '#d4d8e8', x, 0.34, z).rotation.x = Math.PI / 2; }
  for (const z of [-0.42, 0.42]) ball(g, 0.1, glow('#fff2a8'), 1.44, 0.7, z);
  return g;
}
function pile() {
  const g = group(0, 0, 1);
  planks(g, -0.2, 0.3, 7);
  box(g, 0.8, 0.7, 0.8, '#dba66e', -0.8, 0.35, -0.7, 0.05); box(g, 0.7, 0.6, 0.7, WOOD, 0.1, 0.3, -0.75, 0.05); box(g, 0.6, 0.5, 0.6, '#dba66e', -0.75, 0.95, -0.7, 0.05);
  for (let k = 0; k < 4; k++) rod(g, [1.0 + (k % 2) * 0.18, 0.1 + Math.floor(k / 2) * 0.17, -1.1], [1.0 + (k % 2) * 0.18, 0.1 + Math.floor(k / 2) * 0.17, 1.0], 0.08);
  return g;
}
function tent() {
  const g = group(0, 0, 1), f = group(0, 0, 0.82, Math.PI / 4, g);
  for (const x of [-1.05, 1.05]) for (const z of [-0.7, 0.7]) cyl(f, 0.07, 0.08, 2.0, '#fff1d0', x, 1.0, z, 12);
  canopy(f, 2.5, 1.8, 2.05, '#3d86d0', '#fff1d0', 7);
  box(f, 2.0, 0.8, 0.6, '#fff4dc', 0, 0.42, 0.45, 0.08); sign(f, 'PANITIA', 1.4, 0.36, 0, 0.45, 0.78, '#2f6fb0', '#fff8e8');
  for (const x of [-0.6, -0.25]) box(f, 0.28, 0.2, 0.2, '#ffc23d', x, 0.92, 0.45, 0.03);
  return g;
}

const facing = build => () => { const g = group(0, 0, 1); build(group(0, 0, 1.1, Math.PI / 4, g)); return g; };

export const EVENT_SETS = {
  acara: Object.entries(BIG).map(([id, build]) => ({ name: `acara_${id}`, make: facing(build), frame: LANDMARK_FRAME, shadow: [122, 34] })),
  acarakecil: [
    { name: 'acara_truk', make: truck, frame: CAR_FRAME, shadow: [46, 16] },
    { name: 'acara_bahan', make: pile, frame: INCOME_FRAME, shadow: [40, 15] },
    { name: 'acara_tenda', make: tent, frame: INCOME_FRAME, shadow: [42, 17] },
  ],
};
