// Paket kedua: lapak lain dan wahana. Ukuran mengikuti posisi di src/game/stall-views.js.
import * as THREE from 'three';
import { mat, gold, glow, add, box, ball, cyl, pill, torus, puck, sign, tube } from './kit.js';

export const PPU = 28; // piksel game per satuan model
const V = Math.cos(Math.PI / 6) * PPU; // piksel layar per satuan tinggi
export const RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);
export const DIR = new THREE.Vector3(Math.cos(Math.PI / 6) * Math.SQRT1_2, 0.5, Math.cos(Math.PI / 6) * Math.SQRT1_2);
export const UP = new THREE.Vector3().crossVectors(DIR, RIGHT).normalize();
// Titik pada bidang layar, dalam piksel game dari jangkar (atas = positif).
const scr = (x, y, depth = 0) => RIGHT.clone().multiplyScalar(x / PPU).addScaledVector(UP, y / PPU).addScaledVector(DIR, depth);
// Batang antara dua titik.
function rod(g, a, b, r, color) {
  const m = add(g, new THREE.CylinderGeometry(r, r, a.distanceTo(b), 16), color);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}
const put = (mesh, p) => { mesh.position.copy(p); return mesh; };
// Kelompok yang sumbu z-nya menghadap kamera.
function facing(parent, p) {
  const g = new THREE.Group();
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(RIGHT, UP, DIR));
  if (p) g.position.copy(p);
  parent.add(g);
  return g;
}
const bowl = (g, x, y, z, soup, r = 0.24) => {
  cyl(g, r, r * 0.62, r * 0.8, mat('#fdf8f0', 0.25), x, y, z);
  cyl(g, r * 0.9, r * 0.9, 0.05, mat(soup, 0.2), x, y + r * 0.42, z);
};

// ---------- gerobak ----------
function cart({ body, trim, roof, stripe = '#fff4dc', w = 2.5, roofY = 3.28 }) {
  const g = new THREE.Group();
  box(g, w, 0.9, 1.35, body, 0, 0.72, 0, 0.22);
  box(g, w + 0.22, 0.17, 1.56, trim, 0, 1.24, 0, 0.08);
  for (const dx of [-w / 2 + 0.25, w / 2 - 0.25]) {
    torus(g, 0.28, 0.085, '#6d4f7c', dx, 0.36, 0.74);
    for (let k = 0; k < 6; k++) box(g, 0.48, 0.05, 0.05, '#f0c98a', dx, 0.36, 0.74, 0.015).rotation.z = (k / 6) * Math.PI;
    ball(g, 0.1, gold, dx, 0.36, 0.78);
  }
  for (const dx of [-w / 2 + 0.05, w / 2 - 0.05]) for (const dz of [-0.6, 0.6]) cyl(g, 0.055, 0.055, roofY - 1.3, '#f2d29a', dx, (roofY + 1.3) / 2, dz);
  if (roof) roof(g, w, roofY);
  return g;
}
// Atap datar berumbai.
const flatRoof = (color, stripe = '#fff4dc') => (g, w, y) => {
  box(g, w + 0.36, 0.22, 1.85, color, 0, y + 0.07, 0, 0.1);
  const n = Math.round((w + 0.3) / 0.38);
  for (let k = 0; k < n; k++) {
    const x = -((n - 1) * 0.38) / 2 + k * 0.38;
    add(g, new THREE.CylinderGeometry(0.19, 0.19, 0.09, 28, 1, false, Math.PI * 1.5, Math.PI), k % 2 ? stripe : color, x, y - 0.02, 0.9).rotation.x = Math.PI / 2;
  }
};
// Atap pelana dua sisi bergaris.
const gable = (a, b) => (g, w, y) => {
  const n = 8, sw = (w + 0.4) / n;
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
    const slab = box(g, sw - 0.01, 0.13, 1.12, k % 2 ? b : a, -(w + 0.4) / 2 + sw * (k + 0.5), y + 0.24, s * 0.47, 0.05);
    slab.rotation.x = s * 0.5;
  }
  cyl(g, 0.09, 0.09, w + 0.5, gold, 0, y + 0.52, 0).rotation.z = Math.PI / 2;
};
// Kubah (payung besar).
const dome = (a, b) => (g, w, y) => {
  const n = 14, r = w / 2 + 0.42;
  for (let k = 0; k < n; k++) {
    const m = add(g, new THREE.SphereGeometry(r, 8, 16, (k / n) * Math.PI * 2, (Math.PI * 2) / n, 0, Math.PI / 2), mat(k % 2 ? b : a), 0, y - 0.05, 0);
    m.scale.set(1, 0.48, 0.66);
    const t = ((k + 0.5) / n) * Math.PI * 2;
    ball(g, 0.14, k % 2 ? b : a, -Math.cos(t) * r * 0.97, y - 0.05, Math.sin(t) * r * 0.64);
  }
  ball(g, 0.13, gold, 0, y + r * 0.48, 0);
};
const frontSign = (text, color, width = 1.7) => {
  const front = new THREE.Group();
  sign(front, text, width, 0.46, 0, 0.78, 0.72, color);
  return front;
};

