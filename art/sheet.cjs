// Menyusun semua aset jadi satu lembar SVG + frames.json.
// Alur: `npm run art` (sheet.cjs -> sheet-N.svg, render.py -> PNG skala 2, pack.cjs -> src/assets/frames.js).
// 1 satuan SVG = 1 satuan dunia game.
// Gaya: bentuk melengkung, gradasi lembut (cahaya dari kiri atas), garis tepi berwarna (bukan hitam).
const fs = require('fs');
const INK = '#3b2a3f', CREAM = '#fff1d0', WOOD = '#b8794a', BAMBOO = '#d9a94e', GOLD = '#ffc94d', RED = '#d9483b';

const mix = (hex, to, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - p) +
  parseInt(to.slice(i, i + 2), 16) * p).toString(16).padStart(2, '0')).join('');
const light = (c, p = 0.3) => mix(c, '#fff8e6', p);
const dark = (c, p = 0.3) => mix(c, '#2e1a47', p); // bayangan keunguan, bukan abu-abu

const grads = new Map();
function grad(c) {
  if (!grads.has(c)) {
    grads.set(c, `<linearGradient id="g${grads.size}" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="${light(c, 0.28)}"/>` +
      `<stop offset="0.55" stop-color="${c}"/><stop offset="1" stop-color="${dark(c, 0.22)}"/></linearGradient>`);
  }
  return `url(#g${[...grads.keys()].indexOf(c)})`;
}

