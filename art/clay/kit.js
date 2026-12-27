// Alat bentuk dan karakter untuk sprite 3D bergaya mainan. Dipakai art/clay/scene.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const scene = new THREE.Scene();
// ---------- bahan dan bentuk dasar ----------
export const cache = {};
export const mat = (color, rough = 0.48) => (cache[color + rough] ??= new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));
export const gold = new THREE.MeshStandardMaterial({ color: '#ffc83d', roughness: 0.3, metalness: 0.55 });
export const glass = new THREE.MeshPhysicalMaterial({ color: '#eefcff', roughness: 0.06, transmission: 1, ior: 1.35, thickness: 0.1, transparent: true });
export const glow = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, roughness: 0.5 });
export function add(g, geo, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, color.isMaterial ? color : mat(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
export const box = (g, w, h, d, c, x, y, z, r = 0.1) => add(g, new RoundedBoxGeometry(w, h, d, 4, Math.max(0.005, Math.min(r, w / 2.05, h / 2.05, d / 2.05))), c, x, y, z);
export const ball = (g, r, c, x, y, z) => add(g, new THREE.SphereGeometry(r, 32, 24), c, x, y, z);
export const cyl = (g, rt, rb, h, c, x, y, z, seg = 36) => add(g, new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z);
export const pill = (g, r, len, c, x, y, z) => add(g, new THREE.CapsuleGeometry(r, len, 8, 20), c, x, y, z);
export const torus = (g, r, t, c, x, y, z, arc = Math.PI * 2) => add(g, new THREE.TorusGeometry(r, t, 14, 72, arc), c, x, y, z);
// Piringan/silinder dengan tepi membulat, seperti tanah liat.
export function puck(g, r, h, c, x, y, z, bevel = 0.08) {
  const b = Math.min(bevel, h / 2 - 0.001);
  const pts = [[0, 0], [r - b, 0]];
  for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + (k / 6) * Math.PI / 2; pts.push([r - b + Math.cos(a) * b, b + Math.sin(a) * b]); }
  for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; pts.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b]); }
  pts.push([0, h]);
  return add(g, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 56), c, x, y, z);
}
export const group = (x, z, s = 1, ry = 0, parent = scene) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = ry; parent.add(g); return g; };
export const tube = (g, points, r, c) => add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 60, r, 10), c);

export function sign(g, text, w, h, x, y, z, bg, fg = '#fff8e8') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round(512 * h / w);
  const x2 = c.getContext('2d');
  x2.fillStyle = bg; x2.fillRect(0, 0, c.width, c.height);
  x2.fillStyle = fg; x2.textAlign = 'center'; x2.textBaseline = 'middle';
  x2.font = `900 ${c.height * 0.62}px "Arial Rounded MT Bold", Arial`;
  x2.fillText(text, c.width / 2, c.height * 0.54, c.width * 0.9);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  box(g, w + 0.12, h + 0.12, 0.1, bg, x, y, z, 0.05);
  add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), x, y, z + 0.056);
}

// Atap kain melengkung bergaris, dengan rumbai setengah lingkaran di tepi depan.
export function canopy(g, w, d, y, a, b, n = 7) {
  const sw = w / n, arc = new THREE.Shape(), rise = 0.42, t = 0.12, hd = d / 2;
  arc.moveTo(-hd, 0); arc.quadraticCurveTo(0, rise * 2, hd, 0);
  arc.lineTo(hd, -t); arc.quadraticCurveTo(0, rise * 2 - t * 2, -hd, -t); arc.closePath();
  const geo = new THREE.ExtrudeGeometry(arc, { depth: sw - 0.02, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 24 });
  for (let k = 0; k < n; k++) {
    const c = k % 2 ? b : a, x = -w / 2 + k * sw;
    add(g, geo, c, x + 0.01, y, 0).rotation.y = Math.PI / 2;
    for (const side of [1, -1]) {
      const lip = add(g, new THREE.CylinderGeometry(sw / 2 - 0.008, sw / 2 - 0.008, 0.07, 32, 1, false, Math.PI * 1.5, Math.PI), c, x + sw / 2, y - t + 0.02, side * (hd - 0.01));
      lip.rotation.x = Math.PI / 2;
    }
  }
}