// Jualan khas kota lain: susunannya menurut slot (minuman, jajanan panggang, jajanan etalase, makanan berat).
export function khasStall(slot, { body, roof, top, sign: text, board, food, alt, width }) {
  const roofs = { flat: flatRoof, gable, dome };
  const big = slot === 3;
  const base = cart({ body, trim: '#fff1d6', roof: roofs[top](roof[0], roof[1]), w: big ? 3.1 : 2.3, roofY: big ? 3.3 : 3.2 });
  const front = frontSign(text, board, width);
  if (slot === 0) {
    cyl(base, 0.34, 0.34, 0.1, '#8a5a3c', -0.6, 1.38, -0.1);
    cyl(base, 0.3, 0.3, 0.55, food, -0.6, 1.72, -0.1);
    cyl(base, 0.36, 0.36, 0.12, alt, -0.6, 2.08, -0.1);
    for (const x of [0.35, 0.72, 1.05]) { cyl(front, 0.14, 0.11, 0.34, food, x, 1.52, 0.45); cyl(front, 0.15, 0.15, 0.05, '#fff6e6', x, 1.72, 0.45); cyl(front, 0.02, 0.02, 0.34, alt, x + 0.05, 1.9, 0.45).rotation.z = -0.3; }
  } else if (slot === 1) {
    box(base, 1.15, 0.22, 0.75, '#5a5470', -0.45, 1.44, 0.02, 0.08);
    for (let n = 0; n < 4; n++) { ball(base, 0.08, glow('#ff8a3a'), -0.85 + n * 0.27, 1.56, 0.25); ball(base, 0.2, food, -0.82 + n * 0.26, 1.64, -0.08).scale.y = 0.45; }
    for (const [x, z] of [[0.35, 0.52], [0.68, 0.36], [0.98, 0.55]]) { ball(front, 0.22, food, x, 1.45, z).scale.y = 0.45; ball(front, 0.08, alt, x, 1.55, z); }
  } else if (slot === 2) {
    box(base, 1.0, 0.75, 0.62, '#cfe8f2', -0.5, 1.72, -0.15, 0.1);
    for (let n = 0; n < 9; n++) ball(base, 0.15, n % 2 ? food : alt, -0.8 + (n % 3) * 0.29, 1.52 + Math.floor(n / 3) * 0.23, 0.18).scale.set(1, 0.75, 0.5);
    for (const [x, y] of [[0.4, 1.47], [0.8, 1.47], [0.6, 1.7]]) { ball(front, 0.22, food, x, y, 0.48).scale.y = 0.75; ball(front, 0.06, alt, x, y + 0.18, 0.48); }
  } else {
    cyl(base, 0.55, 0.42, 0.45, '#5a5470', -0.7, 1.55, -0.05);
    cyl(base, 0.5, 0.5, 0.06, food, -0.7, 1.8, -0.05);
    for (let n = 0; n < 3; n++) ball(base, 0.12 + n * 0.05, '#ffffff', -0.7 + n * 0.12, 2.15 + n * 0.3, -0.05);
    for (const x of [0.45, 1.1]) { cyl(front, 0.3, 0.2, 0.17, '#fdf8f0', x, 1.41, 0.5); for (const [dx, dz, c] of [[-0.1, 0, food], [0.1, 0.05, alt], [0, -0.1, food]]) ball(front, 0.11, c, x + dx, 1.53, 0.5 + dz); }
  }
  return { base, front };
}

