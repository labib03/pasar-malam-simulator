// Paket keempat: rumah, gedung, gerbang, pagar, hiasan peta, ikon bahan, dan bangunan warisan.
import * as THREE from 'three';
import { mat, gold, glow, add, box, ball, cyl, pill, torus, puck, sign, tube } from './kit.js';
import { PPU, RIGHT, DIR, UP } from './pack2.js';

const group = parent => { const g = new THREE.Group(); parent?.add(g); return g; };
const at = (parent, x, y, z, ry = 0) => { const g = group(parent); g.position.set(x, y, z); g.rotation.y = ry; return g; };
// Kelompok menghadap kamera: koordinatnya adalah piksel layar (atas = positif) dibagi PPU.
const facing = parent => { const g = group(parent); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(RIGHT, UP, DIR)); return g; };
const px = v => v / PPU;
const cone = (g, r, h, color, x, y, z, seg = 24) => add(g, new THREE.ConeGeometry(r, h, seg), color, x, y, z);
const FACE = Math.PI / 4;

// ---------- rumah dan gedung ----------
function house(wall, roof) {
  const g = group();
  box(g, 2.3, 1.35, 1.9, wall, 0, 0.66, 0, 0.22);
  const r = cone(g, 1.85, 1.2, roof, 0, 1.92, 0, 4);
  r.rotation.y = FACE;
  r.scale.set(1.06, 1, 0.9);
  box(g, 0.5, 0.8, 0.1, '#a9714a', -0.45, 0.42, 0.96, 0.2);
  for (const [x, y, z, ry] of [[0.5, 0.8, 0.96, 0], [1.16, 0.8, -0.3, Math.PI / 2]]) {
    const w = at(g, x, y, z, ry);
    box(w, 0.62, 0.52, 0.08, '#ffffff', 0, 0, 0, 0.1);
    box(w, 0.46, 0.38, 0.1, glow('#ffd98a'), 0, 0, 0.01, 0.06);
  }
  cyl(g, 0.13, 0.13, 0.55, '#c9a0b8', -0.55, 2.05, -0.3);
  return g;
}
function tower(wall, accent, floors) {
  const g = group(), h = floors * 0.82 + 0.5;
  box(g, 2.0, h, 2.0, wall, 0, h / 2, 0, 0.26);
  box(g, 2.2, 0.24, 2.2, accent, 0, h + 0.05, 0, 0.1);
  for (let k = 0; k < floors; k++) {
    const y = 0.75 + k * 0.82;
    for (const x of [-0.45, 0.45]) {
      box(g, 0.56, 0.42, 0.08, glow(k % 3 === 1 ? '#ffd98a' : '#bfe4ff'), x, y, 1.0, 0.08);
      box(g, 0.08, 0.42, 0.56, glow(k % 2 ? '#ffd98a' : '#bfe4ff'), 1.0, y, x, 0.08);
    }
  }
  box(g, 0.8, 0.45, 0.8, accent, -0.3, h + 0.4, -0.3, 0.14);
  cyl(g, 0.04, 0.04, 0.8, '#8a8aa8', 0.45, h + 0.55, 0.2);
  ball(g, 0.11, glow('#ff6a5a'), 0.45, h + 1.0, 0.2);
  return g;
}