const attrs = o => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');
// Bentuk bervolume: isi gradasi, garis tepi versi gelap dari warnanya.
const P = (d, c, o = {}) => `<path ${attrs({ d, fill: grad(c), stroke: dark(c, 0.45), 'stroke-width': 1.1, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...o })}/>`;
const E = (x, y, rx, ry, c, o = {}) => `<ellipse ${attrs({ cx: x, cy: y, rx, ry, fill: grad(c), stroke: dark(c, 0.45), 'stroke-width': 1.1, ...o })}/>`;
const R = (x, y, w, h, c, r = 3, o = {}) => `<rect ${attrs({ x, y, width: w, height: h, rx: r, fill: grad(c), stroke: dark(c, 0.45), 'stroke-width': 1.1, ...o })}/>`;
// Detail datar tanpa garis tepi.
const F = (d, c, opacity = 1) => `<path d="${d}" fill="${c}" fill-opacity="${opacity}" stroke="none"/>`;
const O = (x, y, rx, ry, c, opacity = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" fill-opacity="${opacity}" stroke="none"/>`;
const L = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const T = (x, y, size, value, c = CREAM) =>
  `<text x="${x}" y="${y}" font-family="Arial" font-weight="bold" font-size="${size}" text-anchor="middle" fill="${c}">${String(value).replace(/&/g, '&amp;')}</text>`;
const shadow = (x, y, rx, ry) => O(x, y, rx, ry, '#2e1a47', 0.14) + O(x, y, rx * 0.72, ry * 0.72, '#2e1a47', 0.14);
const at = (x, y, body, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${[body].flat(9).join('')}</g>`;

// Penyusunan rak: frame = [x, y, lebar, tinggi, jangkarX, jangkarY].
const SHEET_W = 2000, PAGE_H = 2000, frames = {}, pages = [{ out: [], height: 0 }];
let cx = 0, cy = 0, rowH = 0;
function add(name, w, h, ax, ay, body) {
  if (cx + w > SHEET_W) { cx = 0; cy += rowH + 4; rowH = 0; }
  // Lembar penuh: lanjut di lembar berikutnya supaya tidak melewati batas tekstur perangkat.
  if (cy + h > PAGE_H) { cx = 0; cy = 0; rowH = 0; pages.push({ out: [], height: 0 }); }
  const page = pages[pages.length - 1];
  page.height = Math.max(page.height, cy + h);
  frames[name] = [cx, cy, w, h, ax, ay, pages.length - 1];
  page.out.push(`<g transform="translate(${cx} ${cy})">${[body].flat(9).join('')}</g>`);
  cx += w + 4;
  rowH = Math.max(rowH, h);
}

// Kotak isometrik bersudut lunak: (x, y) sudut depan bawah, w setengah lebar, h tinggi.
function box(x, y, w, h, top, side) {
  const d = w / 2;
  return [
    P(`M${x - w} ${y - d - h} L${x} ${y - h} L${x} ${y - 3} Q${x} ${y} ${x - 4} ${y - 2} L${x - w + 3} ${y - d - 1} Q${x - w} ${y - d - 2} ${x - w} ${y - d - 5} Z`, side),
    P(`M${x} ${y - h} L${x + w} ${y - d - h} L${x + w} ${y - d - 5} Q${x + w} ${y - d - 2} ${x + w - 3} ${y - d - 1} L${x + 4} ${y - 2} Q${x} ${y} ${x} ${y - 3} Z`, dark(side, 0.24)),
    P(`M${x} ${y - h} L${x + w} ${y - d - h} L${x} ${y - 2 * d - h} L${x - w} ${y - d - h} Z`, top, { 'stroke-width': 1.4 }),
    L(`M${x - w + 3} ${y - d - h + 1.5} L${x} ${y - h + 1.5} L${x + w - 3} ${y - d - h + 1.5}`, light(top, 0.5), 1.4),
  ];
}
// Roda kayu gerobak, tampak miring.
const cartWheel = (x, y) => [E(x, y, 9, 13, '#6b4a3a'), E(x, y, 5.5, 8.5, '#d8b27c'),
  L(`M${x} ${y - 8} L${x} ${y + 8} M${x - 5} ${y} L${x + 5} ${y} M${x - 3.5} ${y - 5} L${x + 3.5} ${y + 5} M${x + 3.5} ${y - 5} L${x - 3.5} ${y + 5}`, '#6b4a3a', 1.2),
  E(x, y, 1.8, 2.4, GOLD)];
const bambooPole = (x, y0, y1) => [L(`M${x} ${y0} L${x} ${y1}`, dark(BAMBOO, 0.4), 6), L(`M${x} ${y0} L${x} ${y1}`, BAMBOO, 4),
  L(`M${x - 1} ${y0} L${x - 1} ${y1}`, light(BAMBOO, 0.45), 1),
  [0.3, 0.65].map(k => L(`M${x - 3} ${y0 + (y1 - y0) * k} h6`, dark(BAMBOO, 0.45), 1.4))];
// Tirai bergelombang (lengkung-lengkung) di bawah tepi atap.
function scallops(x0, y0, x1, y1, n, a, b, drop = 8) {
  return Array.from({ length: n }, (_, k) => {
    const px = x0 + (x1 - x0) * k / n, py = y0 + (y1 - y0) * k / n, qx = x0 + (x1 - x0) * (k + 1) / n, qy = y0 + (y1 - y0) * (k + 1) / n;
    return P(`M${px} ${py} Q${(px + qx) / 2} ${(py + qy) / 2 + drop * 1.7} ${qx} ${qy} Z`, k % 2 ? b : a);
  });
}
// Payung / atap kerucut kain yang menggembung.
function canopy(x, y, w, h, a, b = CREAM, n = 8) {
  const d = w * 0.34, top = y - h;
  const rim = k => { const t = Math.PI - (Math.PI * k) / n; return [x + Math.cos(t) * w, y + Math.sin(t) * d]; };
  return [
    E(x, y, w, d, dark(a, 0.35)),
    Array.from({ length: n }, (_, k) => {
      const p = rim(k), q = rim(k + 1);
      return P(`M${x} ${top} C${x + (p[0] - x) * 0.55} ${top + h * 0.05} ${p[0]} ${y - h * 0.45} ${p[0]} ${p[1]} ` +
        `Q${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2 + 7} ${q[0]} ${q[1]} C${q[0]} ${y - h * 0.45} ${x + (q[0] - x) * 0.55} ${top + h * 0.05} ${x} ${top} Z`, k % 2 ? b : a);
    }),
    F(`M${x - w * 0.62} ${y - h * 0.35} Q${x - w * 0.4} ${top + 6} ${x - 5} ${top + 4} Q${x - w * 0.35} ${y - h * 0.45} ${x - w * 0.62} ${y - h * 0.35} Z`, '#ffffff', 0.3),
    E(x, top - 2, 4.5, 4.5, GOLD),
  ];
}
// Atap kain pelana yang melendut (tenda kaki lima).
function tarp(x, y, w, a, b = CREAM) {
  const n = 6, parts = [];
  for (let k = 0; k < n; k++) {
    const x0 = x - w + (2 * w * k) / n, x1 = x - w + (2 * w * (k + 1)) / n;
    const sag = v => Math.sin(((v - x + w) / (2 * w)) * Math.PI) * 7;
    parts.push(P(`M${x0 + 8} ${y - 26 + sag(x0)} L${x1 + 8} ${y - 26 + sag(x1)} L${x1} ${y + sag(x1)} L${x0} ${y + sag(x0)} Z`, k % 2 ? b : a));
    parts.push(scallops(x0, y + sag(x0), x1, y + sag(x1), 1, k % 2 ? b : a, a, 6));
  }
  return [parts, L(`M${x - w + 8} ${y - 26} Q${x + 8} ${y - 12} ${x + w + 8} ${y - 26}`, dark(a, 0.3), 3)];
}
const plank = (x, y, label, c) => {
  const w = label.length * 6.8 + 16;
  return [P(`M${x - w / 2} ${y + 2} Q${x} ${y - 2} ${x + w / 2} ${y + 1} L${x + w / 2 - 2} ${y + 15} Q${x} ${y + 18} ${x - w / 2 + 2} ${y + 14} Z`, c),
    T(x, y + 11.8, 10, label), O(x - w / 2 + 5, y + 8, 1.3, 1.3, GOLD), O(x + w / 2 - 5, y + 8, 1.3, 1.3, GOLD)];
};

// ---------- orang: gaya chibi, kepala besar, kaki di (0,0) ----------
// step 0..3: kontak kiri, lewat, kontak kanan, lewat. arm: 1 = tangan terangkat (melayani).
function person({ shirt, pants = '#4a4e85', skin = '#f4c197', hair = '#4a2f2a', hat, hijab, legs = true, arm = 0, step = null, dress }) {
  const stride = step === null ? 0 : [1, 0, -1, 0][step], bob = step !== null && step % 2 ? -1.6 : 0;
  const leg = (x, lift, s) => [P(`M${x - 3.2} -13 L${x + 3.2} -13 L${x + 3 + s} ${-3 - lift} L${x - 3 + s} ${-3 - lift} Z`, pants),
    E(x + s + 0.8, -2.4 - lift, 4.2, 2.8, '#5b3a35')];
  const limb = (x, swing) => [L(`M${x} -27 Q${x + (x < 0 ? -3.5 : 3.5)} -22 ${x + (x < 0 ? -3 : 3) + swing} -16`, dark(shirt, 0.45), 6.4),
    L(`M${x} -27 Q${x + (x < 0 ? -3.5 : 3.5)} -22 ${x + (x < 0 ? -3 : 3) + swing} -16`, shirt, 4.6), E(x + (x < 0 ? -3 : 3) + swing, -14.8, 2.7, 2.7, skin)];
  const body = [
    limb(-7, stride * 3),
    arm ? [L('M7 -27 Q14 -28 16 -38', dark(shirt, 0.45), 6.4), L('M7 -27 Q14 -28 16 -38', shirt, 4.6), E(16.5, -40, 3, 3, skin)] : limb(7, -stride * 3),
    dress ? P('M-7 -30 Q0 -33 7 -30 Q10 -18 11 -8 Q0 -4 -11 -8 Q-10 -18 -7 -30 Z', shirt)
      : P('M-8 -29 Q0 -34 8 -29 Q10 -20 8.5 -12 Q0 -8 -8.5 -12 Q-10 -20 -8 -29 Z', shirt),
    F('M-6 -28 Q-3 -31 1 -30 Q-4 -24 -5 -16 Q-8 -22 -6 -28 Z', '#ffffff', 0.22),
    hijab ? P('M-13.5 -36 C-15 -62 15 -62 13.5 -36 C13 -28 10 -23 7 -21 Q0 -27 -7 -21 C-10 -23 -13 -28 -13.5 -36 Z', hijab) : [],
    E(0, -41, hijab ? 9.2 : 11.2, hijab ? 10 : 10.6, skin),
    hijab ? L('M-8 -47 Q0 -53 8 -47', light(hijab, 0.35), 2.4)
      : [P('M-12 -40 C-14 -57 12 -60 12.3 -42 Q10 -47 6 -48.5 Q4 -44.5 -3 -45 Q-1 -46.5 -1 -48 Q-7 -46 -8.5 -40 Q-9 -37 -11 -37 Z', hair),
        O(-11, -39.5, 2.2, 2.8, skin), L('M-5 -53 Q0 -55.5 6 -53', light(hair, 0.35), 1.6)],
    hat ? P('M-10 -47 Q-10 -60 0 -59 Q10 -60 10 -47 Q0 -51 -10 -47 Z', hat) : [],
    O(-3.8, -39.5, 1.7, 2.3, INK), O(4.2, -39.5, 1.7, 2.3, INK), O(-3.2, -40.4, 0.6, 0.6, '#ffffff'), O(4.8, -40.4, 0.6, 0.6, '#ffffff'),
    O(-7, -35.8, 2.4, 1.5, '#ff7a6b', 0.45), O(7.4, -35.8, 2.4, 1.5, '#ff7a6b', 0.45),
    L(arm ? 'M-2.6 -35.5 Q0.2 -31.5 3 -35.5' : 'M-2 -35 Q0.2 -33 2.4 -35', '#8a3f3a', 1.3),
  ];
  return [legs ? [leg(-3.6, step === 1 ? 3 : 0, stride * 3.5), leg(3.6, step === 3 ? 3 : 0, -stride * 3.5)] : [], at(0, bob, body)];
}

const LOOKS = [
  { shirt: '#f08a4b' }, { shirt: '#e86a9a', hijab: '#8a63d2', dress: true, pants: '#6a4480' },
  { shirt: '#4a9be0', hat: '#2f2a4f', pants: '#56566a' }, { shirt: '#ffcf4a', pants: '#c0503f', hair: '#2f2230' },
  { shirt: '#3fb8a6', hijab: '#d9604c', dress: true },
];
LOOKS.forEach((look, n) => [0, 1, 2, 3].forEach(step =>
  add(`walker${n}_${step}`, 48, 70, 24, 64, [shadow(24, 64, 14, 5), at(24, 64, person({ ...look, step }))])));
[{ shirt: '#f08a4b', hat: '#c0503f' }, { shirt: '#8a63d2', hijab: '#3fb8a6' }, { shirt: '#7fbf5a', hat: '#2f2a4f' }, { shirt: '#e5584a', hair: '#2f2230' }]
  .forEach((look, n) => [0, 1].forEach(arm =>
    add(`seller${n}_${arm}`, 56, 58, 26, 54, at(26, 64, person({ ...look, legs: false, arm })))));

[0, 1, 2, 3].forEach(step => add(`porter_${step}`, 48, 86, 24, 80, [shadow(24, 80, 14, 5),
  at(24, 80, [person({ shirt: '#43a047', hat: '#1f6b3a', step }), R(-13, -76, 26, 20, '#d9a566', 3), L('M-13 -66 h26 M0 -76 v20', '#a5713f', 2)])]));

// ---------- lapak: base di belakang penjual, front di depannya. Meja setinggi 28. ----------
function stall(type, n, label, color, build) {
  const W = n * 64 + 16, ax = W / 2, ay = 140 + (n - 2) * 14, H = ay + n * 16 + 14;
  const w = n * 32 * 0.56, front = ay + w / 2;
  const { base, goods } = build(ax, ay, w, front);
  add(type, W, H, ax, ay, [shadow(ax, ay + 5, n * 30, n * 15), base]);
  add(`${type}_front`, W, H, ax, ay, [goods, plank(ax, front - 1, label, dark(color, 0.18))]);
}
// Meja gerobak: panel depan berwarna dengan lis emas.
const counter = (x, front, w, c) => [box(x, front, w, 28, '#f0cf98', c),
  L(`M${x - w + 6} ${front - w / 2 - 20} L${x - 5} ${front - 21}`, GOLD, 2), L(`M${x - w + 6} ${front - w / 2 - 8} L${x - 5} ${front - 9}`, GOLD, 2),
  L(`M${x + 6} ${front - 21} L${x + w - 6} ${front - w / 2 - 20}`, dark(GOLD, 0.2), 2)];

const cup = (x, y) => [P(`M${x - 5.5} ${y - 15} L${x + 5.5} ${y - 15} L${x + 3.5} ${y} Q${x} ${y + 2} ${x - 3.5} ${y} Z`, '#d98c32'),
  F(`M${x - 4.5} ${y - 13} L${x - 2.5} ${y - 13} L${x - 1.5} ${y - 2} L${x - 3} ${y - 2} Z`, '#ffffff', 0.45),
  E(x, y - 15, 6, 2.2, '#fff1d0'), L(`M${x + 1} ${y - 16} L${x + 5} ${y - 25}`, RED, 2.2)];
const lemon = (x, y, r) => [E(x, y, r, r, '#ffd84a'), O(x, y, r * 0.62, r * 0.62, '#fff3a8'), L(`M${x - r * 0.6} ${y}h${r * 1.2} M${x} ${y - r * 0.6}v${r * 1.2}`, '#e8b52a', 0.8)];
stall('esteh', 2, 'ES TEH', '#1f9b8a', (x, y, w, front) => ({
  base: [bambooPole(x - w - 1, y - 18, y - 92), bambooPole(x + w + 1, y - 18, y - 92), counter(x, front, w, '#1f9b8a'),
    tarp(x, y - 92, w + 13, '#1f9b8a'), cartWheel(x - w + 3, y + 8), cartWheel(x + w - 3, y + 8)],
  goods: [
    P(`M${x - 33} ${y - 55} Q${x - 36} ${y - 33} ${x - 31} ${y - 30} Q${x - 22} ${y - 27} ${x - 13} ${y - 30} Q${x - 8} ${y - 33} ${x - 11} ${y - 55} Z`, '#bfe6f2'),
    F(`M${x - 33} ${y - 47} Q${x - 22} ${y - 43} ${x - 11} ${y - 47} L${x - 13} ${y - 31} Q${x - 22} ${y - 28} ${x - 31} ${y - 31} Z`, '#d98c32', 0.92),
    R(x - 27, y - 46, 7, 7, '#e8f8ff', 2), R(x - 19, y - 41, 6, 6, '#e8f8ff', 2), lemon(x - 25, y - 36, 4.5),
    F(`M${x - 31} ${y - 52} Q${x - 33} ${y - 40} ${x - 29} ${y - 33} L${x - 27} ${y - 34} Q${x - 30} ${y - 42} ${x - 28} ${y - 52} Z`, '#ffffff', 0.55),
    P(`M${x - 34} ${y - 55} Q${x - 22} ${y - 66} ${x - 10} ${y - 55} Q${x - 22} ${y - 52} ${x - 34} ${y - 55} Z`, '#1f776d'), E(x - 22, y - 63, 3, 2.6, GOLD),
    cup(x + 12, y - 19), cup(x + 25, y - 26), lemon(x + 1, y - 14, 5),
  ],
}));

const fluff = (x, y, c, s = 1) => [L(`M${x} ${y} L${x} ${y + 18 * s}`, '#f5e2c0', 2.4),
  [[-6, 2, 6.5], [6, 1, 6.5], [0, -5, 8], [0, 4, 7], [-4, -3, 5.5], [5, -4, 5.5]].map(([dx, dy, r]) => O(x + dx * s, y + dy * s, r * s, r * s, c)),
  [[-3, -5, 3.5], [2, -7, 2.5]].map(([dx, dy, r]) => O(x + dx * s, y + dy * s, r * s, r * s, '#ffffff', 0.6))];
stall('gulali', 2, 'GULALI', '#e0568c', (x, y, w, front) => ({
  base: [bambooPole(x, y - 40, y - 96), counter(x, front, w, '#e0568c'), canopy(x, y - 86, w + 16, 34, '#ff7fb0'),
    cartWheel(x - w + 3, y + 8), cartWheel(x + w - 3, y + 8)],
  goods: [
    P(`M${x - 33} ${y - 34} Q${x - 30} ${y - 22} ${x - 20} ${y - 22} Q${x - 10} ${y - 22} ${x - 7} ${y - 34} Z`, '#c7d3e3'), E(x - 20, y - 34, 13, 5, '#eef3fa'),
    fluff(x - 20, y - 42, '#ffb3d1', 0.95), fluff(x + 13, y - 39, '#a9dcff'), fluff(x + 28, y - 47, '#ffe08a'), fluff(x + 24, y - 30, '#d9b6ff', 0.8),
  ],
}));

const skewer = (x, y) => [L(`M${x} ${y - 24} L${x} ${y}`, '#a5713f', 2), [0, 1, 2].map(k => [E(x, y - 22 + k * 6.5, 4, 3.8, '#f0d3a0'), O(x - 1.2, y - 23.4 + k * 6.5, 1.3, 1.1, '#ffffff', 0.7)])];
stall('cilok', 2, 'CILOK', '#d9573c', (x, y, w, front) => ({
  base: [bambooPole(x - w - 1, y - 18, y - 88), bambooPole(x + w + 1, y - 18, y - 88), counter(x, front, w, '#d9573c'),
    P(`M${x - w - 14} ${y - 84} Q${x} ${y - 100} ${x + w + 14} ${y - 84} L${x + w + 4} ${y - 108} Q${x} ${y - 124} ${x - w - 4} ${y - 108} Z`, '#c4462f'),
    [-2, -1, 0, 1, 2].map(k => L(`M${x + k * 15} ${y - 116 + Math.abs(k) * 2} L${x + k * 18} ${y - 91 + Math.abs(k) * 1.5}`, '#8f2c22', 2)),
    R(x - 34, y - 100, 68, 14, '#fff1d0', 5), T(x, y - 90, 9.5, 'ENAK PEDAS', '#b0362a'),
    cartWheel(x - w + 3, y + 8), cartWheel(x + w - 3, y + 8)],
  goods: [
    P(`M${x - 34} ${y - 45} Q${x - 36} ${y - 27} ${x - 30} ${y - 23} Q${x - 20} ${y - 19} ${x - 10} ${y - 23} Q${x - 4} ${y - 27} ${x - 6} ${y - 45} Z`, '#b7c2d4'),
    E(x - 20, y - 45, 14, 5.5, '#e6ecf5'), P(`M${x - 33} ${y - 46} Q${x - 20} ${y - 60} ${x - 7} ${y - 46} Q${x - 20} ${y - 42} ${x - 33} ${y - 46} Z`, '#aab6ca'),
    E(x - 20, y - 56, 3.2, 2.8, '#6b4a3a'), L(`M${x - 28} ${y - 40} Q${x - 30} ${y - 32} ${x - 27} ${y - 27}`, '#ffffff', 2.4),
    skewer(x + 10, y - 18), skewer(x + 20, y - 23), skewer(x + 30, y - 28), R(x - 2, y - 27, 7, 15, '#c4302b', 2), R(x - 0.5, y - 31, 4, 5, GOLD, 1),
  ],
}));

const bench = (x, y) => [L(`M${x - 14} ${y} v9 M${x + 14} ${y - 4} v9`, '#7a4d33', 3), P(`M${x - 18} ${y - 2} L${x + 14} ${y - 10} L${x + 19} ${y - 5} L${x - 13} ${y + 3} Z`, WOOD)];
stall('nasgor', 3, 'NASI GORENG', '#e8912f', (x, y, w, front) => ({
  base: [bambooPole(x - w - 6, y - 14, y - 100), bambooPole(x + w + 6, y - 14, y - 100), counter(x, front, w, '#3d7fc4'),
    tarp(x, y - 102, w + 26, '#3d7fc4', '#f7c948'),
    P(`M${x - 48} ${y - 92} Q${x} ${y - 83} ${x + 48} ${y - 92} L${x + 46} ${y - 72} Q${x} ${y - 64} ${x - 46} ${y - 72} Z`, '#fff1d0'),
    T(x, y - 75.5, 11, 'NASGOR 24 JAM', '#b0362a')],
  goods: [
    R(x - 50, y - 36, 34, 13, '#6a7187', 4), F(`M${x - 46} ${y - 23} q4 -12 8 -3 q3 -13 8 -2 q4 -12 9 0 q-12 8 -25 5 Z`, '#ff8a2a'),
    F(`M${x - 40} ${y - 23} q3 -7 6 -2 q3 -8 7 0 q-6 5 -13 2 Z`, '#ffd84a'),
    P(`M${x - 56} ${y - 40} Q${x - 52} ${y - 25} ${x - 33} ${y - 25} Q${x - 14} ${y - 25} ${x - 10} ${y - 40} Z`, '#4a4458'), E(x - 33, y - 40, 23, 6, '#5d566e'),
    O(x - 33, y - 41, 17, 4, '#e8a33c'), [[-40, -42], [-31, -40], [-25, -43], [-36, -39]].map(([dx, dy]) => O(x + dx, y + dy, 2.2, 1.5, '#7fbf5a')),
    L(`M${x - 12} ${y - 42} L${x + 4} ${y - 52}`, '#7a4d33', 3.5),
    R(x + 12, y - 48, 24, 20, '#cdeaf6', 4), [0, 1, 2].map(k => E(x + 18 + k * 6, y - 34, 3.2, 4, '#f7e3c4')),
    E(x + 38, y - 18, 11, 4.5, '#ffffff'), O(x + 38, y - 20, 7, 3, '#e8a33c'),
    bench(x - 66, y + 26), bench(x + 60, y + 32),
  ],
}));

const bear = (x, y, c) => [E(x - 6, y - 17, 4, 4, c), E(x + 6, y - 17, 4, 4, c), E(x, y, 9, 10, c), E(x, y - 11, 8, 7.5, c), O(x, y - 8.5, 4, 3, '#f7e3c4'),
  O(x - 3, y - 13, 1.2, 1.5, INK), O(x + 3, y - 13, 1.2, 1.5, INK), O(x, y - 9.5, 1.6, 1.1, INK), O(x, y + 1, 5, 6, '#f7e3c4')];
const ball = (x, y, r, c) => [E(x, y, r, r, c), L(`M${x - r} ${y} Q${x} ${y + r * 0.5} ${x + r} ${y}`, CREAM, 2), O(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.2, '#ffffff', 0.7)];
stall('mainan', 3, 'MAINAN', '#7a56c9', (x, y, w, front) => ({
  base: [bambooPole(x - w, y - 20, y - 116), bambooPole(x + w, y - 20, y - 116), L(`M${x - w - 6} ${y - 108} Q${x} ${y - 98} ${x + w + 6} ${y - 108}`, '#7a4d33', 3),
    counter(x, front, w, '#7a56c9'),
    scallops(x - w - 8, y - 118, x + w + 8, y - 118, 8, '#7a56c9', '#f7c948', 9), L(`M${x - w - 10} ${y - 119} h${2 * w + 20}`, '#7a4d33', 5),
    [[-34, '#e5584a'], [-6, '#3fb8a6'], [24, '#f08a4b']].map(([dx, c], k) => [L(`M${x + dx} ${y - 103} v${8 + k * 3}`, '#7a4d33', 1),
      P(`M${x + dx} ${y - 95 + k * 3} l10 10 -10 14 -10 -14 Z`, c), L(`M${x + dx} ${y - 95 + k * 3} v24`, CREAM, 1)])],
  goods: [
    bear(x - 30, y - 30, '#c98a54'), bear(x + 12, y - 38, '#ff8fb4'), ball(x - 6, y - 20, 10, '#e5584a'), ball(x + 36, y - 34, 8, '#4a9be0'),
    R(x + 20, y - 26, 12, 12, '#f7c948', 2), T(x + 26, y - 17, 9, 'A', '#7a3f1f'),
    P(`M${x - 56} ${y - 20} q8 -10 20 -6 l6 6 -4 5 -22 2 Z`, '#4a9be0'), E(x - 50, y - 12, 4, 4, '#3b3050'), E(x - 36, y - 13, 4, 4, '#3b3050'),
  ],
}));

const fish = (x, y, c, f = 1) => [P(`M${x} ${y} q${6 * f} -6 ${13 * f} 0 q${-7 * f} 6 ${-13 * f} 0 Z`, c), P(`M${x + 12 * f} ${y} l${6 * f} -4.5 v9 Z`, c), O(x + 3 * f, y - 1.2, 1.1, 1.1, INK)];
const stool = (x, y) => [L(`M${x - 5} ${y} l-2 10 M${x + 5} ${y} l2 10`, '#7a4d33', 2.4), E(x, y, 9, 4.5, RED)];
stall('pancing', 3, 'PANCING IKAN', '#2f7fc8', (x, y) => ({
  base: [E(x, y + 2, 72, 34, '#2f7fc8'), E(x, y - 12, 72, 34, '#4a9be0'), E(x, y - 14, 62, 27, '#8ee0f5'), O(x + 6, y - 10, 48, 18, '#5cc8ea'),
    [[-48, -14], [-20, -30], [26, -30], [50, -12], [-30, 4], [32, 3]].map(([dx, dy]) => O(x + dx, y + dy, 9, 3, '#ffffff', 0.35)),
    bambooPole(x + 66, y - 16, y - 112), canopy(x + 54, y - 104, 46, 24, '#f7c948', '#2f7fc8')],
  goods: [fish(x - 40, y - 16, '#ff7a4d'), fish(x - 6, y - 26, '#ffd84a', -1), fish(x + 18, y - 10, '#ff8fb4'), fish(x - 22, y - 2, '#f7a53b', -1), fish(x + 34, y - 22, '#ff7a4d', -1),
    L(`M${x - 62} ${y + 20} Q${x - 42} ${y - 24} ${x - 18} ${y - 22} v10`, '#a5713f', 2.4), L(`M${x + 62} ${y + 20} Q${x + 46} ${y - 8} ${x + 26} ${y - 6} v8`, '#a5713f', 2.4),
    stool(x - 70, y + 24), stool(x + 70, y + 24)],
}));

// ---------- wahana: bagian bergerak digambar terpisah ----------
const bulb = (x, y, c = '#ffe9a0') => [O(x, y, 4.6, 4.6, c, 0.35), O(x, y, 2.4, 2.4, c)];
add('komidi', 272, 240, 136, 170, [
  shadow(136, 182, 126, 62),
  E(136, 182, 114, 56, '#a9452f'), E(136, 168, 114, 56, '#f2cd8e'),
  Array.from({ length: 12 }, (_, k) => { const a = (k * Math.PI) / 6, b = a + Math.PI / 6;
    return F(`M136 168 L${136 + Math.cos(a) * 106} ${168 + Math.sin(a) * 50} A106 50 0 0 1 ${136 + Math.cos(b) * 106} ${168 + Math.sin(b) * 50} Z`, k % 2 ? '#e8a95a' : '#f7dca6'); }),
  Array.from({ length: 9 }, (_, k) => { const a = (Math.PI * (k + 0.5)) / 9; return bulb(136 + Math.cos(a) * 112, 175 + Math.sin(a) * 55); }),
  R(124, 58, 24, 116, '#fff1d0', 8), [72, 100, 128, 156].map(y => L(`M126 ${y + 10} Q136 ${y + 8} 146 ${y - 6}`, RED, 6)), E(136, 170, 22, 10, GOLD),
]);
add('komidi_front', 272, 240, 136, 170, [
  canopy(136, 86, 118, 56, '#e5584a', '#fff1d0', 12),
  Array.from({ length: 11 }, (_, k) => { const a = (Math.PI * (k + 0.5)) / 11; return bulb(136 - Math.cos(a) * 112, 90 + Math.sin(a) * 41); }),
  L('M136 28 v-22', '#7a4d33', 2.4), P('M137 6 q10 -4 22 2 q-10 3 -8 9 q-7 -3 -14 0 Z', '#3fb8a6'),
  plank(136, 214, 'KOMIDI PUTAR', '#b0562a'),
]);
['#f08a4b', '#4a9be0', '#fff1d0', '#e86a9a'].forEach((c, n) => add(`horse${n}`, 52, 76, 26, 62, [
  L('M26 2 L26 70', dark(GOLD, 0.35), 4), L('M26 2 L26 70', GOLD, 2.4),
  L('M15 55 Q9 60 12 68 M20 57 Q21 64 17 70', dark(c, 0.3), 4.5), L('M34 57 Q40 61 39 69 M38 53 Q47 56 46 64', dark(c, 0.3), 4.5),
  P('M11 50 C9 40 18 39 27 42 C32 42 33 34 36 27 C39 22 45 24 46 29 L50 36 Q49 40 44 38 Q41 37 41 40 C42 50 40 59 29 59 C20 60 12 59 11 50 Z', c),
  P('M36 27 C32 26 29 32 30 41 Q34 40 36 34 Q40 29 36 27 Z', '#8a63d2'), P('M12 45 C3 43 2 52 5 62 C9 58 10 53 14 52 Z', '#8a63d2'),
  P('M38 25 l2 -7 4 6 Z', c), P('M19 41 Q27 37 33 43 L31 52 Q25 55 20 51 Z', RED), L('M20 44 Q27 41 32 45', GOLD, 1.6),
  O(42, 30, 1.4, 1.8, INK),
]));

add('bianglala', 272, 270, 136, 222, [
  shadow(136, 228, 116, 36),
  [[68, 224], [204, 224]].map(([x, y]) => [L(`M136 82 L${x} ${y}`, '#4f3f86', 13), L(`M136 82 L${x} ${y}`, '#8a74c8', 8)]),
  L('M95 170 L177 170 M110 138 L162 138', '#6a58a8', 5), L('M95 170 L162 138 M177 170 L110 138', '#6a58a8', 2.5),
  [68, 204].map(x => E(x, 225, 14, 7, '#e5584a')), plank(136, 232, 'BIANGLALA', '#5b449e'),
]);
const spoke = (k, r) => [100 + Math.cos(k * Math.PI / 8) * r, 100 + Math.sin(k * Math.PI / 8) * r];
add('ring', 200, 200, 100, 100, [
  [[92, '#e5584a', 7], [92, '#ff9a7a', 2.5], [58, '#f7c948', 4]].map(([r, c, w]) => `<circle cx="100" cy="100" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`),
  Array.from({ length: 16 }, (_, k) => [L(`M100 100 L${spoke(k, 92)}`, '#8a74c8', k % 2 ? 1.4 : 3), L(`M${spoke(k, 58)} L${spoke(k + 1, 92)}`, '#8a74c8', 1)]),
  Array.from({ length: 16 }, (_, k) => bulb(...spoke(k + 0.5, 92))),
  E(100, 100, 17, 17, GOLD), E(100, 100, 7, 7, RED),
]);
['#e5584a', '#f7c948', '#3fb8a6', '#e86a9a'].forEach((c, n) => add(`gondola${n}`, 38, 38, 19, 4, [
  L('M19 3 v9', INK, 2), P('M4 20 Q4 10 19 10 Q34 10 34 20 Z', light(c, 0.2)), R(8, 19, 22, 9, '#cdeaf6', 1),
  L('M19 19 v9', dark(c, 0.3), 1.6), P('M4 27 h30 q0 9 -9 9 h-12 q-9 0 -9 -9 Z', c), E(19, 4, 3, 3, GOLD),
]));

const meat = (x, y) => [E(x, y, 13, 8, '#c4473f'), O(x - 3, y - 2, 5, 2.5, '#f7b7a8', 0.9), E(x + 9, y + 2, 4, 3.5, '#fff1d0')];
// ---------- kios pasar induk: atap genteng seng, rak bertingkat ----------
const sack = (x, y, fill, grain) => [P(`M${x - 10} ${y - 16} Q${x - 15} ${y} ${x - 9} ${y + 2} Q${x} ${y + 5} ${x + 9} ${y + 2} Q${x + 15} ${y} ${x + 10} ${y - 16} Z`, fill),
  E(x, y - 16, 10.5, 4.5, grain), [[-4, -17], [3, -18], [0, -15], [6, -16]].map(([dx, dy]) => O(x + dx, y + dy, 2, 1.5, light(grain, 0.4)))];
const jerry = (x, y, c) => [P(`M${x - 10} ${y - 30} h13 l7 7 v23 q0 3 -3 3 h-17 q-3 0 -3 -3 v-27 q0 -3 3 -3 Z`, c), L(`M${x - 7} ${y - 33} h8`, dark(c, 0.3), 3.5), L(`M${x - 7} ${y - 16} l12 9 M${x + 5} ${y - 16} l-12 9`, light(c, 0.35), 2)];
[['SEMBAKO', '#1f9b8a'], ['BAHAN MASAK', '#d9573c'], ['GROSIR MAINAN', '#7a56c9'], ['SOLAR', '#56607a'], ['DAGING', '#b0362a']].forEach(([label, color], n) =>
  stall(`vendor${n}`, 3, label, color, (x, y, w, front) => ({
    base: [bambooPole(x - w - 4, y - 14, y - 96), bambooPole(x + w + 4, y - 14, y - 96),
      R(x - w + 4, y - 88, 2 * w - 8, 52, '#e8c48c', 4), [-70, -52].map(dy => L(`M${x - w + 8} ${y + dy} h${2 * w - 16}`, '#a5713f', 4)),
      Array.from({ length: 7 }, (_, k) => [R(x - w + 10 + k * 13, y - 85, 9, 13, ['#e5584a', '#f7c948', '#4a9be0', '#7fbf5a'][(k + n) % 4], 2),
        R(x - w + 10 + k * 13, y - 66, 9, 12, ['#3fb8a6', '#e86a9a', '#f08a4b'][(k + n) % 3], 3)]),
      counter(x, front, w, color),
      P(`M${x - w - 18} ${y - 90} L${x - w - 4} ${y - 122} Q${x} ${y - 130} ${x + w + 4} ${y - 122} L${x + w + 18} ${y - 90} Q${x} ${y - 80} ${x - w - 18} ${y - 90} Z`, color),
      [-3, -2, -1, 0, 1, 2, 3].map(k => L(`M${x + k * 15} ${y - 125 + Math.abs(k)} L${x + k * 19} ${y - 86 + Math.abs(k) * 1.2}`, dark(color, 0.3), 1.8))],
    goods: n === 4 ? [meat(x - 30, y - 24), meat(x - 4, y - 14), meat(x + 27, y - 27),
      L(`M${x - 40} ${y - 74} h80`, '#6a7187', 3), [-30, -8, 14, 36].map(dx => [L(`M${x + dx} ${y - 74} v7`, '#6a7187', 1.4), E(x + dx, y - 58, 5, 10, '#d9604c'), O(x + dx - 1.5, y - 61, 1.5, 3, '#fff1d0', 0.7)])]
      : n === 3 ? [jerry(x - 30, y - 20, '#4a9be0'), jerry(x - 4, y - 14, '#e5584a'), jerry(x + 28, y - 24, '#f7c948')]
      : [sack(x - 30, y - 24, '#d9b36c', ['#fff1d0', '#e5584a', '#ff8fb4'][n]), sack(x - 3, y - 14, '#c99a58', ['#c98a32', '#7fbf5a', '#4a9be0'][n]), sack(x + 27, y - 26, '#d9b36c', ['#ffffff', '#f7c948', '#7fbf5a'][n])],
  })));

// ---------- kendaraan ----------
// Model 3D kecil: f = ke depan, s = ke samping (positif = sisi yang terlihat), h = tinggi.
// d = 1 melaju ke kanan bawah (tampak depan), d = -1 ke kanan atas (tampak belakang).
function vehicle(d, { body, rider, parcel }) {
  const at3 = (f, s, h) => [60 + f * 0.9 - s * 0.9 * d, 106 + f * 0.45 * d + s * 0.45 - h];
  const pts = list => list.map(p => at3(...p).join(' ')).join(' L');
  // Sisi bersudut tumpul supaya bodinya terlihat membulat, bukan balok.
  const face = (list, c, o = {}) => {
    const q = list.map(p => at3(...p)), n = q.length;
    const near = (a, b) => {
      const k = Math.min(0.42, 6 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1));
      return `${a[0] + (b[0] - a[0]) * k} ${a[1] + (b[1] - a[1]) * k}`;
    };
    const d0 = q.map((p, i) => `${i ? 'L' : 'M'}${near(p, q[(i + n - 1) % n])} Q${p.join(' ')} ${near(p, q[(i + 1) % n])}`).join(' ');
    return P(`${d0} Z`, c, { 'stroke-width': 1.2, ...o });
  };
  // Balok berujung lancip: hanya sisi yang menghadap pemirsa yang digambar.
  const block = (f0, f1, w, h0, h1, c, taper = 0) => {
    const end = d > 0 ? f1 : f0;
    return [
      face([[f0, w, h0], [f1, w, h0], [f1, w, h1 - taper], [f0, w, h1]], c),
      face([[end, w, h0], [end, -w, h0], [end, -w, end === f1 ? h1 - taper : h1], [end, w, end === f1 ? h1 - taper : h1]], dark(c, 0.2)),
      face([[f0, w, h1], [f1, w, h1 - taper], [f1, -w, h1 - taper], [f0, -w, h1]], light(c, 0.28)),
    ];
  };
  const tube = (list, c, width) => [L(`M${pts(list)}`, dark(c, 0.45), width + 2.4), L(`M${pts(list)}`, c, width), L(`M${pts(list)}`, light(c, 0.3), width * 0.25)];
  const dot = (f, s, h, rx, ry, c) => E(...at3(f, s, h), rx, ry, c);
  const wheel = f => {
    const [x, y] = at3(f, 0, 12), tilt = `rotate(${-24 * d} ${x} ${y})`;
    return [E(x, y, 9.5, 13, '#35304a', { transform: tilt, 'stroke-width': 1.6 }), E(x + 1.5, y, 5, 7.5, '#c9d1e0', { transform: tilt }),
      O(x + 1.5, y, 2, 3, '#5a5470')];
  };

  const rearBody = [block(-36, -4, 9, 13, 33, body, -2), tube([[-33, 9.5, 22], [-10, 9.5, 20]], '#fff1d0', 2)];
  const seat = block(-31, 1, 8, 33, 38, '#3b3050');
  const floor = block(-5, 17, 10, 9, 15, dark(body, 0.12));
  const shield = [block(15, 24, 11, 13, 47, body, 3), d > 0 ? [dot(25, 0, 30, 3, 6, '#fff1d0')] : []];
  const fender = block(19, 36, 6, 22, 28, body, 4);
  const column = tube([[25, 0, 36], [19, 0, 57]], '#6a6480', 4);
  const handlebar = [tube([[18, -17, 57], [19, 0, 58], [18, 17, 57]], '#3b3050', 3.4),
    [-1, 1].map(side => [tube([[18, side * 13, 58], [17, side * 16, 66]], '#6a6480', 1.6), dot(17, side * 16, 67, 3.4, 3, '#cdeaf6')])];
  const lamp = d > 0 ? [dot(25, 0, 49, 5.5, 6, '#ffe9a0'), O(...at3(25.5, 0, 49), 11, 12, '#ffd873', 0.28)] : [];
  const tail = d < 0 ? [dot(-37, 0, 27, 5, 3.6, RED), face([[-37, -5, 15], [-37, 5, 15], [-37, 5, 21], [-37, -5, 21]], '#f4f4f4')] : [];
  const box3 = parcel ? [block(-39, -23, 10, 38, 57, '#2fa56a'), tube([[-39, 10.5, 50], [-23, 10.5, 50]], '#fff1d0', 2),
    dot(-31, 10.5, 43.5, 3.4, 3.4, GOLD)] : [];

  const leg = side => rider ? [tube([[-12, side * 6, 41], [7, side * 9, 39]], rider.pants, 9), tube([[7, side * 9, 39], [11, side * 9, 19]], rider.pants, 7.5),
    dot(14, side * 9, 17, 6, 4, '#5b3a35')] : [];
  const arm = side => rider ? [tube([[-6, side * 10, 58], [6, side * 15, 51], [17, side * 14, 58]], rider.jacket, 6), dot(18, side * 13.5, 58, 3.4, 3.4, '#f4c197')] : [];
  const torso = rider ? [face([[-18, 9, 39], [-4, 10, 39], [1, 10, 62], [-11, 9, 66]], rider.jacket),
    face(d > 0 ? [[-4, 10, 39], [-4, -10, 39], [1, -10, 62], [1, 10, 62]] : [[-18, 9, 39], [-18, -9, 39], [-11, -9, 66], [-11, 9, 66]], dark(rider.jacket, 0.14)),
    face([[-11, 9, 66], [1, 10, 62], [1, -10, 62], [-11, -9, 66]], light(rider.jacket, 0.2))] : [];
  let head = [];
  if (rider) {
    const [x, y] = at3(-3, 0, 78);
    head = d > 0
      ? [E(x, y, 11.5, 11.5, '#f4c197'), O(x - 0.5, y + 1, 1.7, 2.3, INK), O(x + 7, y + 3, 1.6, 2.2, INK), O(x - 4.5, y + 5.5, 2.4, 1.5, '#ff7a6b', 0.45),
        L(`M${x + 1} ${y + 7.5} q2.5 2 5 0.8`, '#8a3f3a', 1.3),
        P(`M${x - 13} ${y + 2} C${x - 16} ${y - 19} ${x + 15} ${y - 19} ${x + 13} ${y + 1} Q${x + 4} ${y - 7} ${x - 3} ${y - 4} Q${x - 8} ${y - 1} ${x - 8} ${y + 8} Q${x - 13} ${y + 8} ${x - 13} ${y + 2} Z`, rider.helmet),
        F(`M${x - 9} ${y - 6} Q${x - 6} ${y - 13} ${x + 3} ${y - 12} Q${x - 4} ${y - 10} ${x - 6} ${y - 4} Z`, '#ffffff', 0.45)]
      : [E(x, y + 3, 10, 10, '#f4c197'),
        P(`M${x - 13} ${y + 4} C${x - 16} ${y - 18} ${x + 15} ${y - 18} ${x + 13} ${y + 4} Q${x} ${y + 11} ${x - 13} ${y + 4} Z`, rider.helmet),
        L(`M${x + 4} ${y - 12} Q${x + 7} ${y - 3} ${x + 5} ${y + 7}`, '#fff1d0', 2.2),
        F(`M${x - 9} ${y - 4} Q${x - 6} ${y - 11} ${x + 1} ${y - 11} Q${x - 5} ${y - 7} ${x - 6} ${y - 2} Z`, '#ffffff', 0.45)];
  }
  const [sx, sy] = at3(0, 0, 0);
  const shade = `<g transform="rotate(${27 * d} ${sx} ${sy})">${shadow(sx, sy, 48, 15)}</g>`;
  // Urutan gambar dari yang paling jauh ke yang paling dekat.
  return [shade, ...(d > 0
    ? [wheel(-24), rearBody, box3, seat, floor, leg(-1), arm(-1), torso, leg(1), shield, column, wheel(27), fender, lamp, handlebar, arm(1), head]
    : [wheel(27), fender, column, handlebar, shield, lamp, floor, leg(-1), arm(-1), wheel(-24), rearBody, seat, leg(1), torso, arm(1), head, box3, tail])];
}
const red = '#e5584a', green = '#2fa56a';
const driver = { jacket: '#f08a4b', helmet: '#2f9b8a', pants: '#3f4470' };
const kurir = { jacket: '#43a047', helmet: '#1f6b3a', pants: '#3f4470' };
[['', 1], ['_up', -1]].forEach(([suffix, d]) => {
  add(`rider${suffix}`, 120, 144, 60, 106, vehicle(d, { body: red, rider: driver }));
  add(`courier${suffix}`, 120, 144, 60, 106, vehicle(d, { body: green, rider: kurir, parcel: true }));
});
add('courierbike', 120, 144, 60, 106, vehicle(1, { body: green, parcel: true }));
add('motor', 120, 144, 60, 106, vehicle(1, { body: red }));

// ---------- hiasan ----------
const blob = (x, y, r, c) => P(`M${x - r} ${y} C${x - r * 1.25} ${y - r * 0.7} ${x - r * 0.55} ${y - r * 1.15} ${x - r * 0.15} ${y - r * 0.85} C${x + r * 0.1} ${y - r * 1.35} ${x + r * 0.95} ${y - r * 1.05} ${x + r * 0.85} ${y - r * 0.45} C${x + r * 1.35} ${y - r * 0.2} ${x + r * 1.15} ${y + r * 0.65} ${x + r * 0.55} ${y + r * 0.6} C${x + r * 0.3} ${y + r * 1.05} ${x - r * 0.45} ${y + r} ${x - r * 0.6} ${y + r * 0.65} C${x - r * 1.15} ${y + r * 0.75} ${x - r * 1.3} ${y + r * 0.25} ${x - r} ${y} Z`, c);
const leaves = (x, y, c) => [[-12, -6], [2, -14], [12, -2], [-4, 6]].map(([dx, dy]) => F(`M${x + dx} ${y + dy} q5 -6 10 0 q-5 4 -10 0 Z`, light(c, 0.35), 0.8));
add('tree0', 88, 100, 44, 88, [shadow(44, 88, 28, 9), P('M39 89 Q42 74 40 58 L48 58 Q46 74 50 89 Q44 85 39 89 Z', '#8a5a3c'),
  blob(44, 44, 27, '#3f8a52'), blob(34, 34, 17, '#56a35c'), blob(55, 36, 14, '#4c9856'), leaves(38, 30, '#56a35c'),
  [[30, 50], [55, 46], [46, 58]].map(([x, y]) => E(x, y, 3, 3, '#ff8a4d'))]);
// Pohon kelapa.
const frond = (dx, dy, c) => P(`M44 36 Q${44 + dx * 0.55} ${36 + dy - 16} ${44 + dx} ${36 + dy} Q${44 + dx * 0.5} ${36 + dy - 4} 44 36 Z`, c);
add('tree1', 88, 112, 44, 100, [shadow(44, 100, 24, 8), P('M40 101 Q48 70 40 36 L48 35 Q57 70 50 101 Z', '#a5713f'),
  [48, 60, 72, 84].map(y => L(`M${43 + (y < 60 ? 0 : 1)} ${y} q5 3 10 0`, '#7a4d33', 1.4)),
  frond(-42, 4, '#3f8a52'), frond(40, 6, '#3f8a52'), frond(-30, -22, '#56a35c'), frond(32, -20, '#56a35c'), frond(2, -34, '#4c9856'), frond(-22, 22, '#4c9856'), frond(24, 22, '#56a35c'),
  E(39, 39, 6, 7, '#8a5a3c'), E(49, 40, 6, 7, '#a5713f')]);
[['#c85a43', '#f5e6c8'], ['#4a7ab0', '#fbe9d0'], ['#5a8f62', '#f6dcc6']].forEach(([roof, wall], n) =>
  add(`house${n}`, 136, 116, 68, 82, [
    shadow(68, 86, 66, 26), box(68, 106, 52, 36, wall, wall),
    P('M6 46 Q34 52 68 74 L68 8 Z', roof), P('M68 74 Q102 52 130 46 L68 8 Z', dark(roof, 0.22)),
    [0.3, 0.52, 0.74].map(k => L(`M${68 - 62 * k} ${8 + 38 * k} Q${68 - 30 * k} ${8 + 46 * k} 68 ${8 + 66 * k} Q${68 + 30 * k} ${8 + 46 * k} ${68 + 62 * k} ${8 + 38 * k}`, dark(roof, 0.35), 1.2)),
    L('M68 9 L68 73', light(roof, 0.35), 3),
    P('M82 99 L98 91 L98 70 Q90 66 82 78 Z', '#8a5a3c'), O(94, 85, 1.4, 1.4, GOLD),
    P('M26 68 L44 77 L44 63 L26 54 Z', '#ffe08a'), L('M35 58.5 v14 M26 61 L44 70', '#8a5a3c', 1.2),
    E(20, 84, 8, 6, '#56a35c'), O(18, 81, 2, 2, '#ff8fb4'), O(23, 83, 2, 2, '#ffd84a'),
  ]));
const pillar = x => [bambooPole(x - 5, 116, 34), bambooPole(x + 5, 116, 30), [52, 78, 104].map(y => R(x - 9, y, 18, 6, RED, 3))];
add('gate', 216, 130, 108, 120, [
  shadow(34, 120, 18, 6), shadow(182, 120, 18, 6), pillar(34), pillar(182),
  [34, 182].map((x, k) => [L(`M${x} 32 Q${x + (k ? 16 : -16)} 12 ${x + (k ? 26 : -26)} 30`, '#c9a227', 2.4), O(x + (k ? 26 : -26), 33, 3.5, 6, '#f7c948')]),
  P('M20 40 Q108 -8 196 40 L192 66 Q108 24 24 66 Z', '#d9483b'), L('M27 45 Q108 2 189 45', GOLD, 2), L('M29 60 Q108 20 187 60', GOLD, 2),
  `<path id="arc" d="M36 56 Q108 20 180 56" fill="none"/>`, T(108, 36, 15, 'PASAR MALAM'),
  [0, 1, 2, 3, 4, 5, 6].map(k => { const x = 54 + k * 18, y = 62 - Math.sin(((k + 1) / 8) * Math.PI) * 17; return [L(`M${x} ${y - 6} v5`, INK, 1), E(x, y + 4, 5, 6, [GOLD, '#3fb8a6', '#e86a9a'][k % 3])]; }),
]);
// Lampion, tiang bambu, balon, dan rumput: dipakai berulang di peta.
add('lantern0', 22, 30, 11, 4, [L('M11 1 v6', INK, 1.2), R(6, 6, 10, 3, GOLD, 1), E(11, 16, 8, 8.5, '#e5584a'), L('M11 8 v16 M6 10 Q4 16 6 22 M16 10 Q18 16 16 22', '#ffb08a', 1), R(7, 23.5, 8, 3, GOLD, 1), L('M11 26 v3', GOLD, 2)]);
add('lantern1', 22, 30, 11, 4, [L('M11 1 v6', INK, 1.2), R(6, 6, 10, 3, '#3fb8a6', 1), E(11, 16, 8, 8.5, '#f7b23b'), L('M11 8 v16 M6 10 Q4 16 6 22 M16 10 Q18 16 16 22', '#fff1a8', 1), R(7, 23.5, 8, 3, '#3fb8a6', 1), L('M11 26 v3', '#3fb8a6', 2)]);
add('post', 14, 46, 7, 42, [shadow(7, 42, 6, 2.5), bambooPole(7, 42, 4), E(7, 4, 3.5, 3, RED)]);
add('balloons', 56, 92, 22, 88, [
  [[14, 20, '#e5584a'], [34, 14, '#4a9be0'], [30, 36, '#f7c948']].map(([x, y, c]) => [L(`M${x} ${y + 13} Q${x + (22 - x) * 0.3} ${y + 45} 22 88`, '#6a6480', 1),
    E(x, y, 11, 13, c), P(`M${x - 2.5} ${y + 13} h5 l-2.5 4 Z`, c), O(x - 4, y - 5, 3, 4.5, '#ffffff', 0.55)])]);
add('tuft', 24, 16, 12, 13, [L('M12 13 Q8 8 5 6 M12 13 Q12 6 13 2 M12 13 Q16 8 20 7', '#4f8a45', 1.8)]);
add('flower', 20, 16, 10, 12, [L('M10 13 v-5', '#4f8a45', 1.6), [[-3, 0], [3, 0], [0, -3], [0, 3]].map(([dx, dy]) => O(10 + dx, 6 + dy, 2.6, 2.6, '#fff1d0')), O(10, 6, 2, 2, '#f7a53b')]);
add('rock', 28, 18, 14, 13, [shadow(14, 13, 12, 4), P('M3 13 Q4 4 12 4 Q17 1 22 6 Q27 9 25 13 Q14 17 3 13 Z', '#a8a4b8')]);

// ---------- ikon bahan untuk panel ----------
const icon = (name, body) => add(`icon_${name}`, 44, 44, 22, 22, body);
icon('teh', [cup(20, 38), lemon(33, 30, 8)]);
icon('gula', [fluff(22, 18, '#ff9ec4', 1.3)]);
icon('cilok', [skewer(14, 38), skewer(30, 36)]);
icon('beras', [sack(22, 34, '#d9b36c', '#ffffff'), E(33, 34, 6, 7.5, '#f7e3c4')]);
icon('boneka', [bear(22, 30, '#c98a54')]);
icon('hadiah', [R(8, 18, 28, 20, '#e5584a', 3), R(6, 14, 32, 7, '#f06a5a', 2), R(19, 14, 6, 24, '#f7c948', 1), L('M22 13 Q10 2 14 13 M22 13 Q34 2 30 13', '#f7c948', 3.5)]);
icon('solar', [jerry(22, 38, '#f7b23b')]);

// ---------- fasilitas (petak 2x2) ----------
function hut(name, roof, wall, label, extra) {
  add(name, 144, 170, 72, 140, [
    shadow(72, 145, 62, 30), box(72, 166, 46, 46, light(wall, 0.3), wall),
    P('M12 80 Q42 92 72 114 L72 40 Z', roof), P('M72 114 Q102 92 132 80 L72 40 Z', dark(roof, 0.22)), L('M72 41 L72 112', light(roof, 0.35), 3),
    extra, plank(72, 150, label, dark(roof, 0.18)),
  ]);
}
const door = (x, y, c) => [P(`M${x} ${y} l14 7 v-30 l-14 -7 Z`, c), O(x + 10, y - 12, 1.3, 1.6, GOLD)];
hut('toilet', '#4a7ab0', '#dbeaf5', 'TOILET', [door(34, 132, '#4a9be0'), door(52, 141, '#e86a9a'), R(84, 118, 20, 16, '#fff1d0', 3), T(94, 130, 10, 'WC', '#2f5f8f')]);
hut('sampah', '#4c8f57', '#e2eccd', 'KEBERSIHAN', [door(36, 133, '#8a5a3c'),
  [[92, 142, '#3fa35c'], [108, 134, '#f7c948'], [124, 126, '#4a9be0']].map(([x, y, c]) => [R(x - 7, y - 18, 14, 20, c, 3), R(x - 9, y - 22, 18, 5, dark(c, 0.15), 2)])]);
hut('info', '#d9873b', '#fbe9c8', 'INFORMASI', [P('M34 128 l30 15 v-28 l-30 -15 Z', '#cdeaf6'), E(98, 112, 11, 11, '#4a9be0'), T(98, 117, 14, 'i'),
  P('M108 72 l20 -10 v24 l-20 -8 Z', '#e5584a'), R(101, 71, 8, 8, '#56607a', 2)]);
hut('keamanan', '#56607a', '#e4e8f2', 'KEAMANAN', [door(40, 135, '#56607a'), P('M82 116 l24 -12 v18 l-24 12 Z', '#cdeaf6'),
  E(72, 36, 6, 6, '#e5584a'), O(72, 36, 11, 11, '#ff6a5a', 0.3), at(104, 158, person({ shirt: '#56607a', hat: '#2f2a4f' }))]);
add('mushola', 144, 170, 72, 140, [
  shadow(72, 145, 62, 30), box(72, 166, 46, 46, '#f4f7ee', '#eef3e4'),
  P('M36 84 C34 50 58 44 72 30 C86 44 110 50 108 84 Q72 104 36 84 Z', '#3fa88f'), F('M46 78 Q46 56 66 44 Q56 62 56 80 Z', '#ffffff', 0.3),
  L('M72 30 v-12', GOLD, 2.5), P('M70 10 a7 7 0 1 0 9 9 a5.5 5.5 0 1 1 -9 -9 Z', GOLD),
  P('M40 137 v-20 q7 -12 14 4 v23 Z', '#8a5a3c'), P('M88 141 v-20 q7 -14 14 -4 v17 Z', '#cdeaf6'), plank(72, 150, 'MUSHOLA', '#2c7a67'),
]);
add('panggung', 208, 210, 104, 164, [
  shadow(104, 170, 100, 46), box(104, 206, 86, 24, '#c98a54', '#8a4a5f'),
  P('M36 140 V56 Q104 30 172 56 V140 Q104 116 36 140 Z', '#5b2f6b'),
  [0, 1, 2, 3, 4, 5].map(k => L(`M${52 + k * 21} ${54 - Math.sin(k / 5 * Math.PI) * 8} v${74 - Math.sin(k / 5 * Math.PI) * 14}`, '#7a4090', 5)),
  bambooPole(30, 150, 38), bambooPole(178, 150, 38),
  P('M22 44 Q104 4 186 44 L182 62 Q104 26 26 62 Z', '#e5584a'), T(104, 41, 13, 'PANGGUNG'),
  [0, 1, 2, 3, 4, 5, 6].map(k => bulb(50 + k * 18, 56 - Math.sin((k + 1) / 8 * Math.PI) * 14)),
  [[30, 150], [178, 150]].map(([x, y]) => [R(x - 13, y - 26, 26, 34, '#3b3050', 4), E(x, y - 4, 8, 8, '#6a6480'), E(x, y - 19, 4, 4, '#6a6480')]),
]);
add('bendera', 120, 40, 60, 6, [L('M4 4 Q60 22 116 4', INK, 1.2),
  [0, 1, 2, 3, 4, 5, 6].map(k => { const x = 14 + k * 15, y = 7 + Math.sin((k + 0.7) / 7.4 * Math.PI) * 9;
    return [P(`M${x - 6} ${y} h12 v7 h-12 Z`, '#e5584a'), P(`M${x - 6} ${y + 7} h12 l-6 9 Z`, '#fff1d0')]; })]);
add('boat', 110, 76, 55, 58, [O(55, 62, 50, 8, '#ffffff', 0.35), P('M6 44 Q20 66 55 66 Q92 66 104 42 Q55 56 6 44 Z', '#b8794a'),
  P('M14 46 Q55 56 96 45 Q55 62 14 46 Z', '#e5584a'), L('M52 50 V8', '#7a4d33', 3), P('M54 10 Q86 26 54 42 Z', '#fff1d0'), P('M50 14 Q30 28 50 40 Z', '#f7c948')]);
[['#8fa3c4', 0], ['#c49a8f', 1]].forEach(([c, n]) => add(`tower${n}`, 120, 230, 60, 196, [
  shadow(60, 200, 56, 22), box(60, 222, 44, 170 - n * 30, light(c, 0.3), c),
  Array.from({ length: 7 - n }, (_, k) => [L(`M24 ${196 - k * 22} L54 ${211 - k * 22}`, '#ffe9a0', 5), L(`M66 ${211 - k * 22} L96 ${196 - k * 22}`, '#ffd873', 5)]),
  L(`M60 ${8 + n * 30} v18`, INK, 2), E(60, 8 + n * 30, 3, 3, '#e5584a'),
]));

// ---------- tukang dan tumpukan bahan ----------
const tukang = hit => [shadow(28, 70, 15, 5), at(28, 70, [person({ shirt: '#f08a4b', pants: '#3f4470' }),
  P('M-11 -47 Q-11 -61 0 -60 Q11 -61 11 -47 Z', '#ffc94d'), R(-13, -48, 26, 4, '#f7b23b', 2),
  hit ? [L('M8 -27 Q16 -24 18 -17', '#f08a4b', 5), L('M18 -17 L26 -10', '#8a5a3c', 3), R(22, -14, 10, 8, '#8a86a0', 2)]
    : [L('M8 -28 Q16 -32 16 -42', '#f08a4b', 5), L('M16 -42 L13 -54', '#8a5a3c', 3), R(6, -60, 12, 8, '#8a86a0', 2)]])];
add('worker0', 62, 80, 28, 70, tukang(false));
add('worker1', 62, 80, 28, 70, tukang(true));
add('material', 70, 48, 35, 34, [shadow(35, 36, 30, 10), box(26, 42, 20, 9, '#e8a472', '#c46a46'), box(26, 33, 16, 8, '#e8a472', '#c46a46'),
  L('M38 34 L66 20 M40 39 L68 25 M42 30 L64 19', '#b8794a', 5), L('M38 34 L66 20', '#e0b080', 1.5)]);

// ---------- lapak tambahan ----------
const poles = (x, y, w, top) => [bambooPole(x - w - 1, y - 18, y - top), bambooPole(x + w + 1, y - 18, y - top)];
const wheels = (x, y, w) => [cartWheel(x - w + 3, y + 8), cartWheel(x + w - 3, y + 8)];
const cob = (x, y) => [P(`M${x - 4} ${y} Q${x - 7} ${y - 14} ${x} ${y - 22} Q${x + 7} ${y - 14} ${x + 4} ${y} Z`, '#f7c948'),
  [-2, 1].map(dx => L(`M${x + dx} ${y - 3} v-14`, '#d98c32', 0.8)), P(`M${x - 3} ${y + 2} Q${x - 13} ${y - 6} ${x - 6} ${y - 13} Q${x - 6} ${y - 4} ${x} ${y} Z`, '#7fbf5a')];
const bowl = (x, y) => [P(`M${x - 12} ${y - 6} Q${x - 10} ${y + 6} ${x} ${y + 6} Q${x + 10} ${y + 6} ${x + 12} ${y - 6} Z`, '#fff1d0'), E(x, y - 6, 12, 4, '#e8a33c'),
  E(x - 4, y - 8, 4, 3.6, '#c9a08a'), E(x + 4, y - 7, 4, 3.6, '#c9a08a'), L(`M${x - 3} ${y - 13} q-4 -6 0 -11 M${x + 5} ${y - 13} q4 -6 0 -11`, '#ffffff', 1.4)];
const stick = (x, y) => [L(`M${x - 16} ${y + 4} L${x + 16} ${y - 8}`, '#d9a94e', 2), [-8, 0, 8].map(dx => E(x + dx, y - dx * 0.375 - 2, 4.5, 4, '#a5522f'))];
const loaf = (x, y) => [E(x, y, 17, 9, '#c98a32'), O(x, y - 2, 13, 6, '#f2c464'), L(`M${x - 9} ${y - 2} l18 0 M${x - 5} ${y - 6} l10 9 M${x + 5} ${y - 6} l-10 9`, '#8a5a2a', 1.2)];

stall('jagung', 2, 'JAGUNG BAKAR', '#c9891f', (x, y, w, front) => ({
  base: [poles(x, y, w, 88), counter(x, front, w, '#c9891f'), tarp(x, y - 88, w + 12, '#7fbf5a', '#f7c948'), wheels(x, y, w)],
  goods: [R(x - 36, y - 38, 34, 14, '#56607a', 3), [-30, -22, -14, -6].map(dx => O(x + dx, y - 37, 3, 2.4, '#ff8a2a')),
    [-30, -18, -8].map((dx, k) => cob(x + dx, y - 40 + k)), [10, 21, 31].map((dx, k) => cob(x + dx, y - 20 - k * 6))],
}));
stall('gelang', 2, 'LEMPAR GELANG', '#c4466f', (x, y, w, front) => ({
  base: [poles(x, y, w, 92), counter(x, front, w, '#c4466f'), scallops(x - w - 8, y - 92, x + w + 8, y - 92, 7, '#c4466f', '#fff1d0', 9), L(`M${x - w - 10} ${y - 93} h${2 * w + 20}`, '#7a4d33', 5)],
  goods: [[-28, -14, 0, 14, 28].map((dx, k) => [R(x + dx - 3, y - 36 - (k % 2) * 9, 6, 18, ['#3fb8a6', '#4a9be0', '#e5584a'][k % 3], 3), E(x + dx, y - 40 - (k % 2) * 9, 3, 3, GOLD)]),
    [[-20, -16], [8, -26], [30, -30]].map(([dx, dy]) => `<ellipse cx="${x + dx}" cy="${y + dy}" rx="9" ry="4" fill="none" stroke="#f7c948" stroke-width="2.6"/>`)],
}));
stall('bakso', 3, 'BAKSO URAT', '#b0362a', (x, y, w, front) => ({
  base: [poles(x, y, w + 5, 104), counter(x, front, w, '#b0362a'), tarp(x, y - 104, w + 24, '#e5584a'),
    R(x - 46, y - 96, 92, 16, '#fff1d0', 5), T(x, y - 84, 11, 'BAKSO MALANG', '#b0362a'), wheels(x, y, w)],
  goods: [R(x - 52, y - 46, 38, 24, '#b7c2d4', 6), E(x - 33, y - 46, 19, 6, '#e6ecf5'), E(x - 33, y - 49, 10, 3.5, '#d8b27c'),
    L(`M${x - 42} ${y - 56} q-6 -10 0 -18 M${x - 28} ${y - 56} q7 -10 0 -20`, '#ffffff', 2), bowl(x + 8, y - 28), bowl(x + 34, y - 32), bench(x - 66, y + 26), bench(x + 60, y + 32)],
}));
stall('sate', 3, 'SATE AYAM', '#2f7d4a', (x, y, w, front) => ({
  base: [poles(x, y, w + 5, 100), counter(x, front, w, '#2f7d4a'),
    P(`M${x - w - 18} ${y - 92} L${x} ${y - 134} L${x + w + 18} ${y - 92} Q${x} ${y - 80} ${x - w - 18} ${y - 92} Z`, '#8a5a3c'),
    [-3, -2, -1, 0, 1, 2, 3].map(k => L(`M${x} ${y - 130} L${x + k * 20} ${y - 88}`, '#d9a94e', 1.6)), wheels(x, y, w)],
  goods: [R(x - 54, y - 40, 46, 14, '#4a4458', 3), [-48, -40, -32, -24, -16].map(dx => O(x + dx, y - 39, 4, 2.6, '#ff7a2a')), stick(x - 38, y - 44), stick(x - 26, y - 48),
    L(`M${x - 46} ${y - 52} q-8 -12 2 -20 q9 -8 0 -16 M${x - 24} ${y - 56} q8 -10 0 -18`, '#e8e4f2', 3), stick(x + 20, y - 22), stick(x + 34, y - 30),
    E(x + 46, y - 18, 10, 4.5, '#ffffff'), O(x + 46, y - 20, 6, 2.5, '#a5522f'), bench(x - 66, y + 26), bench(x + 60, y + 32)],
}));
stall('martabak', 3, 'MARTABAK', '#3d5fa8', (x, y, w, front) => ({
  base: [poles(x, y, w + 5, 102), counter(x, front, w, '#3d5fa8'), canopy(x, y - 92, w + 28, 36, '#3d5fa8', '#f7c948', 10),
    R(x - 44, y - 90, 88, 15, '#fff1d0', 5), T(x, y - 79, 10.5, 'MANIS & TELUR', '#3d5fa8'), wheels(x, y, w)],
  goods: [E(x - 32, y - 34, 22, 8, '#4a4458'), loaf(x - 32, y - 38), loaf(x + 14, y - 26), loaf(x + 26, y - 40),
    R(x - 4, y - 36, 8, 18, '#f7c948', 2), R(x - 3, y - 41, 6, 6, '#e5584a', 1), bench(x - 66, y + 26), bench(x + 60, y + 32)],
}));

// ---------- wahana tambahan ----------
add('korakora', 272, 240, 136, 170, [
  shadow(136, 184, 124, 50), E(136, 190, 112, 40, '#8a5a3c'), E(136, 184, 112, 40, '#d9a566'),
  [[56, 178], [96, 202], [176, 202], [216, 178]].map(([x, y]) => [L(`M136 26 L${x} ${y}`, '#2c5f8f', 11), L(`M136 26 L${x} ${y}`, '#4a9be0', 7)]),
  E(136, 26, 11, 11, GOLD), E(136, 26, 4, 4, RED),
  Array.from({ length: 13 }, (_, k) => { const a = (Math.PI * (k + 0.5)) / 13; return bulb(136 - Math.cos(a) * 108, 190 + Math.sin(a) * 40); }),
  plank(136, 214, 'KORA-KORA', '#2c5f8f'),
]);
add('kapal', 200, 170, 100, 8, [
  L('M100 8 L46 122 M100 8 L154 122 M100 8 L100 122', '#6a5848', 4),
  P('M8 98 Q16 128 30 140 Q100 162 170 140 Q184 128 192 98 Q166 120 100 120 Q34 120 8 98 Z', '#b8794a'),
  P('M22 128 Q100 150 178 128 Q166 144 100 150 Q34 144 22 128 Z', '#e5584a'),
  [44, 70, 100, 130, 156].map((x, k) => [E(x, 112 + (k % 4 ? 4 : 0), 8, 8, '#f4c197'), R(x - 9, 119 + (k % 4 ? 4 : 0), 18, 11, ['#e5584a', '#f7c948', '#3fb8a6', '#e86a9a', '#4a9be0'][k], 4),
    O(x - 3, 111 + (k % 4 ? 4 : 0), 1.2, 1.6, INK), O(x + 3, 111 + (k % 4 ? 4 : 0), 1.2, 1.6, INK)]),
  P('M8 98 Q2 80 16 74 Q14 88 24 96 Z', GOLD), P('M192 98 Q198 80 184 74 Q186 88 176 96 Z', GOLD),
  L('M30 134 Q100 152 170 134', GOLD, 2),
]);
add('hantu', 272, 240, 136, 170, [
  shadow(136, 190, 122, 50), box(136, 214, 98, 96, '#6a5a86', '#4d3f6b'),
  P('M30 72 L84 14 L136 52 L188 8 L242 72 L136 126 Z', '#2f2a4f'), L('M84 14 L136 124 M188 8 L136 124', '#4d3f6b', 2),
  P('M112 207 V168 Q136 138 160 168 V193 L136 207 Z', '#1d1636'), O(128, 172, 3, 4, '#d8ff6a'), O(144, 172, 3, 4, '#d8ff6a'),
  [[62, 142], [90, 156], [182, 156], [210, 142]].map(([x, y]) => [R(x - 8, y - 10, 16, 20, '#ffd873', 7), L(`M${x} ${y - 10} v20 M${x - 8} ${y} h16`, '#4d3f6b', 1.4)]),
  E(136, 92, 17, 16, '#f4f0e0'), O(129, 90, 4.5, 5, INK), O(143, 90, 4.5, 5, INK), L('M129 103 h14 M133 100 v6 M139 100 v6', INK, 1.4),
  plank(136, 214, 'RUMAH HANTU', '#5b2f6b'),
]);
add('hantu_ghost', 40, 52, 20, 26, [
  P('M5 46 V22 Q5 4 20 4 Q35 4 35 22 V46 L29 40 L24 47 L20 41 L15 47 L11 40 Z', '#eef3fa', { 'fill-opacity': 0.92 }),
  O(14, 21, 2.6, 4, INK), O(26, 21, 2.6, 4, INK), O(20, 31, 3.5, 4.5, INK),
]);

// ---------- fasilitas tambahan ----------
hut('banksampah', '#2f7d6a', '#dcefe2', 'BANK SAMPAH', [door(36, 133, '#6a4a34'),
  [[90, 142, '#3fa35c'], [104, 135, '#f7c948'], [118, 128, '#e5584a']].map(([x, y, c]) => [R(x - 6, y - 24, 13, 26, c, 3), R(x - 8, y - 28, 17, 6, dark(c, 0.2), 2), T(x + 0.5, y - 8, 9, '♻')]),
  R(96, 92, 30, 18, '#fff1d0', 3), T(111, 105, 12, 'Rp', '#2f7d4a')]);
hut('damkar', '#c4302b', '#fbe3d0', 'POS DAMKAR', [door(36, 133, '#c4302b'),
  [88, 103, 118].map((x, k) => [R(x, 112 - k * 7, 11, 28, '#e5584a', 5), R(x + 3, 106 - k * 7, 5, 7, '#56607a', 1), L(`M${x + 8} ${109 - k * 7} q8 0 6 14`, INK, 1.6)]),
  E(72, 36, 6, 6, '#f7c948')]);
hut('posko', '#3fa88f', '#f4f7ee', 'POSKO MEDIS', [door(36, 133, '#4a9be0'), R(88, 102, 30, 30, '#ffffff', 5), R(99, 106, 8, 22, '#e5584a', 1), R(92, 113, 22, 8, '#e5584a', 1)]);
hut('pendingin', '#4a9be0', '#e6f6ff', 'GUDANG ES', [P('M36 133 l22 11 v-34 l-22 -11 Z', '#bfe6f2'), L('M40 112 v14 M50 117 v14', '#4a7ab0', 2),
  [[92, 132], [112, 122]].map(([x, y]) => [box(x, y + 10, 12, 16, '#e8f8ff', '#8ecbe8'), O(x, y - 9, 3, 2, '#ffffff')]), T(98, 104, 20, '❄', '#2f7fc8')]);

const mat = (x, y, c) => [P(`M${x} ${y - 16} L${x + 32} ${y} L${x} ${y + 16} L${x - 32} ${y} Z`, c), L(`M${x - 16} ${y - 8} L${x + 16} ${y + 8} M${x + 16} ${y - 8} L${x - 16} ${y + 8}`, light(c, 0.4), 1.4),
  R(x - 11, y - 9, 22, 7, WOOD, 2), L(`M${x - 8} ${y - 2} v6 M${x + 8} ${y - 2} v6`, '#7a4d33', 2), cup(x - 2, y - 9)];
add('lesehan', 144, 170, 72, 140, [
  shadow(72, 146, 66, 32), bambooPole(72, 138, 58), mat(72, 118, '#c4473f'), mat(40, 138, '#3d7fc4'), mat(104, 138, '#2f9b6a'), mat(72, 154, '#c9891f'),
  canopy(72, 66, 52, 26, '#f7c948', '#e5584a'), plank(72, 152, 'LESEHAN', '#8a5a3c'),
]);
const sink = (x, y) => [box(x, y, 16, 22, '#eef3fa', '#8ecbe8'), E(x, y - 30, 9, 4, '#5cc8ea'), L(`M${x - 6} ${y - 32} v-12 q0 -4 7 -3 v4`, '#6a7187', 2.4), O(x + 1, y - 36, 1.4, 3, '#5cc8ea')];
add('wastafel', 144, 170, 72, 140, [
  shadow(72, 146, 62, 30), L('M44 130 V56 M100 130 V56', '#7a4d33', 4), R(38, 30, 68, 36, '#f08a4b', 10), T(72, 53, 12, 'AIR BERSIH'),
  L('M72 66 v40', '#6a7187', 3), sink(38, 140), sink(72, 156), sink(106, 140), plank(72, 154, 'CUCI TANGAN', '#2f7fc8'),
]);
add('genset', 144, 170, 72, 140, [
  shadow(72, 146, 62, 30), box(72, 164, 48, 40, '#ffd35c', '#e0a52a'),
  R(34, 122, 26, 18, '#4a4458', 3), [126, 131, 136].map(y => L(`M37 ${y} h20`, '#8a86a0', 1.6)), E(96, 128, 8, 9, '#4a4458'), L('M96 128 l4 -5', GOLD, 2),
  R(84, 78, 9, 30, '#56607a', 3), [[92, 66, 7], [101, 52, 10], [96, 36, 8]].map(([x, y, r]) => O(x, y, r, r, '#d9d6e6', 0.7)),
  T(60, 106, 16, '⚡', '#7a3f1f'), plank(72, 148, 'GENSET', '#8a5a1a'),
]);

// ---------- NPC, pengunjung tambahan, dan hiasan ----------
[{ shirt: '#8fbf4a', pants: '#3f4470', hat: '#e5584a' }, { shirt: '#c4466f', hijab: '#2f7d6a', dress: true }, { shirt: '#eef3fa', pants: '#8a5a3c', hair: '#c9c4d6' }]
  .forEach((look, n) => [0, 1, 2, 3].forEach(step => add(`walker${n + 5}_${step}`, 48, 70, 24, 64, [shadow(24, 64, 14, 5), at(24, 64, person({ ...look, step }))])));
add('npc_preman', 48, 70, 24, 64, [shadow(24, 64, 15, 5), at(24, 64, [person({ shirt: '#2f2a3f', pants: '#56566a', hat: '#c4302b' }), R(-8, -42, 16, 4.5, INK, 2), L('M-6 -26 q6 8 12 0', GOLD, 1.6)])]);
add('npc_satpol', 48, 70, 24, 64, [shadow(24, 64, 15, 5), at(24, 64, [person({ shirt: '#c9a15a', pants: '#6a5a34', hat: '#4a5f2f' }), O(-3, -23, 2.4, 2.4, GOLD), R(-8, -17, 16, 3, '#3b3050', 1)])]);
add('npc_warga', 48, 70, 24, 64, [shadow(24, 64, 15, 5), at(24, 64, [person({ shirt: '#8a7a9a', hijab: '#a0522d', dress: true, arm: 1 })])]);
add('umbul', 30, 100, 6, 96, [shadow(6, 96, 7, 3), bambooPole(6, 96, 6), P('M7 8 Q26 14 22 40 Q18 62 26 76 Q10 66 9 46 Z', '#e5584a'), P('M8 26 Q18 32 15 46 Q14 54 17 60 Q10 54 9 44 Z', '#fff1d0'), E(6, 6, 3, 3, GOLD)]);
add('beringin', 128, 132, 64, 120, [shadow(64, 120, 48, 13),
  P('M50 122 Q58 100 52 76 L76 76 Q70 100 80 122 Q64 114 50 122 Z', '#8a5a3c'), [44, 56, 74, 86].map(x => L(`M${x} 66 q-3 22 1 44`, '#a5713f', 1.6)),
  [[34, 62, 26], [94, 62, 26], [64, 40, 34], [48, 46, 26], [84, 46, 26], [64, 66, 28]].map(([x, y, r], k) => E(x, y, r, r * 0.82, k % 2 ? '#4f8a45' : '#5f9e4e')),
  leaves(54, 34, '#5f9e4e'), leaves(88, 56, '#4f8a45'), leaves(38, 60, '#4f8a45'),
]);
add('bambu', 72, 112, 36, 102, [shadow(36, 102, 24, 8), [[24, 14, -3], [36, 4, 2], [48, 20, 4]].map(([x, top, lean]) => [L(`M${x} 102 Q${x + lean} 60 ${x + lean * 2} ${top}`, '#6a9a3f', 4.5),
  [0.25, 0.5, 0.75].map(k => L(`M${x + lean * k - 4} ${102 - (102 - top) * k} h8`, '#4f7a2f', 1.6)), leaves(x + lean * 2, top + 16, '#8fbf4a'), leaves(x + lean, top + 36, '#7aa83f')])]);
add('bangku', 52, 34, 26, 24, [shadow(26, 25, 22, 7), bench(26, 20)]);
const litter = (k) => [O(14, 13, 12, 5, '#2e1a47', 0.15), P(`M${4 + k * 3} 13 l5 -7 6 3 -2 6 Z`, '#fff1d0'), E(18, 13 - k * 2, 4.5, 3, k ? '#e5584a' : '#4a9be0'), L('M8 16 l12 -4', '#d9a94e', 1.4), O(22, 16, 2.4, 1.8, '#7fbf5a')];
add('litter0', 28, 20, 14, 14, litter(0));
add('litter1', 28, 20, 14, 14, litter(1));
add('api', 40, 52, 20, 46, [O(20, 44, 17, 6, '#ff8a2a', 0.4), P('M6 40 Q2 24 14 18 Q12 28 18 26 Q14 12 24 4 Q22 18 32 22 Q40 34 32 44 Q20 52 6 40 Z', '#ff7a2a'), P('M13 40 Q12 30 20 24 Q20 32 26 30 Q32 40 24 46 Q15 46 13 40 Z', '#ffd84a')]);

icon('jagung', [cob(17, 38), cob(29, 36)]);
icon('daging', [E(16, 28, 9, 9, '#c9a08a'), E(29, 30, 9, 9, '#c9a08a'), E(23, 18, 9, 9, '#c9a08a'), O(20, 15, 3, 2, '#ffffff', 0.6)]);
icon('ayam', [stick(22, 18), stick(22, 30)]);
icon('terigu', [sack(22, 34, '#e8d3a4', '#ffffff'), loaf(29, 34)]);

const lantern = (x, y) => [O(x, y, 17, 17, '#ffb84d', 0.3), R(x - 6, y - 13, 12, 4, GOLD, 1), E(x, y, 10, 11, '#e5584a'), R(x - 6, y + 9, 12, 4, GOLD, 1)];
// ---------- warisan (akhir permainan) ----------
add('yayasan', 176, 150, 88, 122, [shadow(88, 126, 80, 32), box(88, 146, 66, 46, '#fbe9c8', '#e8c48c'),
  P('M14 62 Q50 72 88 96 L88 18 Z', '#c4462f'), P('M88 96 Q126 72 162 62 L88 18 Z', dark('#c4462f', 0.22)),
  [[40, 108], [62, 119]].map(([x, y]) => R(x - 7, y - 12, 14, 18, '#cdeaf6', 2)), door(106, 128, '#8a5a3c'), door(126, 118, '#8a5a3c'),
  E(88, 12, 6, 6, GOLD), plank(88, 130, 'YAYASAN', '#8a5a1a')]);
add('museum', 190, 160, 95, 130, [shadow(95, 134, 88, 36), box(95, 156, 74, 50, '#f4f0e0', '#d9d2c0'),
  P('M16 66 L95 14 L174 66 Q134 88 95 104 Q56 88 16 66 Z', '#7a56c9'), L('M95 16 L95 102', light('#7a56c9', 0.4), 3),
  [32, 52, 72].map((x, k) => R(x - 5, 88 + k * 10, 10, 36, '#fff8e6', 3)), [118, 138, 158].map((x, k) => R(x - 5, 108 - k * 10, 10, 36, '#e8e2d0', 3)),
  lantern(95, 62), plank(95, 140, 'MUSEUM', '#5b449e')]);
add('menara', 120, 250, 60, 222, [shadow(60, 224, 52, 22), box(60, 246, 42, 30, '#d9a566', '#8a4a5f'),
  [[42, 208], [78, 208]].map(([x, y]) => L(`M${x} ${y} L60 52`, '#7a4d33', 7)), [180, 148, 116].map(y => L(`M${60 - (y - 52) / 9} ${y} h${(y - 52) / 4.5}`, GOLD, 4)),
  O(60, 52, 46, 50, '#ffb84d', 0.28), E(60, 52, 32, 36, '#e5584a'), [-20, -10, 0, 10, 20].map(dx => L(`M${60 + dx * 0.6} 18 Q${60 + dx * 1.6} 52 ${60 + dx * 0.6} 86`, GOLD, 1.8)),
  R(44, 10, 32, 9, GOLD, 3), R(44, 85, 32, 9, GOLD, 3), L('M60 94 v18', RED, 3), P('M52 108 h16 l-3 18 h-10 Z', RED), E(60, 6, 5, 5, GOLD), plank(60, 226, 'LENTERA', '#a92f27')]);

// ---------- arah hadap dan pintu blok (ditimpa sprite 3D) ----------
const SHIRTS = ['#f08a4b', '#e86a9a', '#4a9be0', '#ffcf4a', '#3fb8a6', '#8fbf4a', '#c4466f', '#eef3fa'];
const figure = (shirt, step) => [shadow(24, 64, 14, 5), at(24, 64, person({ shirt, step }))];
SHIRTS.forEach((shirt, n) => {
  add(`walker${n}_4`, 48, 70, 24, 64, figure(shirt, null));
  [0, 1, 2, 3, 4].forEach(step => add(`walker${n}_up_${step}`, 48, 70, 24, 64, figure(shirt, step === 4 ? null : step)));
});
[0, 1, 2, 3, 4].forEach(step => add(`porter_up_${step}`, 48, 86, 24, 80, [shadow(24, 80, 14, 5), at(24, 80, person({ shirt: '#43a047', step: step === 4 ? null : step }))]));
add('porter_4', 48, 86, 24, 80, [shadow(24, 80, 14, 5), at(24, 80, person({ shirt: '#43a047' }))]);
[['pintu_masuk', 'MASUK', '#2f7d4a'], ['pintu_keluar', 'KELUAR', '#b0362a']].forEach(([name, label, color]) =>
  add(name, 120, 130, 60, 100, [bambooPole(34, 87, 30), bambooPole(86, 113, 56), plank(60, 34, label, color)]));

pages.forEach(({ out, height }, n) => fs.writeFileSync(`${__dirname}/sheet-${n}.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET_W}" height="${height}" viewBox="0 0 ${SHEET_W} ${height}">` +
  `<defs>${[...grads.values()].join('')}</defs>${out.join('\n')}</svg>`));
fs.writeFileSync(__dirname + '/frames.json', JSON.stringify(frames));
console.log(pages.length, 'lembar', Object.keys(frames).length, 'frame');