export const STALLS = {
  // ---------- khas Teluk Biru ----------
  eskelapa() {
    const base = cart({ body: '#2f9fd0', trim: '#f4f1e6', roof: flatRoof('#c9a35a', '#e0c07a'), w: 2.3 });
    for (const [x, y] of [[-0.75, 1.62], [-0.35, 1.62], [-0.55, 1.98]]) ball(base, 0.25, '#7fb24a', x, y, -0.1);
    const front = frontSign('ES KELAPA', '#1f7a9c', 1.9);
    for (const x of [0.35, 0.85]) { ball(front, 0.24, '#8fbf52', x, 1.56, 0.45); cyl(front, 0.11, 0.12, 0.06, '#fff6e6', x, 1.79, 0.45); cyl(front, 0.02, 0.02, 0.38, '#ff5c66', x + 0.07, 1.98, 0.45).rotation.z = -0.3; }
    return { base, front };
  },
  otak() {
    const base = cart({ body: '#3f8fae', trim: '#f4f1e6', roof: gable('#c9a35a', '#e0c07a'), w: 2.3, roofY: 3.2 });
    box(base, 1.15, 0.24, 0.7, '#5a5470', -0.45, 1.45, 0.05, 0.08);
    for (let k = 0; k < 4; k++) { ball(base, 0.08, glow('#ff8a3a'), -0.85 + k * 0.27, 1.57, 0.2); box(base, 0.16, 0.09, 0.62, '#7fc24a', -0.85 + k * 0.27, 1.66, 0.02, 0.04); }
    const front = frontSign('OTAK-OTAK', '#1f7a9c', 1.9);
    for (let k = 0; k < 4; k++) box(front, 0.17, 0.12, 0.62, k % 2 ? '#5fa83d' : '#7fc24a', 0.35 + k * 0.22, 1.44, 0.45, 0.05);
    return { base, front };
  },
  kerupuk() {
    const base = cart({ body: '#e9b44c', trim: '#f4f1e6', roof: flatRoof('#2b7fb8', '#f4f1e6'), w: 2.3 });
    box(base, 0.9, 0.8, 0.6, '#cfe8f2', -0.55, 1.75, -0.15, 0.1);
    for (let k = 0; k < 9; k++) ball(base, 0.16, '#ffdca8', -0.82 + (k % 3) * 0.26, 1.55 + Math.floor(k / 3) * 0.24, 0.16).scale.set(1, 0.7, 0.4);
    const front = frontSign('KERUPUK IKAN', '#c4662f', 2.0);
    for (const [x, y] of [[0.35, 1.45], [0.75, 1.45], [0.55, 1.62], [0.95, 1.6]]) ball(front, 0.2, '#ffe2b4', x, y, 0.48).scale.set(1, 0.45, 0.85);
    return { base, front };
  },
  ikanbakar() {
    const base = cart({ body: '#2b6f9c', trim: '#f4f1e6', roof: gable('#c9a35a', '#e0c07a'), w: 3.1, roofY: 3.3 });
    box(base, 1.6, 0.26, 0.8, '#5a5470', -0.6, 1.46, 0, 0.08);
    const fish = (g, x, y, z, color) => {
      const body = ball(g, 0.2, color, x, y, z); body.scale.set(1.5, 0.5, 0.8);
      const tail = cyl(g, 0.02, 0.17, 0.24, color, x + 0.38, y, z, 4); tail.rotation.z = Math.PI / 2; tail.scale.z = 0.4;
      ball(g, 0.035, '#2b1b2e', x - 0.19, y + 0.07, z + 0.07);
    };
    for (let k = 0; k < 3; k++) { ball(base, 0.09, glow('#ff8a2a'), -1.1 + k * 0.5, 1.6, 0.3); fish(base, -0.65, 1.68, -0.25 + k * 0.25, '#c9713d'); }
    const front = frontSign('IKAN BAKAR', '#1f7a9c', 2.3);
    for (const x of [0.45, 1.05]) { cyl(front, 0.33, 0.28, 0.07, '#fff4da', x, 1.38, 0.5); fish(front, x - 0.05, 1.5, 0.5, '#d9893a'); }
    return { base, front };
  },
  cilok() {
    const base = cart({ body: '#e8604a', trim: '#ffd9a0', roof: flatRoof('#c4462f'), w: 2.3 });
    cyl(base, 0.5, 0.44, 0.62, '#c9c3d6', -0.55, 1.64, -0.15);
    puck(base, 0.54, 0.16, '#e8e4f2', -0.55, 1.93, -0.15);
    ball(base, 0.1, '#6d4f7c', -0.55, 2.13, -0.15);
    for (const [x, y, r] of [[-0.55, 2.4, 0.14], [-0.4, 2.68, 0.18]]) ball(base, r, '#ffffff', x, y, -0.15);
    const front = frontSign('CILOK', '#8a5fc4', 1.5);
    for (const [x, z] of [[0.35, 0.5], [0.66, 0.36], [0.95, 0.55]]) {
      cyl(front, 0.022, 0.022, 0.75, '#c98a54', x, 1.68, z);
      for (let k = 0; k < 3; k++) ball(front, 0.13, '#f0d3a0', x, 1.6 + k * 0.23, z);
    }
    cyl(front, 0.12, 0.13, 0.38, '#c4302b', -0.2, 1.52, 0.55);
    ball(front, 0.07, gold, -0.2, 1.75, 0.55);
    return { base, front };
  },
  jagung() {
    const base = cart({ body: '#e8a12f', trim: '#ffe7b8', roof: gable('#6fbe4a', '#ffd23f'), w: 2.3, roofY: 3.2 });
    box(base, 1.1, 0.24, 0.7, '#5a5470', -0.45, 1.45, 0.05, 0.08);
    for (let k = 0; k < 4; k++) ball(base, 0.09, glow('#ff8a3a'), -0.82 + k * 0.25, 1.58, 0.15);
    const cob = (g, x, y, z, tilt) => { const c = pill(g, 0.13, 0.34, '#ffd23f', x, y, z); c.rotation.z = tilt; const l = ball(g, 0.14, '#7fc24a', x - Math.sin(-tilt) * 0.22, y - Math.cos(tilt) * 0.22, z); l.scale.set(0.8, 1.3, 0.8); };
    for (let k = 0; k < 3; k++) cob(base, -0.75 + k * 0.3, 1.72, 0.0, 1.45);
    const front = frontSign('JAGUNG', '#3f9e58');
    for (const [x, z, t] of [[0.45, 0.5, -0.35], [0.75, 0.42, 0], [1.02, 0.52, 0.35]]) cob(front, x, 1.68, z, t);
    return { base, front };
  },
  gelang() {
    const base = cart({ body: '#c9569a', trim: '#ffe0ef', roof: flatRoof('#c9569a', '#fff1d6'), w: 2.3 });
    const front = frontSign('GELANG', '#7a56c9', 1.6);
    const bottle = (x, z, c) => { cyl(front, 0.11, 0.13, 0.4, c, x, 1.53, z); cyl(front, 0.05, 0.07, 0.16, c, x, 1.8, z); ball(front, 0.065, gold, x, 1.92, z); };
    [[-0.9, 0.45, '#3fc4b0'], [-0.55, 0.55, '#6fb3ff'], [0.55, 0.55, '#ff6b81'], [0.9, 0.4, '#ffd23f']].forEach(b => bottle(...b));
    for (const [x, y, z] of [[-0.55, 1.75, 0.55], [0.9, 1.6, 0.4]]) torus(front, 0.19, 0.035, '#ff9f43', x, y, z).rotation.x = 1.35;
    return { base, front };
  },
  nasgor() {
    const base = cart({ body: '#3d86d0', trim: '#ffe7b8', roof: gable('#ffb02e', '#fff4dc'), w: 3.1, roofY: 3.3 });
    cyl(base, 0.3, 0.3, 0.3, '#5a5470', -0.75, 1.47, 0);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; ball(base, 0.09, glow(k % 2 ? '#ff8a2a' : '#ffd23f'), -0.75 + Math.cos(a) * 0.33, 1.5, Math.sin(a) * 0.33); }
    add(base, new THREE.SphereGeometry(0.62, 40, 20, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), mat('#4a4458', 0.3), -0.75, 2.22, 0);
    for (let k = 0; k < 40; k++) { const a = k * 2.4, r = Math.sqrt(k / 40) * 0.42; ball(base, 0.075, k % 7 ? '#eaa53f' : '#6fbe3c', -0.75 + Math.cos(a) * r, 1.76 + (1 - k / 40) * 0.08, Math.sin(a) * r); }
    rod(base, new THREE.Vector3(-0.35, 1.9, 0), new THREE.Vector3(0.25, 2.25, -0.1), 0.05, '#b47c5a');
    const front = frontSign('NASI GORENG', '#c4462f', 2.3);
    for (const x of [0.45, 1.1]) {
      puck(front, 0.3, 0.07, mat('#fdf8f0', 0.25), x, 1.33, 0.45);
      ball(front, 0.18, '#eaa53f', x, 1.42, 0.45).scale.y = 0.65;
      ball(front, 0.1, '#ffffff', x + 0.05, 1.54, 0.47).scale.y = 0.4;
      ball(front, 0.045, '#ffb02e', x + 0.05, 1.58, 0.47);
    }
    return { base, front };
  },
  sate() {
    const base = cart({ body: '#2f8f58', trim: '#ffd9a0', roof: gable('#a8643f', '#c98a54'), w: 3.1, roofY: 3.3 });
    box(base, 1.4, 0.26, 0.66, '#5a5470', -0.7, 1.46, 0.05, 0.08);
    for (let k = 0; k < 6; k++) ball(base, 0.09, glow('#ff7a2a'), -1.22 + k * 0.21, 1.6, 0.12);
    const stick = (g, x, y, z) => { cyl(g, 0.02, 0.02, 1.0, '#e8c48c', x, y, z).rotation.x = Math.PI / 2; for (let k = 0; k < 3; k++) ball(g, 0.1, '#a8542f', x, y, z - 0.18 + k * 0.19); };
    for (let k = 0; k < 4; k++) stick(base, -1.15 + k * 0.3, 1.74, 0.02);
    for (const [x, y, r] of [[-0.9, 2.15, 0.14], [-0.65, 2.45, 0.19], [-0.85, 2.8, 0.13]]) ball(base, r, '#f0eef6', x, y, 0);
    const front = frontSign('SATE AYAM', '#c4462f', 2.1);
    puck(front, 0.55, 0.07, mat('#fdf8f0', 0.25), 0.75, 1.33, 0.4);
    for (let k = 0; k < 4; k++) stick(front, 0.45 + k * 0.18, 1.47, 0.4);
    bowl(front, 1.4, 1.43, 0.5, '#8a4a2a', 0.2);
    return { base, front };
  },
  martabak() {
    const base = cart({ body: '#4064b8', trim: '#ffe7b8', roof: dome('#4f7fd8', '#ffd23f'), w: 3.0, roofY: 3.25 });
    puck(base, 0.62, 0.14, '#4a4458', -0.75, 1.33, 0);
    puck(base, 0.52, 0.2, '#e8a53f', -0.75, 1.47, 0, 0.08);
    torus(base, 0.5, 0.06, '#c9822a', -0.75, 1.66, 0).rotation.x = Math.PI / 2;
    const front = frontSign('MARTABAK', '#c4462f', 2.1);
    for (const [x, y] of [[0.55, 1.38], [1.05, 1.38], [0.8, 1.6]]) {
      puck(front, 0.27, 0.2, '#e8a53f', x, y - 0.05, 0.42, 0.08);
      for (let k = 0; k < 7; k++) ball(front, 0.04, k % 2 ? '#7a4a2a' : '#ffe37a', x + Math.cos(k) * 0.15, y + 0.17, 0.42 + Math.sin(k) * 0.15);
    }
    cyl(front, 0.11, 0.11, 0.4, '#ffd23f', 0.05, 1.53, 0.55);
    cyl(front, 0.05, 0.08, 0.14, '#e5584a', 0.05, 1.8, 0.55);
    return { base, front };
  },
  mainan() {
    const base = cart({ body: '#8a63d2', trim: '#ffe7b8', roof: flatRoof('#8a63d2', '#ffd23f'), w: 3.1, roofY: 3.35 });
    box(base, 2.9, 0.1, 0.34, '#f2d29a', 0, 2.55, -0.62, 0.03);
    [['#ff6b81', -1.1], ['#3fc4b0', -0.4], ['#ffd23f', 0.35], ['#6fb3ff', 1.1]].forEach(([c, x], k) => (k % 2 ? ball(base, 0.2, c, x, 2.8, -0.62) : box(base, 0.34, 0.34, 0.34, c, x, 2.77, -0.62, 0.08)));
    const front = frontSign('MAINAN', '#c4569a', 1.7);
    const bear = (x, z, c) => {
      ball(front, 0.2, c, x, 1.52, z); ball(front, 0.17, c, x, 1.83, z);
      for (const s of [-1, 1]) { ball(front, 0.07, c, x + s * 0.13, 1.98, z); ball(front, 0.028, '#2b1b2e', x + s * 0.065, 1.86, z + 0.15); ball(front, 0.085, c, x + s * 0.2, 1.55, z + 0.07); }
      ball(front, 0.07, '#f7e3c4', x, 1.79, z + 0.14);
    };
    bear(-0.95, 0.42, '#c98a54');
    bear(0.85, 0.45, '#ff9ac4');
    ball(front, 0.19, '#e5584a', 0.3, 1.5, 0.55);
    torus(front, 0.19, 0.03, '#fff4dc', 0.3, 1.5, 0.55).rotation.x = 1.3;
    box(front, 0.3, 0.3, 0.3, '#ffd23f', -0.35, 1.47, 0.55, 0.06);
    return { base, front };
  },
  pancing() {
    const base = new THREE.Group();
    puck(base, 1.55, 0.85, '#3d86d0', 0, 0, 0, 0.14);
    torus(base, 1.6, 0.17, '#6fb3ff', 0, 0.98, 0).rotation.x = Math.PI / 2;
    puck(base, 1.5, 0.12, mat('#8fe0f5', 0.12), 0, 0.86, 0, 0.05);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; ball(base, 0.09, '#fff4dc', Math.cos(a) * 1.55, 0.42, Math.sin(a) * 1.55); }
    cyl(base, 0.06, 0.06, 2.6, '#f2d29a', 1.2, 2.1, -0.9);
    for (let k = 0; k < 12; k++) add(base, new THREE.SphereGeometry(1.1, 8, 14, (k / 12) * Math.PI * 2, Math.PI / 6, 0, Math.PI * 0.34), mat(k % 2 ? '#fff4dc' : '#ffb02e'), 0.85, 2.7, -0.65);
    ball(base, 0.1, gold, 0.85, 3.83, -0.65);
    const front = new THREE.Group();
    for (const [x, z, c, a] of [[-0.8, 0.35, '#ff7a4d', 0.3], [0.1, 0.8, '#ffd23f', 2.4], [0.75, 0.15, '#ff8fb4', -0.8], [-0.2, -0.1, '#ff9f43', 1.4]]) {
      const fish = new THREE.Group(); fish.position.set(x, 1.04, z); fish.rotation.y = a; front.add(fish);
      ball(fish, 0.19, c, 0, 0, 0).scale.set(1.5, 0.7, 0.8);
      add(fish, new THREE.ConeGeometry(0.13, 0.2, 16), c, -0.36, 0, 0).rotation.z = -Math.PI / 2;
      ball(fish, 0.035, '#2b1b2e', 0.2, 0.08, 0.1);
    }
    for (const s of [-1, 1]) {
      tube(front, [[s * 1.9, 0.3, 0.9], [s * 1.2, 1.9, 0.6], [s * 0.45, 1.85, 0.4]], 0.035, '#b47c5a');
      tube(front, [[s * 0.45, 1.85, 0.4], [s * 0.45, 1.1, 0.4]], 0.01, '#8a7a90');
      puck(front, 0.3, 0.2, '#f4606a', s * 1.95, 0.35, 0.95);
      cyl(front, 0.06, 0.09, 0.4, '#b47c5a', s * 1.95, 0.18, 0.95);
    }
    sign(front, 'PANCING IKAN', 2.0, 0.42, 0, 0.42, 1.66, '#2f7fbe');
    return { base, front };
  },
};