// ---------- hiasan peta ----------
// Gapura jalan: tiang di kedua trotoar (z = ±GATE_Z), palang tinggi supaya motor lewat di bawahnya.
const GATE_Z = 2.75; // 1,7 ubin
function gatePillar(g, z) {
  puck(g, 0.34, 0.24, '#c9a0b8', 0, 0, z);
  cyl(g, 0.17, 0.2, 5.3, '#d9a94e', 0, 2.75, z);
  for (const y of [1.0, 2.4, 3.8]) torus(g, 0.2, 0.07, '#e5584a', 0, y, z).rotation.x = Math.PI / 2;
  ball(g, 0.3, gold, 0, 5.65, z);
}
function gateFront() {
  const g = group();
  gatePillar(g, GATE_Z);
  box(g, 0.34, 0.95, GATE_Z * 2 + 0.5, '#d8403a', 0, 4.85, 0, 0.16);
  box(g, 0.46, 0.16, GATE_Z * 2 + 0.8, '#ffc93c', 0, 5.4, 0, 0.07);
  const face = at(g, 0.19, 4.85, 0, Math.PI / 2); // tulisan menghadap timur, terbaca dari kamera
  sign(face, 'PASAR MALAM', GATE_Z * 1.65, 0.66, 0, 0, 0, '#d8403a', '#ffe9a8');
  for (let k = 0; k < 9; k++) {
    const z = -GATE_Z + 0.55 + k * ((GATE_Z * 2 - 1.1) / 8);
    cyl(g, 0.012, 0.012, 0.18, '#6d4f7c', 0.05, 4.3, z);
    const lamp = ['#ffd23f', '#3fc4b0', '#ff86ad'][k % 3];
    ball(g, 0.14, new THREE.MeshStandardMaterial({ color: lamp, emissive: lamp, emissiveIntensity: 0.45 }), 0.05, 4.1 - Math.sin((k / 8) * Math.PI) * 0.12, z);
  }
  return g;
}
function gateBack() {
  const g = group();
  gatePillar(g, -GATE_Z);
  return g;
}
// Pintu blok: membentang sepanjang pagar (sumbu x), selebar 1,6 ubin.
function blockGate(label, color) {
  const g = group();
  for (const x of [-1.29, 1.29]) {
    puck(g, 0.24, 0.16, '#c9a0b8', x, 0, 0);
    cyl(g, 0.12, 0.14, 2.7, '#d9a94e', x, 1.45, 0);
    ball(g, 0.2, gold, x, 2.95, 0);
    ball(g, 0.19, new THREE.MeshStandardMaterial({ color: '#ff5f57', emissive: '#ff5f57', emissiveIntensity: 0.5 }), x, 2.3, 0.26);
  }
  box(g, 2.75, 0.5, 0.2, color, 0, 2.66, 0, 0.09);
  sign(g, label, 1.7, 0.38, 0, 2.66, 0.09, color);
  return g;
}
function post() {
  const g = group();
  puck(g, px(5), px(5), '#c9a0b8', 0, 0, 0);
  cyl(g, px(2.2), px(2.6), px(40), '#d9a94e', 0, px(21), 0);
  ball(g, px(3.4), '#e5584a', 0, px(43), 0);
  return g;
}
function lantern(color, cap) {
  const g = group(), w = facing(g);
  cyl(w, px(0.6), px(0.6), px(6), '#6d4f7c', 0, px(-3), 0);
  cyl(w, px(4.5), px(4.5), px(3), cap, 0, px(-7), 0);
  const body = ball(w, px(8.5), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.4 }), 0, px(-15), 0);
  body.scale.y = 0.93;
  cyl(w, px(4.5), px(4.5), px(3), cap, 0, px(-22.5), 0);
  return g;
}
function umbul() {
  const g = group(), w = facing(g);
  cyl(w, px(1.8), px(2.2), px(92), '#d9a94e', 0, px(46), 0);
  ball(w, px(3.4), gold, 0, px(90), 0);
  const flag = new THREE.Shape();
  flag.moveTo(px(1), px(90));
  flag.bezierCurveTo(px(26), px(80), px(20), px(52), px(21), px(34));
  flag.bezierCurveTo(px(14), px(24), px(16), px(20), px(19), px(14));
  flag.bezierCurveTo(px(8), px(26), px(3), px(40), px(1), px(48));
  add(w, new THREE.ExtrudeGeometry(flag, { depth: px(3), bevelEnabled: true, bevelSize: px(1), bevelThickness: px(1) }), '#f4606a');
  tube(w, [[px(2), px(70), px(5)], [px(12), px(62), px(5)], [px(17), px(46), px(5)]], px(2.6), '#fff4dc');
  return g;
}
function bamboo() {
  const g = group();
  [[-0.35, 3.3, 0.06], [0.05, 3.9, -0.03], [0.42, 2.9, -0.1]].forEach(([x, h, lean], n) => {
    for (let k = 0; k < 5; k++) {
      const y = (k + 0.5) * (h / 5), s = cyl(g, 0.09, 0.095, h / 5 - 0.04, n % 2 ? '#8fc24a' : '#7fb23f', x + lean * y, y, n * 0.12);
      s.rotation.z = -lean;
    }
    for (let k = 0; k < 7; k++) {
      const a = k * 2.3 + n, y = h - (k % 3) * 0.55, leaf = ball(g, 0.3, k % 2 ? '#8fd04a' : '#6fb83c', x + lean * y + Math.cos(a) * 0.3, y, n * 0.12 + Math.sin(a) * 0.3);
      leaf.scale.set(1.25, 0.2, 0.42);
      leaf.rotation.set(0, -a, -0.45, 'YZX');
    }
  });
  return g;
}
function bench() {
  const g = group();
  box(g, 1.6, 0.14, 0.55, '#c98a54', 0, 0.45, 0, 0.06);
  box(g, 1.6, 0.14, 0.14, '#c98a54', 0, 0.82, -0.26, 0.06);
  for (const x of [-0.65, 0.65]) {
    for (const z of [-0.18, 0.18]) cyl(g, 0.055, 0.055, 0.42, '#8a5a3c', x, 0.21, z);
    cyl(g, 0.045, 0.045, 0.4, '#8a5a3c', x, 0.68, -0.26);
  }
  return g;
}
const blades = (g, color) => { for (const [x, z, h, a] of [[-0.14, 0, 0.3, 0.45], [0, 0.04, 0.42, 0], [0.14, -0.02, 0.32, -0.45]]) pill(g, 0.045, h, color, x, h / 2, z).rotation.z = a; };
function tuft() { const g = group(); blades(g, '#74b83c'); return g; }
function flower() {
  const g = group();
  cyl(g, 0.025, 0.025, 0.2, '#5fa836', 0, 0.1, 0);
  for (let k = 0; k < 5; k++) ball(g, 0.09, '#ffffff', Math.cos(k * 1.257) * 0.11, 0.22, Math.sin(k * 1.257) * 0.11).scale.y = 0.55;
  ball(g, 0.065, '#ffb02e', 0, 0.26, 0);
  return g;
}
function rock() {
  const g = group();
  ball(g, 0.3, '#b9b4cc', -0.08, 0.14, 0).scale.set(1.2, 0.65, 1);
  ball(g, 0.18, '#a8a2bd', 0.25, 0.08, 0.14).scale.y = 0.65;
  return g;
}
function litter(kind) {
  const g = group();
  box(g, 0.3, 0.07, 0.22, '#ffffff', -0.14, 0.05, 0.04, 0.02).rotation.y = 0.6 + kind;
  cyl(g, 0.08, 0.06, 0.24, kind ? '#e5584a' : '#4a9be0', 0.16, 0.08, -0.04).rotation.set(0, 0.4, Math.PI / 2);
  cyl(g, 0.015, 0.015, 0.42, '#d9a94e', 0.02, 0.03, 0.2).rotation.set(Math.PI / 2, 0, 0.9 - kind);
  ball(g, 0.09, '#8fc24a', -0.02, 0.06, -0.16).scale.y = 0.55;
  return g;
}
function boat() {
  const g = group(), w = facing(g), hull = new THREE.Shape();
  hull.moveTo(px(-46), px(14));
  hull.bezierCurveTo(px(-34), px(-10), px(34), px(-10), px(46), px(16));
  hull.bezierCurveTo(px(16), px(6), px(-16), px(6), px(-46), px(14));
  add(w, new THREE.ExtrudeGeometry(hull, { depth: px(14), bevelEnabled: true, bevelSize: px(3), bevelThickness: px(4), bevelSegments: 4 }), '#c4804f', 0, 0, px(-7));
  tube(w, [[px(-34), px(5), px(12)], [0, px(0), px(12)], [px(34), px(6), px(12)]], px(2.4), '#f4606a');
  cyl(w, px(1.8), px(1.8), px(44), '#8a5a3c', 0, px(30), 0);
  const sail = (sx, color) => { const s = new THREE.Shape(); s.moveTo(px(sx * 3), px(50)); s.quadraticCurveTo(px(sx * 34), px(32), px(sx * 3), px(18)); add(w, new THREE.ExtrudeGeometry(s, { depth: px(3), bevelEnabled: true, bevelSize: px(1), bevelThickness: px(1) }), color); };
  sail(1, '#fff4dc');
  sail(-1, '#ffd23f');
  return g;
}
function material() {
  const g = group();
  for (let row = 0; row < 3; row++) for (let k = 0; k < 3 - row; k++) box(g, 0.42, 0.22, 0.34, '#e0785a', -0.55 + k * 0.46 + row * 0.23, 0.12 + row * 0.23, 0.15, 0.05);
  for (let k = 0; k < 4; k++) box(g, 1.5, 0.08, 0.14, '#d9a566', 0.3, 0.06 + (k % 2) * 0.09, -0.3 - Math.floor(k / 2) * 0.17, 0.03).rotation.y = 0.12;
  return g;
}
function fire() {
  const g = group(), w = facing(g);
  const flame = (x, y, r, color) => {
    ball(w, px(r), glow(color), px(x), px(y), 0);
    cone(w, px(r * 0.92), px(r * 2), glow(color), px(x), px(y + r * 1.25), 0);
  };
  flame(-7, 12, 9, '#ff6a2a');
  flame(8, 11, 8, '#ff6a2a');
  flame(0, 17, 12, '#ff8a2a');
  flame(1, 12, 7, '#ffd23f');
  return g;
}

