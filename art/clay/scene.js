// Menyusun semua sprite 3D dalam satu lembar lalu merendernya sekali dengan path tracing.
// Ukuran dan titik jangkar tiap frame diambil dari art/frames.json, jadi game tidak perlu diubah.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { DenoiseMaterial, WebGLPathTracer, GradientEquirectTexture } from 'three-gpu-pathtracer';
import { scene, mat, gold, glass, glow, add, box, ball, cyl, pill, torus, puck, tube, sign, canopy, limb, character } from './kit.js';
import { PPU, STALLS, RIDES } from './pack2.js';
import { FACILITIES, KIOSKS, VEHICLES, windowPane } from './pack3.js';
import { BAHAN, DECOR, bahanIcons } from './pack4.js';
import { KHAS_ITEMS, KHAS_STALLS } from './khas.js';
import { KHAS, TWIN } from '../../src/rules/khas.js';
import { UI_ICONS } from './ui.js';
import { TIER_SETS } from './tiers.js';
import { EXTRA_SETS } from './extras.js';
import { LANDMARK_SETS } from './landmarks.js';
import { PARKING_SETS } from './parking.js';
import { SUPPORT_SETS } from './support.js';
import { EVENT_SETS } from './acara.js';
import { applyTheme } from './theme.js';
Object.assign(TIER_SETS, EXTRA_SETS, LANDMARK_SETS, PARKING_SETS, SUPPORT_SETS, EVENT_SETS);

const query = new URLSearchParams(location.search);
const THEME = query.get('theme');
const SET = query.get('set'), SAMPLES = Number(query.get('samples'));
const S = 3; // piksel render per piksel game (hasil diperkecil ke 2x)
const FRAMES = await (await fetch('/art/frames.json')).json();

// ---------- karakter ----------
const LOOKS = [
  { shirt: '#ff9f43', hair: '#4a302b', cap: '#f4606a' },
  { shirt: '#8d6bd6', hijab: '#ff8fae', dress: true, long: true, bag: '#ffd23f' },
  { shirt: '#35a7c9', peci: '#2f2a44', hair: '#3b2a2f', mustache: '#3b2a2f', wide: 1.1 },
  { shirt: '#ffd23f', pants: '#f4606a', hair: '#2f2230', style: 'fringe', hold: true, small: true },
  { shirt: '#ff7a9a', hair: '#7a4630', style: 'long', dress: true, bun: true },
  { shirt: '#6fc3ff', hair: '#5a362e', style: 'fringe', tails: true, dress: true, small: true },
  { shirt: '#eef3fa', hair: '#d9d4e2', brow: '#b9b2c6', glasses: true, mustache: '#c9c2d4', pants: '#8a5a44', style: 'parted' },
  { shirt: '#46c08a', hijab: '#f2b35a', long: true },
];
const SELLERS = [
  { shirt: '#ff9f43', hair: '#4a302b', cap: '#f4606a', apron: '#35b7a4' },
  { shirt: '#8d6bd6', hijab: '#3fc4b0', apron: '#fff1d6', long: true },
  { shirt: '#8ac53e', hair: '#3b2a2f', cap: '#2f2a4f', apron: '#ffd9a0' },
  { shirt: '#f4606a', hair: '#2f2230', style: 'parted', apron: '#fff1d6' },
];
const FACE = Math.PI / 4 + 0.12; // menghadap kamera, sedikit serong

function person(o, extra) {
  const g = new THREE.Group(), body = new THREE.Group();
  body.rotation.y = o.ry ?? FACE;
  body.scale.setScalar(o.small ? 0.84 : 1);
  body.position.y = o.noLegs ? -0.47 : 0.05; // penjual: jangkar di pinggang; lainnya sedikit diangkat supaya sepatu muat
  g.add(body);
  scene.add(g);
  g.updateMatrixWorld(true);
  const c = character(body, o);
  extra?.(c);
  return g;
}

// ---------- lapak ----------
// Gerobak beratap; tinggi meja disamakan dengan posisi penjual di game.
function cart({ body, trim, roof, stripe = '#fff4dc', w = 2.5, roofY = 3.28, umbrella }) {
  const g = new THREE.Group();
  box(g, w, 0.9, 1.35, body, 0, 0.72, 0, 0.22);
  box(g, w + 0.22, 0.17, 1.56, trim, 0, 1.24, 0, 0.08);
  for (const dx of [-w / 2 + 0.25, w / 2 - 0.25]) {
    torus(g, 0.28, 0.085, '#6d4f7c', dx, 0.36, 0.74);
    for (let k = 0; k < 6; k++) box(g, 0.48, 0.05, 0.05, '#f0c98a', dx, 0.36, 0.74, 0.015).rotation.z = (k / 6) * Math.PI;
    ball(g, 0.1, gold, dx, 0.36, 0.78);
  }
  if (!umbrella) {
    for (const dx of [-w / 2 + 0.05, w / 2 - 0.05]) for (const dz of [-0.6, 0.6]) cyl(g, 0.055, 0.055, roofY - 1.3, '#f2d29a', dx, (roofY + 1.3) / 2, dz);
    if (roof) canopy(g, w + 0.3, 1.7, roofY, roof, stripe);
  }
  return g;
}