// ---------- wahana ----------
function horse(body, mane) {
  const g = new THREE.Group();
  // tiang: dari 60 px di atas jangkar sampai 8 px di bawahnya
  rod(g, new THREE.Vector3(0, -8 / V, 0), new THREE.Vector3(0, 60 / V, 0), 0.05, gold);
  const h = new THREE.Group(); h.position.y = 0.66; h.rotation.y = Math.PI * 0.75; h.scale.setScalar(1.12); g.add(h); // menghadap ke kanan layar
  pill(h, 0.22, 0.34, body, 0, 0, 0).rotation.x = Math.PI / 2;
  pill(h, 0.12, 0.24, body, 0, 0.25, 0.27).rotation.x = 0.55;
  pill(h, 0.14, 0.14, body, 0, 0.47, 0.42).rotation.x = 1.9;
  for (const x of [-0.08, 0.08]) { add(h, new THREE.ConeGeometry(0.055, 0.14, 12), body, x, 0.65, 0.34); ball(h, 0.032, '#2b1b2e', x * 1.7, 0.52, 0.45); }
  for (let k = 0; k < 4; k++) ball(h, 0.095 - k * 0.008, mane, 0, 0.53 - k * 0.12, 0.27 - k * 0.05);
  for (const [x, z, a] of [[-0.13, 0.2, -0.75], [0.13, 0.2, 0.25], [-0.13, -0.22, 0.55], [0.13, -0.22, -0.2]]) pill(h, 0.062, 0.27, body, x, -0.25, z).rotation.x = a;
  tube(h, [[0, 0.05, -0.38], [0, 0.02, -0.55], [0, -0.22, -0.58]], 0.08, mane);
  box(h, 0.47, 0.11, 0.3, '#ff6b6b', 0, 0.2, -0.02, 0.04);
  return g;
}