// ---------- ikon bahan (kanvas 44 px; isi dipusatkan di jangkar) ----------
const icon = build => () => { const g = group(), inner = group(g); build(inner); inner.position.y = -0.55; return g; };
const cup = (g, x, z, liquid) => {
  cyl(g, 0.27, 0.21, 0.74, liquid, x, 0.42, z);
  cyl(g, 0.3, 0.3, 0.09, '#ffffff', x, 0.84, z);
  cyl(g, 0.045, 0.045, 0.55, '#ff5c66', x + 0.1, 1.08, z).rotation.z = -0.3;
};
const stick = (g, x, color, n = 3) => { cyl(g, 0.035, 0.035, 1.25, '#c98a54', x, 0.62, 0); for (let k = 0; k < n; k++) ball(g, 0.2, color, x, 0.55 + k * 0.33, 0); };
const sackIcon = (g, grain) => {
  ball(g, 0.5, '#d9b36c', 0, 0.45, 0).scale.set(1, 1.05, 0.9);
  torus(g, 0.3, 0.1, '#c99a58', 0, 0.92, 0).rotation.x = Math.PI / 2;
  for (let k = 0; k < 11; k++) ball(g, 0.12, grain, Math.cos(k * 2.4) * 0.06 * (k % 4), 0.95 + (k % 2) * 0.05, Math.sin(k * 2.4) * 0.06 * (k % 4));
};
export const ICONS = {
  icon_teh: icon(g => { cup(g, -0.1, 0, '#e8943a'); ball(g, 0.27, '#ffd83b', 0.42, 0.28, 0.25); }),
  icon_gula: icon(g => { cyl(g, 0.045, 0.045, 0.7, '#e8c48c', 0, 0.35, 0); for (const [x, y, z, r] of [[0, 1.0, 0, 0.42], [0.3, 0.9, 0.05, 0.3], [-0.3, 0.92, 0, 0.3], [0, 1.3, 0, 0.3]]) ball(g, r, '#ff9ac4', x, y, z); }),
  icon_cilok: icon(g => { stick(g, -0.25, '#f0d3a0'); stick(g, 0.3, '#f0d3a0'); }),
  icon_beras: icon(g => { sackIcon(g, '#ffffff'); ball(g, 0.2, '#f7e3c4', 0.48, 0.24, 0.35).scale.y = 1.3; }),
  icon_boneka: icon(g => {
    ball(g, 0.4, '#c98a54', 0, 0.4, 0);
    ball(g, 0.36, '#c98a54', 0, 0.98, 0);
    const f = at(g, 0, 0.98, 0, FACE);
    for (const s of [-1, 1]) { ball(f, 0.14, '#c98a54', s * 0.27, 0.3, 0); ball(f, 0.055, '#2b1b2e', s * 0.13, 0.05, 0.33); }
    ball(f, 0.15, '#f7e3c4', 0, -0.1, 0.3);
    ball(f, 0.055, '#2b1b2e', 0, -0.06, 0.45);
  }),
  icon_hadiah: icon(g => {
    box(g, 0.9, 0.72, 0.9, '#f4606a', 0, 0.38, 0, 0.1);
    box(g, 1.0, 0.22, 1.0, '#ff7a80', 0, 0.82, 0, 0.07);
    box(g, 0.2, 0.98, 1.03, '#ffd23f', 0, 0.45, 0, 0.04);
    box(g, 1.03, 0.98, 0.2, '#ffd23f', 0, 0.45, 0, 0.04);
    for (const s of [-1, 1]) torus(g, 0.18, 0.07, '#ffd23f', s * 0.18, 1.05, 0).rotation.set(0, FACE, s * 0.5);
  }),
  icon_solar: icon(g => { const c = at(g, 0, 0, 0, FACE * 0.6); box(c, 0.82, 1.0, 0.5, '#ffc93c', 0, 0.52, 0, 0.14); cyl(c, 0.11, 0.11, 0.22, '#4a4458', 0.24, 1.12, 0); torus(c, 0.17, 0.06, '#ffc93c', -0.14, 1.06, 0); ball(c, 0.17, '#e5584a', 0, 0.45, 0.24).scale.z = 0.3; }),
  icon_jagung: icon(g => { pill(g, 0.3, 0.6, '#ffd23f', 0, 0.72, 0); for (const s of [-1, 1]) { const l = ball(g, 0.3, '#7fc24a', s * 0.24, 0.42, 0.08); l.scale.set(0.55, 1.55, 0.45); l.rotation.z = -s * 0.3; } }),
  icon_daging: icon(g => { for (const [x, y] of [[-0.28, 0.36], [0.3, 0.36], [0, 0.85]]) ball(g, 0.36, '#c98f74', x, y, 0); }),
  icon_ayam: icon(g => { stick(g, -0.25, '#b0562a'); stick(g, 0.3, '#b0562a'); }),
  icon_terigu: icon(g => { for (const y of [0.3, 0.72]) { puck(g, 0.62, 0.3, '#e8a53f', 0, y - 0.15, 0, 0.12); puck(g, 0.46, 0.06, '#ffd98a', 0, y + 0.13, 0, 0.02); } box(g, 0.26, 0.14, 0.26, '#fff1a8', 0, 1.1, 0, 0.05); }),
};