function teaStall() {
  const base = cart({ body: '#2fb3a0', trim: '#ffd9a0', roof: '#2fb3a0' });
  cyl(base, 0.34, 0.34, 0.12, '#1f8f80', -0.78, 1.38, -0.1);
  cyl(base, 0.3, 0.3, 0.5, '#e8943a', -0.78, 1.68, -0.1);
  cyl(base, 0.33, 0.33, 0.68, glass, -0.78, 1.78, -0.1);
  puck(base, 0.36, 0.16, '#1f8f80', -0.78, 2.1, -0.1);
  ball(base, 0.08, gold, -0.78, 2.33, -0.1);
  const front = new THREE.Group();
  sign(front, 'ES TEH', 1.6, 0.46, 0, 0.78, 0.72, '#e8605a');
  [[0.45, 0.45], [0.82, 0.32], [1.08, 0.55]].forEach(([x, z]) => {
    cyl(front, 0.14, 0.11, 0.3, '#f6a94a', x, 1.5, z);
    cyl(front, 0.155, 0.14, 0.42, glass, x, 1.55, z);
    cyl(front, 0.022, 0.022, 0.4, '#ff5c66', x + 0.06, 1.85, z).rotation.z = -0.3;
  });
  for (const [x, z] of [[-0.3, 0.6], [-0.05, 0.5], [-0.2, 0.34]]) ball(front, 0.13, '#ffd83b', x, 1.45, z);
  return { base, front };
}

function candyStall() {
  const base = cart({ body: '#ff7fa8', trim: '#fff0cf', umbrella: true, w: 2.3 });
  cyl(base, 0.06, 0.06, 2.2, '#f2d29a', -0.85, 2.4, -0.55);
  const n = 12, r = 1.45, cx = -0.45, cy = 2.3, cz = -0.45;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, c = k % 2 ? '#fff4dc' : '#ff7fa8';
    add(base, new THREE.SphereGeometry(r, 8, 16, a, (Math.PI * 2) / n, 0, Math.PI * 0.34), mat(c), cx, cy, cz);
    const mid = a + Math.PI / n, rim = r * Math.sin(Math.PI * 0.34);
    ball(base, 0.19, c, cx - Math.cos(mid) * rim * 0.97, cy + r * Math.cos(Math.PI * 0.34), cz + Math.sin(mid) * rim * 0.97).scale.y = 0.7;
  }
  ball(base, 0.11, gold, cx, cy + r + 0.05, cz);
  const front = new THREE.Group();
  sign(front, 'GULALI', 1.4, 0.44, 0, 0.78, 0.72, '#8a5fc4');
  [[-0.95, 0.5, '#ffb0d0'], [0.7, 0.55, '#a9dcff'], [1.05, 0.2, '#ffe37a']].forEach(([x, z, c], i) => {
    const y = 1.75 + (i % 2) * 0.16;
    cyl(front, 0.03, 0.03, y - 1.3, '#f4d9a6', x, (y + 1.3) / 2, z);
    for (let k = 0; k < 16; k++) { const t = k * 2.4, h = -0.2 + (k / 16) * 0.42, rr = Math.sqrt(1 - (h / 0.26) ** 2) * 0.2; ball(front, 0.14, mat(c, 0.95), x + Math.cos(t) * rr, y + h, z + Math.sin(t) * rr); }
  });
  return { base, front };
}

function meatballStall() {
  const base = cart({ body: '#f4694e', trim: '#ffd9a0', w: 3.1, roofY: 3.35 });
  box(base, 3.45, 0.22, 1.85, '#f4694e', 0, 3.42, 0, 0.1);
  for (let k = 0; k < 9; k++) {
    const x = -1.52 + k * 0.38, c = k % 2 ? '#fff4dc' : '#f4694e';
    const lip = add(base, new THREE.CylinderGeometry(0.19, 0.19, 0.09, 28, 1, false, Math.PI * 1.5, Math.PI), c, x, 3.34, 0.9);
    lip.rotation.x = Math.PI / 2;
  }
  const profile = [[0, 0], [0.55, 0], [0.62, 0.14], [1.1, 0.42], [1.34, 0.86], [1.38, 1.0], [1.3, 1.03], [1.24, 0.9], [0, 0.82]];
  const bowl = new THREE.Group();
  bowl.position.set(0, 3.52, 0);
  bowl.scale.setScalar(0.88);
  base.add(bowl);
  add(bowl, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 64), mat('#fdf8f0', 0.25));
  torus(bowl, 1.32, 0.075, '#f4694e', 0, 1.02, 0).rotation.x = Math.PI / 2;
  torus(bowl, 1.17, 0.05, '#35a7c9', 0, 0.55, 0).rotation.x = Math.PI / 2;
  cyl(bowl, 1.22, 1.22, 0.08, mat('#f2ab3c', 0.18), 0, 0.87, 0);
  for (const [x, z, r] of [[-0.55, 0.1, 0.42], [0.2, 0.5, 0.4], [0.35, -0.45, 0.44]]) ball(bowl, r, mat('#c98f74', 0.6), x, 1.02, z);
  for (let k = 0; k < 14; k++) pill(bowl, 0.035, 0.14, '#5fb33d', Math.cos(k * 2.4) * (0.25 + (k % 4) * 0.2), 0.96, Math.sin(k * 2.4) * (0.25 + (k % 4) * 0.2)).rotation.set(1.57, 0, k);
  for (const [x, a] of [[0.75, -0.75], [0.98, -0.9]]) cyl(bowl, 0.045, 0.06, 2.0, '#c98a54', x, 1.7, -0.35).rotation.z = a;
  for (const [x, y, r] of [[-0.3, 1.7, 0.2], [-0.05, 2.1, 0.26], [-0.35, 2.5, 0.18]]) ball(bowl, r, '#ffffff', x, y, 0);
  cyl(base, 0.42, 0.34, 0.5, '#c9c3d6', -1.0, 1.58, -0.15);
  puck(base, 0.45, 0.12, '#e8e4f2', -1.0, 1.82, -0.15);
  ball(base, 0.09, '#6d4f7c', -1.0, 1.99, -0.15);
  const front = new THREE.Group();
  sign(front, 'BAKSO', 1.9, 0.5, 0, 0.78, 0.72, '#2f7fbe');
  for (const x of [0.6, 1.15]) {
    cyl(front, 0.24, 0.15, 0.2, mat('#fdf8f0', 0.25), x, 1.43, 0.45);
    ball(front, 0.11, '#c98f74', x - 0.05, 1.55, 0.45);
    ball(front, 0.09, '#c98f74', x + 0.11, 1.53, 0.48);
  }
  return { base, front };
}