// ---------- karakter ----------
export const skinMat = c => mat(c, 0.55);
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Cangkang di sekeliling kepala. edge(n) > 0 berarti tertutup; sisanya ditarik masuk ke dalam kepala,
// sehingga garis rambut/kerudung membulat halus tanpa tepi terpotong.
export function shell(g, color, R, sx, sy, sz, edge, rough = 0.5) {
  const geo = new THREE.SphereGeometry(1, 160, 120), pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const r = R * (0.86 + 0.24 * smooth(-0.07, 0.06, edge(v)));
    pos.setXYZ(i, v.x * r * sx, v.y * r * sy, v.z * r * sz);
  }
  geo.computeVertexNormals();
  return add(g, geo, mat(color, rough));
}
// Menaruh benda tepat di permukaan kepala, menghadap keluar.
export function onHead(head, mesh, R, yaw, pitch, lift = 0) {
  const n = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  mesh.position.set(n.x * 1.05 * (R + lift), n.y * (R + lift), n.z * 0.98 * (R + lift));
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(n, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
  head.add(mesh);
  return mesh;
}
export const flat = (geo, color, rough) => new THREE.Mesh(geo, color.isMaterial ? color : mat(color, rough));
export function limb(g, points, r, color) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  add(g, new THREE.TubeGeometry(curve, 24, r, 16), color);
  for (const p of [points[0], points.at(-1)]) ball(g, r, color, ...p);
}
export const lathe = (pts, seg = 48) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(40), seg);

// Benda di tangan kiri; ikut bergerak bersama orangnya.
function carried(g, item, tint, [x, y, z]) {
  const stick = (top, r = 0.025, color = '#8a5233') => limb(g, [[x, y - 0.05, z], top], r, color);
  if (item === 'umbrella') {
    stick([x * 0.3, 2.3, 0.05], 0.03);
    const dome = add(g, new THREE.SphereGeometry(0.82, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), tint, x * 0.3, 2.12, 0.05);
    dome.scale.y = 0.5;
    dome.material = mat(tint).clone();
    dome.material.side = THREE.DoubleSide;
    ball(g, 0.06, gold, x * 0.3, 2.54, 0.05);
  } else if (item === 'fan') {
    stick([x, y + 0.2, z + 0.06]);
    cyl(g, 0.2, 0.2, 0.04, tint, x, y + 0.38, z + 0.08).rotation.x = Math.PI / 2;
  } else if (item === 'balloon') {
    stick([x * 1.9, 2.2, 0], 0.01, '#8a86a0');
    ball(g, 0.3, tint, x * 1.9, 2.52, 0).scale.y = 1.2;
  } else if (item === 'flag') {
    stick([x * 1.5, 1.75, z + 0.1]);
    box(g, 0.44, 0.15, 0.03, '#e4303a', x * 1.5 - 0.22, 1.72, z + 0.1, 0.01);
    box(g, 0.44, 0.15, 0.03, '#ffffff', x * 1.5 - 0.22, 1.57, z + 0.1, 0.01);
  } else if (item === 'candy') {
    stick([x, y + 0.34, z + 0.08], 0.018, '#e8c48c');
    for (const [dx, dy, r] of [[0, 0.46, 0.17], [0.11, 0.4, 0.12], [-0.11, 0.41, 0.12], [0, 0.6, 0.12]]) ball(g, r, '#ff9ac4', x + dx, y + dy, z + 0.08);
  } else { // gelas es
    cyl(g, 0.11, 0.085, 0.24, '#f6a94a', x, y + 0.09, z + 0.05);
    cyl(g, 0.018, 0.018, 0.24, '#ff5c66', x + 0.04, y + 0.3, z + 0.05).rotation.z = -0.25;
  }
}