// ---------- warisan ----------
function legacyBase(color) { const g = group(); box(g, 2.7, 0.22, 2.7, color, 0, 0.11, 0, 0.1); return g; }
function yayasan() {
  const g = legacyBase('#f2d9b6');
  box(g, 2.3, 1.9, 2.0, '#fff0d4', 0, 1.15, -0.1, 0.22);
  const roof = cone(g, 2.0, 1.25, '#d8503f', 0, 2.72, -0.1, 4);
  roof.rotation.y = FACE;
  ball(g, 0.19, gold, 0, 3.48, -0.1);
  box(g, 0.7, 1.05, 0.12, '#a9714a', 0, 0.75, 0.93, 0.3);
  for (const x of [-0.75, 0.75]) box(g, 0.45, 0.55, 0.1, glow('#ffd98a'), x, 1.25, 0.93, 0.12);
  box(g, 0.1, 0.55, 0.5, glow('#ffd98a'), 1.17, 1.25, -0.2, 0.12);
  sign(g, 'YAYASAN', 1.7, 0.42, 0, 1.86, 0.98, '#8a5a1a');
  return g;
}
function museum() {
  const g = legacyBase('#e4dcef');
  box(g, 2.4, 0.2, 2.4, '#ffffff', 0, 0.32, 0, 0.08);
  box(g, 1.7, 1.6, 1.5, '#f4f0e0', 0, 1.2, -0.3, 0.14);
  for (const x of [-0.9, -0.3, 0.3, 0.9]) { cyl(g, 0.12, 0.14, 1.55, '#ffffff', x, 1.18, 0.75); puck(g, 0.19, 0.13, '#e8e2d0', x, 1.93, 0.75); }
  box(g, 2.35, 0.28, 2.3, '#8a63d2', 0, 2.2, 0, 0.1);
  const roof = cone(g, 1.68, 0.95, '#9a76e0', 0, 2.82, 0, 4);
  roof.rotation.y = FACE;
  const lamp = ball(g, 0.3, glow('#ff6a4a'), 0, 3.55, 0);
  lamp.scale.y = 0.9;
  cyl(g, 0.16, 0.16, 0.1, gold, 0, 3.85, 0);
  sign(g, 'MUSEUM', 1.7, 0.4, 0, 0.5, 1.3, '#5b449e');
  return g;
}
function menara() {
  const g = legacyBase('#d9a566');
  box(g, 2.0, 0.55, 2.0, '#8a4a5f', 0, 0.45, 0, 0.16);
  for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) tube(g, [[x, 0.6, z], [x * 0.45, 3.4, z * 0.45], [x * 0.3, 5.6, z * 0.3]], 0.11, '#a9714a');
  for (const [y, s] of [[2.0, 1.35], [3.5, 0.95], [5.0, 0.72]]) box(g, s, 0.16, s, gold, 0, y, 0, 0.06);
  const body = ball(g, 1.1, new THREE.MeshStandardMaterial({ color: '#ff5a4a', emissive: '#ff4a2a', emissiveIntensity: 0.75, roughness: 0.4 }), 0, 6.75, 0);
  body.scale.y = 1.1;
  for (let k = 0; k < 8; k++) torus(g, 1.11, 0.035, gold, 0, 6.75, 0).rotation.y = (k / 8) * Math.PI;
  for (const y of [5.6, 7.9]) puck(g, 0.55, 0.22, gold, 0, y - 0.11, 0, 0.07);
  ball(g, 0.18, gold, 0, 8.2, 0);
  tube(g, [[0, 5.5, 0], [0, 4.7, 0]], 0.05, '#e5584a');
  ball(g, 0.16, '#e5584a', 0, 4.6, 0).scale.y = 1.8;
  sign(g, 'LENTERA', 1.5, 0.38, 0, 0.45, 1.08, '#a92f27');
  return g;
}