// ---------- pohon ----------
function roundTree() {
  const g = new THREE.Group();
  cyl(g, 0.11, 0.17, 1.0, '#b47c5a', 0, 0.5, 0);
  ball(g, 0.68, '#6db93e', 0, 1.45, 0);
  for (const [x, y, z, r] of [[0.46, 1.22, 0.22, 0.42], [-0.44, 1.2, 0.12, 0.38], [0.05, 2.02, 0.05, 0.4], [0.1, 1.18, 0.5, 0.36]]) ball(g, r, '#74c043', x, y, z);
  for (const [x, y, z] of [[0.28, 1.85, 0.5], [-0.5, 1.55, 0.5], [0.64, 1.52, 0.34], [0.05, 1.35, 0.85]]) ball(g, 0.09, '#ff8f5a', x, y, z);
  return g;
}
function palmTree() {
  const g = new THREE.Group();
  for (let k = 0; k < 7; k++) puck(g, 0.17 - k * 0.012, 0.34, k % 2 ? '#c08a60' : '#b47c5a', Math.sin(k * 0.28) * 0.32, k * 0.3, 0, 0.08);
  const top = [Math.sin(6 * 0.28) * 0.32, 2.3, 0];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + 0.3, leaf = ball(g, 0.5, k % 2 ? '#74c043' : '#5fae36', top[0] + Math.cos(a) * 0.55, top[1] + 0.02, Math.sin(a) * 0.55);
    leaf.scale.set(1.35, 0.2, 0.5);
    leaf.rotation.set(0, -a, -0.38, 'YZX');
  }
  for (const [x, z] of [[-0.14, 0.14], [0.16, 0.12], [0.02, -0.16]]) ball(g, 0.15, '#c98a54', top[0] + x, top[1] - 0.15, z);
  return g;
}
function banyan() {
  const g = new THREE.Group();
  cyl(g, 0.28, 0.45, 1.4, '#a5713f', 0, 0.7, 0);
  for (const x of [-0.62, -0.35, 0.4, 0.68]) cyl(g, 0.045, 0.045, 1.3, '#b98561', x, 0.75, 0.25);
  for (const [x, y, z, r] of [[0, 2.55, 0, 1.0], [-0.95, 2.05, 0.1, 0.72], [0.95, 2.05, 0.1, 0.72], [-0.4, 1.95, 0.6, 0.62], [0.5, 1.95, 0.6, 0.62], [-0.6, 2.75, -0.2, 0.6], [0.65, 2.7, -0.2, 0.6]]) ball(g, r, y > 2.4 ? '#74c043' : '#5fae36', x, y, z);
  return g;
}