function carouselBase() {
  const g = new THREE.Group();
  puck(g, 4.0, 0.5, '#f5b25f', 0, -0.4, 0, 0.18);
  puck(g, 3.65, 0.18, '#fff1d6', 0, 0.02, 0, 0.08);
  for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; ball(g, 0.11, glow(k % 2 ? '#ffd86a' : '#ff9a6a'), Math.cos(a) * 4.0, -0.15, Math.sin(a) * 4.0); }
  cyl(g, 0.5, 0.6, 3.7, '#fff1d6', 0, 2.0, 0);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; box(g, 0.22, 2.3, 0.1, mat('#9fd8ff', 0.12), Math.cos(a) * 0.55, 1.95, Math.sin(a) * 0.55, 0.04).rotation.y = -a + Math.PI / 2; }
  torus(g, 0.62, 0.13, gold, 0, 0.35, 0).rotation.x = Math.PI / 2;
  return g;
}
function carouselRoof() {
  const g = new THREE.Group(), n = 16, R = 4.1, y = 3.5;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, c = k % 2 ? '#fff4dc' : '#f4606a';
    const panel = add(g, new THREE.LatheGeometry([[R, 0], [3.2, 0.28], [2.0, 0.8], [0.9, 1.55], [0.08, 2.15]].map(p => new THREE.Vector2(...p)), 5, a, (Math.PI * 2) / n), c, 0, y, 0);
    panel.material = mat(c).clone();
    panel.material.side = THREE.DoubleSide;
    const mid = a + Math.PI / n;
    add(g, new THREE.CylinderGeometry(0.8, 0.8, 0.12, 32, 1, false, Math.PI * 1.5, Math.PI), c, Math.sin(mid) * R * 0.98, y + 0.02, Math.cos(mid) * R * 0.98).rotation.set(Math.PI / 2, 0, -mid);
    ball(g, 0.12, glow('#ffd86a'), Math.sin(a) * R, y - 0.05, Math.cos(a) * R);
  }
  ball(g, 0.3, gold, 0, y + 2.25, 0);
  cyl(g, 0.035, 0.035, 0.8, gold, 0, y + 2.8, 0);
  put(box(facing(g), 0.8, 0.42, 0.06, '#2fb3a0', 0, 0, 0, 0.02), new THREE.Vector3(0.42, 0.2, 0)).parent.position.set(0, y + 2.9, 0);
  const s = new THREE.Group(); s.rotation.y = Math.PI / 4; g.add(s);
  sign(s, 'KOMIDI PUTAR', 2.6, 0.5, 0, -0.1, 4.05, '#8a5fc4');
  return g;
}