// nama -> [pembuat, bayangan, skala]
// Ikon bahan hasil laut (berkas sendiri di src/assets/tier/; lihat set 'bahan').
export const BAHAN = {
  icon_kelapa: icon(g => { ball(g, 0.55, '#7fb24a', 0, 0.55, 0); cyl(g, 0.22, 0.25, 0.1, '#fff6e6', 0, 1.08, 0); cyl(g, 0.045, 0.045, 0.6, '#ff5c66', 0.18, 1.35, 0).rotation.z = -0.3; }),
  icon_otak: icon(g => { for (const [x, c] of [[-0.3, '#7fc24a'], [0.05, '#5fa83d'], [0.4, '#7fc24a']]) box(g, 0.28, 1.2, 0.2, c, x, 0.65, 0, 0.1); }),
  icon_kerupuk: icon(g => { for (const [x, y] of [[-0.25, 0.4], [0.3, 0.5], [0, 0.95]]) ball(g, 0.42, '#ffe2b4', x, y, 0).scale.set(1, 0.85, 0.35); }),
  icon_ikan: icon(g => { ball(g, 0.5, '#6fb3d9', -0.15, 0.65, 0).scale.set(1.3, 0.7, 0.6); const tail = cyl(g, 0.02, 0.42, 0.5, '#4f93b9', 0.68, 0.65, 0, 4); tail.rotation.z = Math.PI / 2; tail.scale.z = 0.35; ball(g, 0.08, '#2b1b2e', -0.55, 0.75, 0.26); }),
};

