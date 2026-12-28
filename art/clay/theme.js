// Set arsitektur per kota: bentuk bangunan tetap, bahan dan warnanya diganti dan diberi ornamen khas.
// Render: python art/clay/render.py 64 <kelompok> pesisir  (hasil di art/clay/out/kota1/)
import * as THREE from 'three';
import { mat, box, cyl, torus, ball } from './kit.js';

const PALETTES = {
  pesisir: { roof: ['#2b7fb8', '#f4f1e6'], thatch: '#c9a35a', wood: '#b07b4f', pale: '#e6f0f2' },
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

// Pelampung dan tiang jaring di sudut depan bangunan.
function ornaments(root) {
  const bounds = new THREE.Box3().setFromObject(root), scale = root.scale.x || 1;
  const x = (bounds.max.x - root.position.x) / scale, z = (bounds.max.z - root.position.z) / scale;
  const at = new THREE.Group();
  at.position.set(x - 0.2, 0, z - 0.2);
  root.add(at);
  torus(at, 0.22, 0.08, '#e4483f', 0, 0.42, 0).rotation.y = Math.PI / 4;
  torus(at, 0.22, 0.082, '#fff6e6', 0, 0.42, 0, Math.PI / 2).rotation.y = Math.PI / 4;
  cyl(at, 0.06, 0.07, 1.5, '#8a5a38', -0.55, 0.75, 0.05, 10);
  for (let k = 0; k < 4; k++) box(at, 0.62, 0.025, 0.025, '#d8cbb0', -0.28, 0.55 + k * 0.22, 0.05, 0.01);
  ball(at, 0.11, '#2b7fb8', -0.55, 1.55, 0.05);
}

export function applyTheme(root, name, building) {
  const palette = PALETTES[name];
  if (!palette) return;
  recolor(root, palette);
  if (building) ornaments(root);
}