export function character(parent, o) {
  const g = new THREE.Group();
  parent.add(g);
  const swing = o.step === undefined ? 0 : [1, 0, -1, 0][o.step], passing = o.step !== undefined && o.step % 2 === 1;
  g.position.y = passing ? 0.06 : 0;
  const tall = o.tall, legH = tall ? 0.62 : 0.34, torsoH = tall ? 0.72 : 0.56, R = tall ? 0.4 : 0.52;
  const w = o.wide ?? 1, hipY = 0.13 + legH, shoulderY = hipY + torsoH * 0.8, skin = o.skin ?? '#ffcba0';
  const pants = o.pants ?? '#4d5a94';
  // kaki dan sepatu
  for (const s of o.noLegs ? [] : [-1, 1]) {
    const stride = -s * swing * 0.26, lift = passing && (o.step === 1) === (s < 0) ? 0.14 : 0;
    limb(g, [[s * 0.14 * w, hipY + 0.04, 0], [s * 0.15 * w, 0.17 + lift, stride]], tall ? 0.1 : 0.11, o.dress ? skin : pants);
    const shoe = ball(g, 0.14, o.shoes ?? '#6a3f3c', s * 0.155 * w, 0.095 + lift, stride + 0.05);
    shoe.scale.set(0.95, 0.68, 1.35);
  }
  // badan
  const torso = add(g, lathe(o.dress
    ? [[0, -0.2], [0.4, -0.2], [0.39, -0.08], [0.27, torsoH * 0.35], [0.25, torsoH * 0.6], [0.24, torsoH * 0.84], [0.15, torsoH * 0.98], [0, torsoH]]
    : [[0, -0.03], [0.24, -0.01], [0.28, 0.1], [0.27, torsoH * 0.45], [0.29, torsoH * 0.68], [0.23, torsoH * 0.9], [0.11, torsoH], [0, torsoH]]), o.shirt, 0, hipY - 0.02, 0);
  torso.scale.set(w, 1, 0.82 * w);
  if (!o.dress) { const hips = add(g, lathe([[0, -0.1], [0.2, -0.08], [0.255, 0.04], [0.25, 0.14], [0, 0.15]]), pants, 0, hipY - 0.03, 0); hips.scale.set(1.02 * w, 1, 0.84 * w); }
  torus(g, 0.11, 0.028, o.collar ?? '#fff6e6', 0, hipY + torsoH - 0.03, 0.01).rotation.x = Math.PI / 2;
  if (o.apron) {
    const apron = add(g, new THREE.CylinderGeometry(0.285, 0.31, torsoH * 0.72, 32, 1, true, -0.85, 1.7), o.apron, 0, hipY + torsoH * 0.28, 0);
    apron.material = mat(o.apron).clone(); apron.material.side = THREE.DoubleSide; apron.scale.set(1.04 * w, 1, 0.89 * w);
    torus(g, 0.28 * w, 0.025, o.apron, 0, hipY + torsoH * 0.62, 0).rotation.x = Math.PI / 2;
  }
  // lengan: lengan baju lalu kulit, ujungnya tangan dengan jempol
  for (const s of [-1, 1]) {
    const up = o.wave && s > 0, hold = o.hold && s < 0;
    const a = [s * 0.25 * w, shoulderY, 0];
    const elbow = up ? [s * 0.52 * w, shoulderY + 0.02, 0.04] : hold ? [s * 0.38 * w, shoulderY - 0.22, 0.14] : [s * 0.37 * w, shoulderY - (tall ? 0.3 : 0.2), 0.01];
    const hand = up ? [s * 0.62 * w, shoulderY + (tall ? 0.34 : 0.27), 0.08] : hold ? [s * 0.3 * w, shoulderY - 0.17, 0.4] : [s * 0.41 * w, shoulderY - (tall ? 0.58 : 0.4), 0.07 + s * swing * 0.26];
    if (!up && !hold) elbow[2] += s * swing * 0.12;
    if (o.grip) { // kedua tangan menggenggam sesuatu di depan badan
      const [gx, gy, gz] = o.grip;
      elbow.splice(0, 3, s * 0.37 * w, (shoulderY + gy) / 2 - 0.1, gz * 0.42);
      hand.splice(0, 3, s * gx, gy, gz);
    }
    limb(g, [a, elbow], 0.092, o.shirt);
    limb(g, [elbow, hand], 0.062, o.long ? o.shirt : skin);
    ball(g, 0.09, skinMat(skin), ...hand).scale.set(0.95, 1.08, 0.85);
    ball(g, 0.038, skinMat(skin), hand[0] - s * 0.07, hand[1] + (up ? -0.02 : 0.02), hand[2] + 0.04);
    if (hold) carried(g, o.carry, o.tint ?? '#e4483f', hand);
  }
  if (o.bag) { box(g, 0.3, 0.27, 0.16, o.bag, 0.4 * w, hipY + 0.06, -0.04, 0.08); limb(g, [[0.4 * w, hipY + 0.17, -0.04], [0.27 * w, shoulderY, 0.1], [0.08, shoulderY + 0.1, 0.02]], 0.025, o.bag); }
  cyl(g, 0.1, 0.11, 0.14, skinMat(skin), 0, hipY + torsoH + 0.02, 0);

  // kepala
  const head = new THREE.Group();
  head.position.set(0, hipY + torsoH + R * 0.86, 0.01);
  head.rotation.set(-0.24, 0, o.tilt ?? (o.wave ? 0.07 : 0));
  g.add(head);
  g.updateMatrixWorld(true);
  ball(head, R, skinMat(skin), 0, 0, 0).scale.set(1.05, 1, 0.98);
  for (const s of [-1, 1]) {
    if (!o.hijab) { ball(head, R * 0.19, skinMat(skin), s * R * 1.04, -R * 0.08, 0).scale.set(0.55, 1, 0.8); }
    onHead(head, flat(new THREE.SphereGeometry(R * 0.125, 28, 20), '#2b1b2e', 0.18), R, s * 0.37, -0.07, -R * 0.04).scale.set(0.92, 1.2, 0.55);
    onHead(head, flat(new THREE.SphereGeometry(R * 0.043, 12, 10), glow('#ffffff')), R, s * 0.37 + 0.06, -0.005, R * 0.04);
    onHead(head, flat(new THREE.TorusGeometry(R * 0.11, R * 0.02, 8, 20, Math.PI * 0.55), o.brow ?? '#6b463c'), R, s * 0.37, 0.14, R * 0.012).rotateZ(Math.PI * 0.225);
    onHead(head, flat(new THREE.CircleGeometry(R * 0.125, 32), '#ff9d92', 0.8), R, s * 0.66, -0.27, 0.006).scale.set(1.2, 0.72, 1);
    if (o.glasses) onHead(head, flat(new THREE.TorusGeometry(R * 0.2, R * 0.013, 8, 40), '#c99a3a'), R, s * 0.37, -0.07, R * 0.09);
    if (o.shades) onHead(head, flat(new RoundedBoxGeometry(R * 0.36, R * 0.22, R * 0.08, 3, R * 0.03), '#241c33', 0.15), R, s * 0.36, -0.06, R * 0.06);
  }
  onHead(head, flat(new THREE.SphereGeometry(R * 0.055, 16, 12), skinMat('#f5b48c')), R, 0, -0.18, 0).scale.z = 0.7;
  const mouth = flat(new THREE.TorusGeometry(R * 0.13, R * 0.028, 10, 24, Math.PI * 0.85), '#a8434f');
  onHead(head, mouth, R, 0, -0.37, R * 0.006).rotateZ(Math.PI + Math.PI * 0.075);
  if (o.mustache) for (const s of [-1, 1]) onHead(head, flat(new THREE.CapsuleGeometry(R * 0.035, R * 0.12, 6, 10), o.mustache), R, s * 0.12, -0.25, R * 0.02).rotateZ(Math.PI / 2 + s * 0.25);

  if (o.hijab) {
    // lubang wajah berbentuk oval
    shell(head, o.hijab, R * 1.03, 1.05, 1.02, 1.02, n => (n.z < 0.3 ? 1 : Math.hypot(n.x / 0.8, (n.y + 0.08) / 0.78) - 1), 0.7);
    const drape = add(g, lathe([[0.47 * w, 0], [0.43 * w, 0.14], [0.3, 0.3], [0.2, 0.42]]), mat(o.hijab, 0.7).clone(), 0, shoulderY - 0.2, -0.01);
    drape.material.side = THREE.DoubleSide;
    drape.scale.z = 0.84;
  } else if (o.hair) {
    const style = o.style ?? 'short';
    shell(head, o.hair, R, 1.06, 1.01, 1.01, n => {
      const az = Math.abs(Math.atan2(n.x, n.z));
      const front = style === 'fringe' ? 0.42 - 0.05 * Math.cos(n.x * 14) : style === 'parted' ? 0.54 - n.x * 0.26 : 0.6 - 0.1 * Math.abs(n.x);
      const low = style === 'long' || style === 'bob' ? -0.62 : -0.34;
      const limit = front + (low - front) * smooth(0.55, 1.75, az);
      return n.y - limit;
    });
    if (style === 'long') { const back = add(head, lathe([[0, -R * 1.5], [R * 0.72, -R * 1.4], [R * 0.9, -R * 0.7], [R * 0.95, 0]]), o.hair, 0, 0, -R * 0.52); back.scale.z = 0.42; }
    if (o.bun) ball(head, R * 0.42, o.hair, 0, R * 1.1, -R * 0.22);
    if (o.tails) for (const s of [-1, 1]) { ball(head, R * 0.34, o.hair, s * R * 1.16, R * 0.05, -R * 0.2).scale.y = 1.2; torus(head, R * 0.14, R * 0.06, '#ff6b81', s * R * 1.02, R * 0.3, -R * 0.18).rotation.set(Math.PI / 2, s * 0.6, 0); }
  }
  if (o.cap) {
    shell(head, o.cap, R * 1.07, 1.06, 1.02, 1.02, n => n.y - (0.52 + n.z * 0.1));
    const brim = add(head, new THREE.CylinderGeometry(R * 0.62, R * 0.62, R * 0.09, 40, 1, false, -Math.PI / 2, Math.PI), o.cap, 0, R * 0.62, R * 0.72);
    brim.rotation.x = 0.12;
    ball(head, R * 0.08, o.cap, 0, R * 1.13, 0);
  }
  if (o.straw) { // topi anyaman
    puck(head, R * 1.5, R * 0.1, '#f0c95a', 0, R * 0.62, 0, R * 0.04);
    puck(head, R * 0.82, R * 0.5, '#f0c95a', 0, R * 0.66, 0, R * 0.2);
    torus(head, R * 0.82, R * 0.07, '#e4483f', 0, R * 0.8, 0).rotation.x = Math.PI / 2;
  }
  if (o.bando) for (const s of [-1, 1]) { ball(head, R * 0.3, glow(o.bando), s * R * 0.62, R * 1.12, 0); torus(head, R * 0.98, R * 0.03, o.bando, 0, R * 0.1, 0, Math.PI); }
  if (o.peci) puck(head, R * 0.76, R * 0.56, o.peci, 0, R * 0.74, -R * 0.05, R * 0.14).rotation.x = -0.1;
  return g;
}