// Ikon bahan jualan khas lain, bentuknya mengikuti slot.
export const bahanIcons = items => Object.fromEntries(Object.entries(items).map(([item, [slot, food, alt]]) => [`icon_${item}`, icon(g => {
  if (slot === 0) cup(g, 0, 0, food);
  else if (slot === 1) for (const x of [-0.28, 0.28]) stick(g, x, food);
  else if (slot === 2) for (const [x, y] of [[-0.3, 0.4], [0.3, 0.4], [0, 0.85]]) ball(g, 0.34, food, x, y, 0).scale.y = 0.8;
  else { cyl(g, 0.55, 0.32, 0.45, '#fdf8f0', 0, 0.4, 0); for (const [x, c] of [[-0.22, food], [0.2, alt], [0, food]]) ball(g, 0.22, c, x, 0.7, 0); }
})]));

export const DECOR = {
  house0: [() => house('#fff0d4', '#e8694a'), [36, 13], 0.82],
  house1: [() => house('#eef4ff', '#4f8fd8'), [36, 13], 0.82],
  house2: [() => house('#f2f8e4', '#57a85e'), [36, 13], 0.82],
  tower0: [() => tower('#dfe4fb', '#8a9ce0', 7), [34, 13], 0.92],
  tower1: [() => tower('#fbe0d8', '#e89a8a', 6), [34, 13], 0.92],
  gate: [gateFront, null, 1],
  gate_back: [gateBack, null, 1],
  pintu_masuk: [() => blockGate('MASUK', '#2f8a52'), null, 1],
  pintu_keluar: [() => blockGate('KELUAR', '#c4403a'), null, 1],
  post: [post, [6, 3], 1],
  lantern0: [() => lantern('#ff5f57', gold), null, 1],
  lantern1: [() => lantern('#ffb02e', '#3fc4b0'), null, 1],
  umbul: [umbul, [7, 3], 1],
  bambu: [bamboo, [20, 7], 0.92],
  bangku: [bench, [19, 6], 0.72],
  tuft: [tuft, null, 0.9],
  flower: [flower, null, 0.95],
  rock: [rock, [9, 3], 0.72],
  litter0: [() => litter(0), null, 1],
  litter1: [() => litter(1), null, 1],
  boat: [boat, null, 1],
  material: [material, [28, 9], 0.9],
  api: [fire, null, 1],
  yayasan: [yayasan, [46, 15], 0.95],
  museum: [museum, [50, 16], 1],
  menara: [menara, [44, 14], 0.92],
  ...Object.fromEntries(Object.entries(ICONS).map(([name, make]) => [name, [make, null, 0.8]])),
};