// ---------- daftar frame ----------
const items = [];
const item = (name, build, shadow, frame) => items.push({ name, build, shadow, frame });
// Satu lembar per suasana: 8 orang x (serong bawah, serong atas) x 5 pose, urutannya dipakai base.js.
const TINTS = ['#e4483f', '#2f8fd8', '#ffb02e', '#2f9b6a'];
const OUTFITS = {
  // Pakaian sehari-hari khas kota lain, dengan aksen budaya secukupnya.
  betawi: (look, n) => ({ ...look, shirt: ['#f4f1e6', '#2f9b6a', '#d8433b', '#ffd23f'][n % 4], collar: '#2f2a44', pants: ['#3f4470', '#2f6a4a', '#8a3f4a'][n % 3], peci: !look.hijab && !look.dress && n % 2 ? '#2f2a44' : look.peci, cap: null, hijab: look.hijab && ['#ffd23f', '#2f9b6a'][n % 2] }),
  melayu: (look, n) => ({ ...look, shirt: ['#9c2f45', '#e8b04a', '#2f7a8a', '#7a4f9a'][n % 4], pants: ['#3a3450', '#6a2f4a', '#2f4a6a'][n % 3], long: true, peci: !look.hijab && !look.dress && n % 2 === 0 ? '#2f2a44' : look.peci, cap: null, hijab: look.hijab && ['#f2d29a', '#c98aa8'][n % 2] }),
  thai: (look, n) => ({ ...look, shirt: ['#f07a2a', '#7a3fa0', '#35b7a4', '#ffd23f'][n % 4], collar: '#ffd23f', pants: ['#8a5a44', '#4a3550', '#2f5a6a'][n % 3], long: false, cap: null, straw: !look.hijab && !look.peci && n % 5 === 0, hold: n % 3 === 0, carry: 'fan', tint: '#e4483f' }),
  taipei: (look, n) => ({ ...look, shirt: ['#35435e', '#c4302b', '#8d93a8', '#2f8a7a'][n % 4], collar: '#fff6e6', pants: '#2f2a44', long: true, glasses: n % 3 === 0 || look.glasses, cap: n % 4 === 1 ? '#35435e' : null }),
  hongkong: (look, n) => ({ ...look, shirt: ['#22304f', '#e8e0ee', '#c4302b', '#3a3450'][n % 4], collar: '#ff6a8a', pants: ['#22304f', '#4a4458'][n % 2], long: n % 2 === 0, cap: n % 4 === 2 ? '#c4302b' : null, shades: n % 5 === 0 }),
  // Pakaian sehari-hari pesisir: kaus garis, caping, celana gulung atau sarung.
  pesisir: (look, n) => {
    const shirt = ['#f4f1e6', '#2b7fb8', '#e8f1f2', '#1f6f9c'][n % 4], covered = look.hijab || look.peci;
    return { ...look, shirt, collar: n % 2 ? '#2b7fb8' : '#e4483f', pants: ['#35557a', '#8a5a44', '#2f7a8a', '#6a5a7a'][n % 4],
      hijab: look.hijab && ['#9fd6ef', '#f4f1e6'][n % 2], straw: !covered && n % 3 !== 1, cap: null, long: look.long && n % 2 === 0 };
  },
  rain: (look, n) => (n % 2
    ? { ...look, cap: null, peci: null, hair: null, hijab: TINTS[(n >> 1) % 4], shirt: TINTS[(n >> 1) % 4], shoes: '#ffd23f', dress: true, long: true, bag: null, hold: false }
    : { ...look, long: true, hold: true, carry: 'umbrella', tint: TINTS[(n >> 1) % 4] }),
  hot: (look, n) => ({ ...look, long: false, hold: true, carry: ['drink', 'fan', 'drink', 'fan'][n % 4], tint: TINTS[n % 4], straw: !look.hijab && !look.peci && n % 3 !== 2, cap: look.hijab || look.peci || n % 3 !== 2 ? null : look.cap }),
  fest: (look, n) => ({ ...look, hold: n % 4 !== 3, carry: ['balloon', 'candy', 'balloon', 'drink'][n % 4], tint: TINTS[(n + 1) % 4], bando: !look.hijab && !look.peci && !look.cap && n % 2 ? '#ffd23f' : null }),
  merdeka: (look, n) => ({ ...look, shirt: n % 2 ? '#ffffff' : '#e4303a', pants: n % 2 ? '#c4302b' : '#f4f0fa', hijab: look.hijab && (n % 2 ? '#e4303a' : '#ffffff'), hold: n % 3 !== 2, carry: 'flag' }),
};
if (SET.startsWith('wear_')) {
  const outfit = OUTFITS[SET.slice(5)];
  LOOKS.forEach((look, n) => [Math.PI / 2 - 0.12, Math.PI + 0.12].forEach((ry, d) => [0, 1, 2, 3, 4].forEach(step =>
    item(`${SET}_${String(n * 10 + d * 5 + step).padStart(2, '0')}`, () => person({ ...outfit(look, n), step: step === 4 ? undefined : step, ry }), [12, 5], [64, 100, 32, 94]))));
} else if (SET === 'cast') {
  // Pelaku adegan dan penjual yang berjalan. Urutan CAST dipakai src/game/cast.js.
  const prop = (build) => c => build(c);
  const bag = (color, cross) => prop(c => {
    box(c, 0.34, 0.26, 0.18, color, -0.45, 0.42, 0.14, 0.05);
    if (cross) { box(c, 0.16, 0.05, 0.02, '#e4303a', -0.45, 0.42, 0.24, 0.01); box(c, 0.05, 0.16, 0.02, '#e4303a', -0.45, 0.42, 0.24, 0.01); }
  });
  const guitar = prop(c => {
    const body = cyl(c, 0.27, 0.27, 0.14, '#d9893a', 0.08, 0.68, 0.36); body.rotation.x = Math.PI / 2;
    const hole = cyl(c, 0.08, 0.08, 0.02, '#4a2f20', 0.08, 0.68, 0.44); hole.rotation.x = Math.PI / 2;
    box(c, 0.6, 0.09, 0.07, '#7a4a28', -0.3, 0.86, 0.38, 0.02).rotation.z = -0.42;
  });
  const phone = prop(c => { box(c, 0.2, 0.34, 0.05, '#2f2a44', 0, 1.02, 0.5, 0.03); box(c, 0.15, 0.27, 0.01, glow('#bfe6f5'), 0, 1.02, 0.53, 0.01); });
  const camera = prop(c => { box(c, 0.32, 0.2, 0.14, '#3a3450', 0, 0.74, 0.36, 0.04); cyl(c, 0.07, 0.07, 0.08, '#8fd0ee', 0, 0.74, 0.46).rotation.x = Math.PI / 2; });
  const gift = prop(c => { box(c, 0.46, 0.32, 0.3, '#e4483f', 0, 0.72, 0.42, 0.05); box(c, 0.48, 0.07, 0.32, '#ffd23f', 0, 0.72, 0.42, 0.01); box(c, 0.08, 0.34, 0.32, '#ffd23f', 0, 0.72, 0.42, 0.01); });
  const CAST = [
    ...SELLERS.map((look, n) => [{ ...look }, bag(['#d9a566', '#6fc3ff', '#ffd23f', '#d9a566'][n])]),
    [{ shirt: '#e8605a', pants: '#3f4470', hair: '#2f2230', style: 'fringe', grip: [0.3, 0.72, 0.42] }, guitar],
    [{ shirt: '#3fc4b0', hair: '#4a302b', cap: '#7a56c9', glasses: true, grip: [0.12, 0.94, 0.46] }, phone],
    [{ shirt: '#ffb02e', pants: '#8a5a44', hair: '#7a4630', straw: true, grip: [0.18, 0.74, 0.34] }, camera],
    [{ shirt: '#8a3f7a', hijab: '#e8b04a', dress: true, long: true, grip: [0.26, 0.68, 0.4] }, gift],
    [{ shirt: '#f4f6fb', pants: '#f4f6fb', hijab: '#f4f6fb', long: true }, bag('#ffffff', true)],
    [{ shirt: '#2f6fd8', pants: '#2f4a8a', hair: '#2f2230', cap: '#ff8a2a', long: true }, bag('#e4483f')],
    [{ shirt: '#d8382f', pants: '#3a3450', hair: '#2f2230', cap: '#ffd23f', long: true, wide: 1.1 }, bag('#c4302b')],
    [{ shirt: '#2f2a44', pants: '#2f2a44', hair: '#2f2230', cap: '#1a1626', shades: true, long: true }, bag('#8a5a44')],
    [{ shirt: '#2a3f7a', pants: '#232f5a', hair: '#2f2230', cap: '#232f5a', long: true, wide: 1.08 }, null],
    [{ shirt: '#ffd23f', pants: '#3a6b4a', hair: '#2f2230', cap: '#2f9e5f', long: true, grip: [0.36, 0.62, 0.34] },
      prop(c => { box(c, 0.05, 0.66, 0.05, '#c98a54', 0.36, 0.5, 0.34, 0.02); box(c, 0.26, 0.16, 0.1, '#e4a53a', 0.36, 0.14, 0.34, 0.03); })],
    [{ shirt: '#f4f6fb', pants: '#2f2a44', hair: '#4a302b', glasses: true, grip: [0.2, 0.74, 0.4] },
      prop(c => { box(c, 0.3, 0.38, 0.05, '#8a5a44', 0.2, 0.74, 0.44, 0.02); box(c, 0.24, 0.3, 0.03, '#fff1d0', 0.2, 0.72, 0.475, 0.01); })],
    // badut promosi: rambut ikal warna-warni, hidung merah, membawa balon
    [{ shirt: '#ffd23f', pants: '#2f8fd8', grip: [0.3, 0.72, 0.36] }, prop(c => {
      for (const [x, y, z, k] of [[-0.42, 1.5, 0, '#ff6a5a'], [0.42, 1.5, 0, '#ff6a5a'], [-0.28, 1.78, 0.05, '#7fc24a'], [0.28, 1.78, 0.05, '#6fc3ff'], [0, 1.88, 0, '#ff9ac4']]) ball(c, 0.2, k, x, y, z);
      ball(c, 0.09, '#e4303a', 0, 1.33, 0.52);
      cyl(c, 0.012, 0.012, 0.9, '#8a86a0', 0.34, 1.2, 0.36); ball(c, 0.24, '#e4483f', 0.34, 1.82, 0.36).scale.y = 1.2;
    })],
    // pengantar minum: nampan berisi gelas
    [{ shirt: '#35b7a4', pants: '#3f4470', hair: '#2f2230', cap: '#fff1d0', grip: [0.3, 0.78, 0.4] }, prop(c => {
      box(c, 0.72, 0.06, 0.34, '#c98a54', 0, 0.8, 0.46, 0.02);
      for (const x of [-0.22, 0, 0.22]) cyl(c, 0.075, 0.06, 0.2, '#9fdcf2', x, 0.93, 0.46);
    })],
  ];
  CAST.forEach(([look, extra], n) => [Math.PI / 2 - 0.12, Math.PI + 0.12].forEach((ry, d) => [0, 1, 2, 3, 4].forEach(step =>
    item(`cast_${String(n * 10 + d * 5 + step).padStart(3, '0')}`, () => person({ ...look, step: step === 4 ? undefined : step, ry }, extra ?? undefined), [12, 5], [64, 100, 32, 94]))));
} else if (SET === 'penjual') {
  // Pose penjual di balik lapak: 0 diam, 1 melambai, 2-3 bekerja, 4 menyodorkan pesanan.
  const spatula = (x, y, tilt) => c => { box(c, 0.05, 0.34, 0.05, '#c98a54', x, y, 0.46, 0.02).rotation.z = tilt; box(c, 0.15, 0.1, 0.03, '#b9b2c6', x - Math.sin(tilt) * 0.2, y + 0.19, 0.46, 0.02); };
  const plate = c => { cyl(c, 0.27, 0.22, 0.06, '#fff4da', 0, 0.93, 0.56); [-0.1, 0.02, 0.12].forEach((x, k) => ball(c, 0.09, ['#e8943a', '#ffd83b', '#e4483f'][k], x, 1.02, 0.56)); };
  const POSES = [[{}], [{ wave: true }], [{ grip: [0.22, 0.9, 0.42] }, spatula(0.22, 1.02, -0.4)], [{ grip: [0.12, 0.78, 0.48] }, spatula(0.12, 0.9, 0.35)], [{ grip: [0.2, 0.9, 0.52] }, plate]];
  SELLERS.map((look, n) => (THEME ? OUTFITS[THEME](look, n) : look)).forEach((look, n) => POSES.forEach(([pose, extra], p) =>
    item(`penjual_${String(n * 5 + p).padStart(2, '0')}`, () => person({ ...look, ...pose, noLegs: true }, extra), null, [64, 66, 32, 62])));
} else if (SET === 'people') {
  // Dua arah jalan: serong bawah (+x) dan serong atas (-z). Kiri dicerminkan oleh game. Langkah 4 = diam.
  const poses = [['', Math.PI / 2 - 0.12], ['up_', Math.PI + 0.12]], STEPS = [0, 1, 2, 3, 4];
  const walk = step => (step === 4 ? undefined : step);
  LOOKS.forEach((look, n) => poses.forEach(([dir, ry]) => STEPS.forEach(step => item(`walker${n}_${dir}${step}`, () => person({ ...look, step: walk(step), ry }), [12, 5]))));
  SELLERS.forEach((look, n) => [0, 1].forEach(arm => item(`seller${n}_${arm}`, () => person({ ...look, noLegs: true, wave: !!arm }), null)));
  const porter = { shirt: '#43a047', hair: '#3b2a2f', cap: '#1f6b3a' };
  poses.forEach(([dir, ry]) => STEPS.forEach(step => item(`porter_${dir}${step}`, () => person({ ...porter, step: walk(step), ry }, c => {
    box(c, 0.82, 0.52, 0.62, '#d9a566', 0, 2.28, 0, 0.1);
    box(c, 0.84, 0.09, 0.64, '#a5713f', 0, 2.28, 0, 0.03);
    box(c, 0.1, 0.54, 0.64, '#a5713f', 0, 2.28, 0, 0.03);
  }), [12, 5])));
  const worker = { shirt: '#f08a4b', pants: '#3f4470', hair: '#3b2a2f', cap: '#ffc94d' };
  [0, 1].forEach(hit => item(`worker${hit}`, () => person({ ...worker, wave: !hit, hold: false }, c => {
    const at = hit ? [0.5, 0.75, 0.25] : [0.68, 1.45, 0.1];
    limb(c, [at, [at[0] + (hit ? 0.3 : -0.05), at[1] + (hit ? 0.12 : 0.42), at[2]]], 0.045, '#8a5a3c');
    box(c, 0.34, 0.2, 0.2, '#8a86a0', at[0] + (hit ? 0.34 : -0.06), at[1] + (hit ? 0.14 : 0.48), at[2], 0.06);
  }), [13, 5]));
  item('npc_preman', () => person({ shirt: '#3a3450', pants: '#56566a', hair: '#2f2230', cap: '#c4302b', shades: true, wide: 1.15 }), [13, 5]);
  item('npc_satpol', () => person({ shirt: '#c9a15a', pants: '#6a5a34', hair: '#2f2230', cap: '#4a5f2f' }), [13, 5]);
  item('npc_warga', () => person({ shirt: '#8a7a9a', hijab: '#a0522d', dress: true, long: true, wave: true }), [13, 5]);
} else if (SET.startsWith('balik')) {
  // Fasilitas dan bangunan pemasukan: satu model utuh, tanpa lapisan depan. Dibagi balik1..4.
  // Papan nama terbaca juga dari belakang: yang rendah (di tepi depan) disalin ke tepi seberang, yang tinggi diberi muka kedua.
  const backSigns = root => {
    const found = [];
    root.traverse(o => { if (o.material?.map) found.push(o); });
    found.forEach(face => {
      const holder = face.parent, board = holder.children[holder.children.indexOf(face) - 1], copy = face.clone(), low = board.position.y < 1;
      copy.rotation.y += Math.PI;
      copy.position.z = (low ? -board.position.z : board.position.z) - 0.056;
      if (low) { const rear = board.clone(); rear.position.z = -board.position.z; holder.add(rear); }
      holder.add(copy);
    });
  };
  // Jendela di tembok belakang: [x, y, z]
  const HUT = [[-0.6, 1.2, -1.27], [0.6, 1.2, -1.27]];
  const WINDOWS = {
    toilet: HUT, sampah: HUT, info: HUT, keamanan: HUT, banksampah: HUT, pendingin: HUT, damkar: HUT, posko: HUT, mushola: HUT,
    toiletbayar: [[-0.55, 1.2, -0.92], [0.55, 1.2, -0.92]], poskaryawan: [[-0.55, 1.15, -0.92], [0.55, 1.15, -0.92]], kiossewa: [[0, 1.3, -1.02]],
  };
  const addWindows = (g, type) => (WINDOWS[type] ?? []).forEach(([x, y, z]) => windowPane(g, x, y, z, Math.PI));
  const sheet = Object.entries(FACILITIES).map(([type, make]) => [type, d => {
    const g = make();
    addWindows(g, type);
    backSigns(g);
    g.scale.setScalar(type === 'panggung' ? 0.9 : 0.82);
    g.rotation.y = d * Math.PI / 2;
    return g;
  }, FRAMES[type].slice(2, 6), type === 'panggung' ? [70, 24] : [42, 17]]);
  // Bangunan beralas: modelnya menghadap lurus ke kamera, jadi hanya badannya yang diputar sampai sejajar petak.
  const plates = [...TIER_SETS.income, ...TIER_SETS.warga].map(t => [t.name, d => {
    const g = t.make(), body = g.children.find(o => o.isGroup);
    if (body) { addWindows(body, t.name); backSigns(body); }
    (body ?? g).rotation.y = d * Math.PI / 2;
    return g;
  }, t.frame, t.shadow ?? null]);
  const part = Number(SET.slice(5)) - 1;
  [...sheet, ...plates].slice(part * 6, part * 6 + 6).forEach(([type, make, frame, shadow]) => [1, 2, 3].forEach(d =>
    item(`${type}_d${d}`, () => { const g = make(d); scene.add(g); return g; }, shadow, frame)));
} else if (SET.startsWith('putar') || SET.startsWith('khas')) {
  // Arah muka selain bawaan: 1 kanan-bawah, 2 kanan-atas, 3 kiri-atas. Pindahkan hasilnya ke src/assets/tier/.
  // Dibagi tiga kelompok (putar1..3) supaya tiap render tidak melewati batas waktu.
  // [model, tulisan papan, warna papan, lebar papan belakang]
  const TURNS = {
    esteh: [teaStall, 'ES TEH', '#e8605a', 1.3], gulali: [candyStall, 'GULALI', '#8a5fc4', 1.2], cilok: [STALLS.cilok, 'CILOK', '#8a5fc4', 1.2],
    jagung: [STALLS.jagung, 'JAGUNG', '#3f9e58', 1.3], gelang: [STALLS.gelang, 'GELANG', '#7a56c9', 1.3], bakso: [meatballStall, 'BAKSO', '#2f7fbe', 1.6],
    nasgor: [STALLS.nasgor, 'NASI GORENG', '#c4462f', 1.7], sate: [STALLS.sate, 'SATE AYAM', '#c4462f', 1.7], martabak: [STALLS.martabak, 'MARTABAK', '#c4462f', 1.7],
    mainan: [STALLS.mainan, 'MAINAN', '#c4569a', 1.6], pancing: [STALLS.pancing, 'PANCING IKAN', '#2f7fbe', 2.0],
  };
  // Jualan khas memakai ukuran frame jualan yang digantikannya, dan butuh juga arah bawaannya.
  const khas = SET.startsWith('khas'); // khas<nomor kota>: empat lapak sekali render, supaya lembarnya muat di GPU
  if (khas) Object.assign(TURNS, {
    eskelapa: [STALLS.eskelapa, 'ES KELAPA', '#1f7a9c', 1.5], otak: [STALLS.otak, 'OTAK-OTAK', '#1f7a9c', 1.5],
    kerupuk: [STALLS.kerupuk, 'KERUPUK IKAN', '#c4662f', 1.6], ikanbakar: [STALLS.ikanbakar, 'IKAN BAKAR', '#1f7a9c', 1.7],
    ...KHAS_STALLS,
  });
  const part = Number(SET.slice(5)) - 1;
  // Cermin terhadap bidang x, sampai ke anak-anaknya (tulisan tidak ikut terbalik).
  const mirror = o => { o.position.x *= -1; o.rotation.y *= -1; o.rotation.z *= -1; o.children.forEach(mirror); };
  (khas ? Object.entries(TURNS).filter(([type]) => KHAS[SET.slice(4)].stalls.some(([id]) => id === type)) : Object.entries(TURNS).slice(part * 4, part * 4 + 4)).forEach(([type, [make, text, color, width]]) => (khas ? [0, 1, 2, 3] : [1, 2, 3]).forEach(d => {
    let made;
    const parts = () => {
      if (made) return made;
      made = make();
      // Arah ganjil dicerminkan dulu, jadi hasilnya cermin persis dan penjual tidak terhalang.
      if (d % 2) [made.base, made.front].forEach(group => group.children.forEach(mirror));
      if (d > 1) { // papan nama di sisi belakang, di sebelah tempat penjual berdiri
        const back = new THREE.Group(), side = (d === 2 ? 1 : -1) * (width > 1.4 ? 0.65 : 0.5);
        const pool = type === 'pancing';
        sign(back, text, width, pool ? 0.42 : 0.4, side, pool ? 0.42 : 0.78, pool ? 1.66 : 0.72, color);
        back.rotation.y = Math.PI;
        made.base.add(back, made.front);
      }
      return made;
    };
    const turned = key => () => { const g = new THREE.Group(); g.add(parts()[key]); g.rotation.y = d * Math.PI / 2; scene.add(g); return g; };
    const [, , w, h, ax, ay] = FRAMES[TWIN[type] ?? type], n = w > 150 ? 3 : 2, name = d ? `${type}_d${d}` : type;
    item(name, turned('base'), [n * 19, n * 8], [w, h, ax, ay]);
    if (d < 2) item(`${name}_front`, turned('front'), null, [w, h, ax, ay]);
  }));
} else if (SET === 'builds') {
  const stall = (type, make, size) => {
    item(type, () => { const g = make().base; scene.add(g); return g; }, [size * 19, size * 8]);
    item(`${type}_front`, () => { const g = make().front; scene.add(g); return g; }, null);
  };
  stall('esteh', teaStall, 2);
  stall('gulali', candyStall, 2);
  stall('bakso', meatballStall, 3);
  item('tree0', () => { const g = roundTree(); scene.add(g); return g; }, [20, 7]);
  item('tree1', () => { const g = palmTree(); scene.add(g); return g; }, [20, 8]);
  item('beringin', () => { const g = banyan(); scene.add(g); return g; }, [36, 11]);
} else if (SET === 'rides') {
  Object.entries(RIDES).forEach(([name, [make, shadow]]) => item(name, () => { const g = make(); scene.add(g); return g; }, shadow));
} else if (SET === 'facilities') {
  Object.entries(FACILITIES).forEach(([name, make]) => item(name, () => { const g = make(); g.scale.setScalar(name === 'panggung' ? 0.9 : 0.82); scene.add(g); return g; }, [name === 'panggung' ? 70 : 42, name === 'panggung' ? 24 : 17]));
} else if (SET === 'kiosks') {
  Object.entries(KIOSKS).forEach(([name, make]) => {
    let made;
    const parts = () => (made ??= make());
    item(name, () => { const g = parts().base; scene.add(g); return g; }, [62, 26]);
    item(`${name}_front`, () => { const g = parts().front; scene.add(g); return g; }, null);
  });
} else if (SET === 'vehicles') {
  Object.entries(VEHICLES).forEach(([name, make]) => item(name, () => { const g = make(); scene.add(g); return g; }, [30, 11]));
} else if (TIER_SETS[SET]) {
  TIER_SETS[SET].forEach(t => item(t.name, () => { const g = t.make(); scene.add(g); return g; }, t.shadow ?? null, t.frame));
} else if (SET === 'ui') {
  Object.entries(UI_ICONS).forEach(([name, make]) => item(name, () => { const g = make(); scene.add(g); return g; }, null));
} else if (SET === 'bahan') {
  Object.entries({ ...BAHAN, ...bahanIcons(KHAS_ITEMS) }).forEach(([name, make]) => item(name, () => { const g = make(); g.scale.setScalar(0.8); scene.add(g); return g; }, null, [44, 44, 22, 22]));
} else if (SET === 'decor') {
  Object.entries(DECOR).forEach(([name, [make, shadow, scale]]) => item(name, () => { const g = make(); g.scale.setScalar(scale); scene.add(g); return g; }, shadow));
} else {
  const kinds = SET === 'stalls2' ? ['cilok', 'jagung', 'gelang'] : ['nasgor', 'mainan', 'pancing', 'sate', 'martabak'];
  const size = SET === 'stalls2' ? 2 : 3;
  kinds.forEach(type => {
    let made;
    const parts = () => (made ??= STALLS[type]());
    item(type, () => { const g = parts().base; scene.add(g); return g; }, [size * 19, size * 8]);
    item(`${type}_front`, () => { const g = parts().front; scene.add(g); return g; }, null);
  });
}