function ferrisBase() {
  const g = new THREE.Group();
  puck(g, 2.95, 0.3, '#c9b6e8', 0, -0.2, 0, 0.12);
  const hub = scr(0, 140);
  for (const x of [-68, 68]) for (const d of [-0.9, -2.0]) rod(g, hub.clone().addScaledVector(DIR, d), scr(x, 4, d), 0.17, '#f4606a');
  rod(g, scr(-44, 52, -0.9), scr(44, 52, -0.9), 0.1, '#fff1d6');
  put(ball(g, 0.45, gold, 0, 0, 0), hub.clone().addScaledVector(DIR, -0.5));
  const s = new THREE.Group(); s.rotation.y = Math.PI / 4; g.add(s);
  sign(s, 'BIANGLALA', 2.4, 0.5, 0, 0.36, 2.65, '#5b449e');
  return g;
}
// Roda menghadap kamera persis, karena game memutarnya di layar. Jangkar = pusat roda.
function ferrisWheel() {
  const g = new THREE.Group(), w = facing(g), R = 92 / PPU;
  torus(w, R, 0.12, '#8a6fd1', 0, 0, 0);
  torus(w, R * 0.62, 0.075, '#ffd23f', 0, 0, 0);
  for (let k = 0; k < 8; k++) box(w, R * 2, 0.09, 0.09, '#fff1d6', 0, 0, -0.05, 0.02).rotation.z = (k / 8) * Math.PI;
  for (let k = 0; k < 16; k++) { const a = ((k + 0.5) / 16) * Math.PI * 2; ball(w, 0.09, glow(k % 2 ? '#ffd86a' : '#ff9ac4'), Math.cos(a) * R, Math.sin(a) * R, 0.14); }
  cyl(w, 0.52, 0.52, 0.3, gold, 0, 0, 0.1).rotation.x = Math.PI / 2;
  ball(w, 0.24, '#f4606a', 0, 0, 0.3);
  return g;
}
// Kabin menggantung di bawah jangkar.
function gondola(color) {
  const g = new THREE.Group(), w = facing(g);
  cyl(w, 0.035, 0.035, 0.45, '#6d4f7c', 0, -0.2, 0);
  ball(w, 0.1, gold, 0, -0.02, 0);
  add(w, new THREE.SphereGeometry(0.58, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), color, 0, -0.52, 0).scale.y = 0.6;
  for (const x of [-0.42, 0.42]) cyl(w, 0.03, 0.03, 0.34, '#fff1d6', x, -0.68, 0.1);
  box(w, 1.02, 0.4, 0.62, color, 0, -0.98, 0, 0.17);
  ball(w, 0.17, '#ffcba0', 0, -0.68, 0.05);
  add(w, new THREE.SphereGeometry(0.19, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#4a302b', 0, -0.66, 0.04);
  for (const x of [-0.065, 0.065]) ball(w, 0.028, '#2b1b2e', x, -0.69, 0.215);
  return g;
}

function swingBase() {
  const g = new THREE.Group();
  puck(g, 3.6, 0.3, '#f2cd8e', 0, -0.22, 0, 0.12);
  const pivot = scr(0, 144);
  for (const [x, y, d] of [[-84, 2, -0.6], [-44, -16, -0.6], [44, -16, -0.6], [84, 2, -0.6]]) rod(g, pivot.clone().addScaledVector(DIR, -0.6), scr(x, y, d), 0.14, '#4a9be0');
  put(ball(g, 0.4, gold, 0, 0, 0), pivot.clone().addScaledVector(DIR, -0.4));
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; ball(g, 0.1, glow(k % 2 ? '#ffd86a' : '#6fd8ff'), Math.cos(a) * 3.6, -0.05, Math.sin(a) * 3.6); }
  const s = new THREE.Group(); s.rotation.y = Math.PI / 4; g.add(s);
  sign(s, 'KORA-KORA', 2.4, 0.5, 0, 0.1, 3.4, '#2c5f8f');
  return g;
}
// Perahu menghadap kamera; jangkar = poros ayun, lambungnya 90..142 px di bawah.
function ship() {
  const g = new THREE.Group(), w = facing(g), y = v => -v / PPU;
  for (const x of [-60, 0, 60]) rod(w, new THREE.Vector3(0, y(2), 0), new THREE.Vector3(x / PPU, y(112), 0), 0.06, '#8a6a58');
  const hull = new THREE.Shape();
  hull.moveTo(-90 / PPU, y(92));
  hull.bezierCurveTo(-78 / PPU, y(150), -40 / PPU, y(142), 0, y(142));
  hull.bezierCurveTo(40 / PPU, y(142), 78 / PPU, y(150), 90 / PPU, y(92));
  hull.bezierCurveTo(60 / PPU, y(116), 30 / PPU, y(116), 0, y(116));
  hull.bezierCurveTo(-30 / PPU, y(116), -60 / PPU, y(116), -90 / PPU, y(92));
  add(w, new THREE.ExtrudeGeometry(hull, { depth: 0.7, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 4, curveSegments: 32 }), '#c4804f', 0, 0, -0.35);
  tube(w, [[-80 / PPU, y(114), 0.52], [-40 / PPU, y(130), 0.52], [40 / PPU, y(130), 0.52], [80 / PPU, y(114), 0.52]], 0.09, '#f4606a');
  [-56, -28, 0, 28, 56].forEach((x, k) => {
    const cx = x / PPU, c = ['#f4606a', '#ffd23f', '#3fc4b0', '#ff9ac4', '#6fb3ff'][k];
    pill(w, 0.2, 0.18, c, cx, y(112), 0);
    ball(w, 0.27, '#ffcba0', cx, y(97), 0.05);
    add(w, new THREE.SphereGeometry(0.29, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), k % 2 ? '#4a302b' : '#2f2230', cx, y(95), 0.02);
    for (const s of [-1, 1]) ball(w, 0.038, '#2b1b2e', cx + s * 0.09, y(98), 0.31);
  });
  for (const s of [-1, 1]) add(w, new THREE.ConeGeometry(0.22, 0.7, 20), gold, s * 90 / PPU, y(84), 0).rotation.z = -s * 0.35;
  return g;
}

function hauntedHouse() {
  const g = new THREE.Group();
  box(g, 5.2, 0.4, 5.2, '#8a74b0', 0, 0, 0, 0.16);
  box(g, 4.2, 3.6, 4.2, '#7a62a8', 0, 2.0, 0, 0.3);
  const roof = add(g, new THREE.ConeGeometry(3.6, 2.4, 4), '#3f3566', 0, 4.95, 0);
  roof.rotation.y = Math.PI / 4;
  ball(g, 0.2, gold, 0, 6.2, 0);
  for (const [face, x, z] of [[0, -1.1, 2.12], [0, 1.1, 2.12], [1, 2.12, -1.1], [1, 2.12, 1.1]]) {
    const win = new THREE.Group(); win.position.set(x, 2.55, z); win.rotation.y = face * (Math.PI / 2); g.add(win);
    box(win, 0.75, 0.95, 0.12, '#3f3566', 0, 0, 0, 0.3);
    box(win, 0.56, 0.76, 0.14, glow('#ffd873'), 0, 0, 0.02, 0.24);
    box(win, 0.07, 0.76, 0.06, '#3f3566', 0, 0, 0.11, 0.02);
  }
  const front = new THREE.Group(); front.rotation.y = Math.PI / 4; g.add(front);
  box(front, 1.5, 2.1, 0.5, '#241b40', 0, 1.05, 2.75, 0.7);
  torus(front, 0.78, 0.16, '#a890d0', 0, 1.6, 3.0, Math.PI);
  for (const x of [-0.22, 0.22]) ball(front, 0.11, glow('#d8ff6a'), x, 1.35, 3.05);
  sign(front, 'RUMAH HANTU', 2.6, 0.5, 0, 0.15, 3.75, '#5b2f6b');
  ball(front, 0.58, '#f4f0e0', 0, 3.05, 2.9);
  for (const x of [-0.2, 0.2]) ball(front, 0.14, '#241b40', x, 3.08, 3.43);
  for (const x of [-0.18, 0, 0.18]) box(front, 0.1, 0.2, 0.1, '#f4f0e0', x, 2.52, 3.25, 0.03);
  for (const [x, z] of [[-3.0, 1.6], [1.6, -3.0]]) { ball(g, 0.5, '#f08a3a', x, 0.45, z).scale.y = 0.8; cyl(g, 0.07, 0.09, 0.25, '#5f8f3a', x, 0.92, z); }
  return g;
}
function ghost() {
  const g = new THREE.Group(), w = facing(g);
  const body = add(w, new THREE.LatheGeometry([[0, 0.7], [0.3, 0.62], [0.5, 0.35], [0.55, 0], [0.56, -0.45], [0.62, -0.68], [0, -0.55]].map(p => new THREE.Vector2(...p)), 40), '#f6f8ff');
  body.scale.z = 0.8;
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; ball(w, 0.17, '#f6f8ff', Math.cos(a) * 0.45, -0.66, Math.sin(a) * 0.36); }
  for (const x of [-0.19, 0.19]) ball(w, 0.1, '#2b1b2e', x, 0.18, 0.44).scale.y = 1.35;
  ball(w, 0.11, '#2b1b2e', 0, -0.14, 0.45).scale.set(1, 1.3, 0.5);
  for (const x of [-0.34, 0.34]) ball(w, 0.09, '#ff9d92', x, -0.02, 0.4).scale.set(1.2, 0.7, 0.4);
  return g;
}
function balloons() {
  const g = new THREE.Group(), w = facing(g);
  [['#ff6b81', -5, 56], ['#6fb3ff', 9, 68], ['#ffd23f', 16, 46]].forEach(([c, x, y], k) => {
    ball(w, 0.37, mat(c, 0.15), x / PPU, y / PPU, k * 0.12).scale.y = 1.18;
    tube(w, [[0, 0, 0], [x / PPU * 0.4, y / PPU * 0.45, 0], [x / PPU, y / PPU - 0.5, k * 0.12]], 0.018, '#8a7a90');
  });
  return g;
}

export const RIDES = {
  komidi: [carouselBase, null],
  komidi_front: [carouselRoof, null],
  horse0: [() => horse('#ffffff', '#a877d9'), null],
  horse1: [() => horse('#ffb45c', '#8a4b3a'), null],
  horse2: [() => horse('#6fc3ff', '#ffffff'), null],
  horse3: [() => horse('#ff8fb4', '#ffd23f'), null],
  bianglala: [ferrisBase, null],
  ring: [ferrisWheel, null],
  gondola0: [() => gondola('#f4606a'), null],
  gondola1: [() => gondola('#ffd23f'), null],
  gondola2: [() => gondola('#3fc4b0'), null],
  gondola3: [() => gondola('#ff9ac4'), null],
  korakora: [swingBase, null],
  kapal: [ship, null],
  hantu: [hauntedHouse, null],
  hantu_ghost: [ghost, null],
  balloons: [balloons, null],
};
