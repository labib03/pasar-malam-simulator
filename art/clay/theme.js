// Set arsitektur per kota: bentuk bangunan tetap, bahan dan warnanya diganti dan diberi ornamen khas.
// Render: python art/clay/render.py 64 <kelompok> pesisir  (hasil di art/clay/out/kota1/)
import * as THREE from 'three';
import { mat, box, cyl, torus, ball, gold, glow } from './kit.js';

const PALETTES = {
  pesisir: { roof: ['#2b7fb8', '#f4f1e6'], thatch: '#c9a35a', wood: '#b07b4f', pale: '#e6f0f2' },
  betawi: { roof: ['#2f8a5a', '#f6e7b0'], thatch: '#c4623a', wood: '#a8693f', pale: '#f6ecd2' },
  melayu: { roof: ['#9c2f45', '#f2d9a6'], thatch: '#d9a23a', wood: '#8a5233', pale: '#f4e4d0' },
  thai: { roof: ['#c4392b', '#ffd23f'], thatch: '#f07a2a', wood: '#7a3f6a', pale: '#fbeccb' },
  taipei: { roof: ['#35435e', '#d8dcea'], thatch: '#8a2f2f', wood: '#6a6f86', pale: '#e6e8f2' },
  hongkong: { roof: ['#22304f', '#ff86ad'], thatch: '#35b7c4', wood: '#4a4a6a', pale: '#e9e0f4' },
};

function recolor(root, palette) {
  const base = root.position.y, hsl = {};
  root.updateMatrixWorld(true);
  root.traverse(mesh => {
    const m = mesh.material;
    // Hanya bidang besar (dinding, atap, badan); makanan, lampu, tulisan, emas, dan kaca dibiarkan.
    if (!mesh.isMesh || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.map || m.metalness > 0 || m.emissiveIntensity > 1) return;
    const bounds = new THREE.Box3().setFromObject(mesh), size = bounds.getSize(new THREE.Vector3());
    if (Math.max(size.x, size.y, size.z) < 0.85) return;
    m.color.getHSL(hsl, THREE.SRGBColorSpace);
    const green = hsl.h > 0.19 && hsl.h < 0.45; // tanaman tetap hijau
    if (hsl.s < 0.3 || green) return;
    const high = (bounds.min.y + bounds.max.y) / 2 - base > 1.75;
    const warm = hsl.h < 0.19 || hsl.h > 0.85;
    const color = high
      ? (hsl.l > 0.75 ? palette.roof[1] : warm && hsl.h > 0.08 ? palette.thatch : palette.roof[0])
      : (hsl.l > 0.75 ? palette.pale : palette.wood);
    mesh.material = mat(color, high ? 0.7 : 0.55);
  });
}

// Ornamen kecil di sudut depan bangunan, khas tiap kota.
const ORNAMENTS = {
  pesisir(at) {
    torus(at, 0.22, 0.08, '#e4483f', 0, 0.42, 0).rotation.y = Math.PI / 4;
    torus(at, 0.22, 0.082, '#fff6e6', 0, 0.42, 0, Math.PI / 2).rotation.y = Math.PI / 4;
    cyl(at, 0.06, 0.07, 1.5, '#8a5a38', -0.55, 0.75, 0.05, 10);
    for (let k = 0; k < 4; k++) box(at, 0.62, 0.025, 0.025, '#d8cbb0', -0.28, 0.55 + k * 0.22, 0.05, 0.01);
    ball(at, 0.11, '#2b7fb8', -0.55, 1.55, 0.05);
  },
  betawi(at) { // bendera kembang kelapa
    cyl(at, 0.035, 0.035, 1.7, '#8a5a38', 0, 0.85, 0, 8);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ball(at, 0.11, ['#d8433b', '#ffd23f', '#2f9b6a', '#ff86ad'][k % 4], Math.cos(a) * 0.3, 1.7 + Math.sin(a) * 0.3, 0); }
  },
  melayu(at) { // pot bunga dan pelita
    cyl(at, 0.22, 0.16, 0.34, '#9c2f45', 0, 0.3, 0);
    for (const [x, y] of [[-0.14, 0.62], [0.14, 0.66], [0, 0.8]]) ball(at, 0.17, '#3f9e58', x, y, 0);
    cyl(at, 0.03, 0.03, 1.1, '#e8b04a', -0.5, 0.55, 0.05, 8); ball(at, 0.11, glow('#ffd66b'), -0.5, 1.18, 0.05);
  },
  thai(at) { // rumah arwah berpuncak emas
    cyl(at, 0.05, 0.06, 0.7, '#8a5233', 0, 0.35, 0, 10);
    box(at, 0.44, 0.3, 0.44, '#fbeccb', 0, 0.84, 0, 0.04);
    cyl(at, 0.02, 0.36, 0.4, gold, 0, 1.19, 0, 4).rotation.y = Math.PI / 4;
    cyl(at, 0.02, 0.03, 0.3, gold, 0, 1.52, 0, 8);
  },
  taipei(at) { // untaian lampion merah
    cyl(at, 0.04, 0.05, 1.8, '#3a3450', 0, 0.9, 0, 8);
    for (const y of [1.0, 1.4, 1.8]) { ball(at, 0.17, glow('#ff5a3a'), 0.18, y, 0).scale.y = 0.85; cyl(at, 0.08, 0.08, 0.05, gold, 0.18, y + 0.17, 0, 8); }
  },
  hongkong(at) { // papan neon tegak
    box(at, 0.1, 1.5, 0.42, '#22304f', 0, 1.0, 0, 0.03);
    for (let k = 0; k < 4; k++) box(at, 0.12, 0.22, 0.3, glow(k % 2 ? '#ff6a9a' : '#5ae0e8'), 0, 0.5 + k * 0.33, 0, 0.02);
  },
};

function ornaments(root, name) {
  const bounds = new THREE.Box3().setFromObject(root), scale = root.scale.x || 1;
  const at = new THREE.Group();
  at.position.set((bounds.max.x - root.position.x) / scale - 0.2, 0, (bounds.max.z - root.position.z) / scale - 0.2);
  root.add(at);
  ORNAMENTS[name](at);
}

export function applyTheme(root, name, building) {
  const palette = PALETTES[name];
  if (!palette) return;
  recolor(root, palette);
  if (building) ornaments(root, name);
}