// ---------- tata letak lembar ----------
const SHEET_W = 720, PAD = 6;
let cx = 0, cy = 0, row = 0;
const layout = items.map(it => {
  const [, , w, h, ax, ay] = it.frame ? [0, 0, ...it.frame] : FRAMES[it.name] ?? [0, 0, 64, 64, 32, 32]; // ikon dan tahapan tidak masuk lembar peta
  if (cx + w > SHEET_W) { cx = 0; cy += row + PAD; row = 0; }
  const cell = { ...it, x: cx, y: cy, w, h, ax, ay };
  cx += w + PAD;
  row = Math.max(row, h);
  return cell;
});
const W = SHEET_W * S, H = (cy + row) * S;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.append(renderer.domElement);

// Kamera isometrik 2:1; satu piksel game = 1/PPU satuan.
const unit = 1 / PPU, halfW = (SHEET_W / 2) * unit, halfH = ((cy + row) / 2) * unit;
const camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 400);
const dir = new THREE.Vector3(Math.cos(Math.PI / 6) * Math.SQRT1_2, 0.5, Math.cos(Math.PI / 6) * Math.SQRT1_2);
camera.position.copy(dir).multiplyScalar(120);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();
const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);

// Tiap benda digeser sepanjang bidang layar sampai jangkarnya tepat di selnya.
for (const cell of layout) {
  const g = cell.build();
  // Ornamen hanya untuk bangunan beralas (punya bayangan) yang cukup lebar.
  if (THEME && !/^(penjual|wear_|walker|cast_)/.test(cell.name)) applyTheme(g, THEME, !!cell.shadow && cell.w >= 100);
  g.position.addScaledVector(right, (cell.x + cell.ax - SHEET_W / 2) * unit).addScaledVector(up, ((cy + row) / 2 - cell.y - cell.ay) * unit);
}

