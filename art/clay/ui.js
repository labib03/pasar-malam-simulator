// Ikon HUD bergaya sama dengan sprite peta. Render: python art/clay/render.py 96 ui
import * as THREE from 'three';
import { add, box, ball, cyl, pill, torus, gold, glow, group } from './kit.js';

const FACE = Math.PI / 4; // bidang depan menghadap kamera
const make = build => () => { const g = group(0, 0, 1.15), flat = group(0, 0, 1, FACE, g); build(flat); flat.position.y = -0.62; return g; };

const star = (g, r, depth, material, y) => {
  const shape = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 5, d = k % 2 ? r * 0.5 : r;
    shape[k ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  return add(g, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4 }), material, 0, y, -depth / 2);
};
const disc = (g, r, h, color, x, y, z) => { const m = cyl(g, r, r, h, color, x, y, z); m.rotation.x = Math.PI / 2; return m; };
const wheel = (g, x) => { disc(g, 0.19, 0.16, '#3a3450', x, 0.2, 0.3); disc(g, 0.08, 0.18, '#f4eefc', x, 0.2, 0.31); };

export const UI_ICONS = {
  ui_coin: make(g => { disc(g, 0.62, 0.2, gold, 0, 0.66, 0); torus(g, 0.44, 0.055, '#e8a01c', 0, 0.66, 0.11); star(g, 0.26, 0.06, '#fff1b0', 0.66).position.z = 0.1; }),
  ui_hammer: make(g => { const tool = group(0, 0, 1, 0, g); tool.rotation.z = -0.6; tool.position.set(-0.3, 0.12, 0); cyl(tool, 0.11, 0.13, 1.1, '#c98a54', 0, 0.45, 0); box(tool, 0.9, 0.4, 0.4, '#8d93a8', 0, 1.1, 0, 0.1); }),
  ui_star: make(g => { star(g, 0.68, 0.2, gold, 0.68); }),
  ui_people: make(g => {
    for (const [x, z, s, c] of [[-0.3, -0.15, 0.85, '#3fc4b0'], [0.24, 0.12, 1, '#ff7a66']]) {
      pill(g, 0.27 * s, 0.22 * s, c, x, 0.4 * s, z); ball(g, 0.25 * s, '#f2c29a', x, 1.02 * s, z); ball(g, 0.26 * s, '#4a2f33', x, 1.09 * s, z - 0.06);
    }
  }),
  ui_basket: make(g => {
    cyl(g, 0.58, 0.44, 0.58, '#d99a55', 0, 0.32, 0); torus(g, 0.58, 0.07, '#b5743a', 0, 0.62, 0).rotation.x = Math.PI / 2;
    torus(g, 0.46, 0.06, '#b5743a', 0, 0.62, 0, Math.PI);
    ball(g, 0.2, '#e5584a', -0.24, 0.7, 0.1); ball(g, 0.22, '#7fc24a', 0.08, 0.74, -0.1); ball(g, 0.19, '#ffb02e', 0.3, 0.68, 0.14);
  }),
  ui_truck: make(g => {
    box(g, 0.82, 0.68, 0.62, '#fff1d0', -0.22, 0.66, 0, 0.1); box(g, 0.84, 0.16, 0.64, '#e4483f', -0.22, 0.66, 0, 0.04);
    box(g, 0.46, 0.54, 0.62, '#e4483f', 0.45, 0.59, 0, 0.14); box(g, 0.28, 0.22, 0.64, '#bfe6f5', 0.52, 0.68, 0, 0.05);
    wheel(g, -0.36); wheel(g, 0.42);
  }),
  ui_manage: make(g => {
    box(g, 0.94, 1.18, 0.14, '#b5743a', 0, 0.62, 0, 0.1); box(g, 0.76, 0.96, 0.08, '#fff6e2', 0, 0.58, 0.09, 0.03);
    box(g, 0.4, 0.18, 0.16, gold, 0, 1.2, 0.08, 0.06);
    for (const y of [0.84, 0.58, 0.32]) { ball(g, 0.065, '#1e8a72', -0.24, y, 0.15); box(g, 0.34, 0.08, 0.04, '#8a7a9a', 0.08, y, 0.15, 0.03); }
  }),
  ui_calendar: make(g => {
    box(g, 1.1, 1.0, 0.24, '#fff6e2', 0, 0.56, 0, 0.12); box(g, 1.12, 0.3, 0.27, '#e4483f', 0, 0.95, 0, 0.09);
    for (const x of [-0.3, 0.3]) pill(g, 0.065, 0.2, '#4a4458', x, 1.13, 0.05);
    for (const [x, y, c] of [[-0.28, 0.6, '#8a7a9a'], [0, 0.6, '#8a7a9a'], [0.28, 0.6, '#ffb02e'], [-0.28, 0.32, '#8a7a9a'], [0, 0.32, '#8a7a9a']]) box(g, 0.17, 0.17, 0.05, c, x, y, 0.13, 0.04);
  }),
  ui_city: make(g => {
    const roof = (x, y, w, c) => { const m = cyl(g, 0, w * 0.75, 0.34, c, x, y, 0, 4); m.rotation.y = Math.PI / 4; };
    box(g, 0.5, 0.9, 0.44, '#eef4ff', -0.3, 0.45, -0.08, 0.06); roof(-0.3, 1.06, 0.55, '#4f8fd8');
    box(g, 0.56, 0.52, 0.48, '#fff1d0', 0.26, 0.26, 0.16, 0.06); roof(0.26, 0.68, 0.62, '#e4483f');
    for (const [x, y, z] of [[-0.3, 0.68, 0.16], [-0.3, 0.38, 0.16], [0.26, 0.22, 0.41]]) box(g, 0.16, 0.18, 0.04, '#ffd23f', x, y, z, 0.02);
  }),
  ui_chart: make(g => {
    box(g, 1.22, 0.14, 0.4, '#b5743a', 0, 0.07, 0, 0.05);
    for (const [x, h, c] of [[-0.38, 0.45, '#3fc4b0'], [0, 0.75, '#ffb02e'], [0.38, 1.08, '#e4483f']]) box(g, 0.28, h, 0.28, c, x, 0.12 + h / 2, 0, 0.08);
  }),
  ui_lantern: make(g => {
    ball(g, 0.5, glow('#ff6a4a'), 0, 0.66, 0).scale.set(1.1, 0.95, 1.1);
    for (const y of [1.14, 0.18]) cyl(g, 0.24, 0.24, 0.14, gold, 0, y, 0);
    torus(g, 0.1, 0.035, gold, 0, 1.32, 0); pill(g, 0.05, 0.14, gold, 0, -0.02, 0);
  }),
  ui_broom: make(g => {
    const tilt = group(0, 0, 1, 0, g); tilt.rotation.z = -0.55; tilt.position.set(-0.16, 0.14, 0);
    cyl(tilt, 0.055, 0.055, 1.0, '#b5743a', 0, 0.9, 0); box(tilt, 0.34, 0.14, 0.22, '#e4483f', 0, 0.42, 0, 0.05);
    cyl(tilt, 0.15, 0.36, 0.42, '#f0c95a', 0, 0.16, 0, 8);
  }),
  ui_bolt: make(g => {
    const shape = new THREE.Shape();
    [[0.12, 0.66], [-0.42, -0.08], [-0.04, -0.08], [-0.16, -0.66], [0.42, 0.12], [0.04, 0.12]].forEach(([x, y], k) => shape[k ? 'lineTo' : 'moveTo'](x, y));
    add(g, new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4 }), gold, 0, 0.68, -0.1);
  }),
  ui_permit: make(g => {
    box(g, 0.82, 1.02, 0.12, '#fff6e2', 0, 0.64, 0, 0.05);
    for (const y of [1.18, 0.12]) { const m = cyl(g, 0.11, 0.11, 0.98, '#e8c48c', 0, y, 0.02); m.rotation.z = Math.PI / 2; }
    for (const y of [0.92, 0.74, 0.56]) box(g, 0.5, 0.07, 0.04, '#8a7a9a', 0, y, 0.08, 0.02);
    disc(g, 0.15, 0.1, '#e4483f', 0.18, 0.36, 0.09);
  }),
};