scene.background = new THREE.Color('#e9e7ee');
const env = new GradientEquirectTexture(256);
env.topColor.set('#ffffff'); env.bottomColor.set('#cfc4e0'); env.exponent = 1.2; env.update();
scene.environment = env;
scene.environmentIntensity = 0.92;
const sun = new THREE.DirectionalLight('#fff0d8', 1.7);
sun.position.set(-4, 12, 8);
scene.add(sun);
scene.updateMatrixWorld(true);

// Masker alfa: render biasa bentuk putih di atas hitam, dengan anti-alias.
const saved = scene.background;
scene.background = new THREE.Color('#000000');
scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, side: THREE.DoubleSide });
renderer.render(scene, camera);
window.mask = renderer.domElement.toDataURL('image/png');
scene.overrideMaterial = null;
scene.background = saved;

const tracer = new WebGLPathTracer(renderer);
tracer.tiles.set(4, 4);
tracer.bounces = 4;
tracer.filterGlossyFactor = 0.6;
tracer.renderDelay = 0;
tracer.fadeDuration = 0;
tracer.minSamples = 1;
tracer.setScene(scene, camera);
(function step() {
  for (let k = 0; k < 8; k++) tracer.renderSample();
  if (tracer.samples < SAMPLES) return setTimeout(step, 0);
  renderer.setRenderTarget(null);
  new FullScreenQuad(new DenoiseMaterial({ map: tracer.target.texture, sigma: 1.6, threshold: 0.07, kSigma: 1.0 })).render(renderer);
  window.result = { png: renderer.domElement.toDataURL('image/png'), cells: layout.map(({ name, x, y, w, h, ax, ay, shadow }) => ({ name, x, y, w, h, ax, ay, shadow })), S };
})();
