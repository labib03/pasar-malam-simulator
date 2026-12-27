// Menyusun semua aset jadi satu lembar SVG + frames.json.
// Alur: `node art/sheet.js` -> ekspor sheet.svg ke sheet.png (skala 2) di VectorCraft -> `node art/pack.js`.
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
  `<text x="${x}" y="${y}" font-family="Arial" font-weight="bold" font-size="${size}" text-anchor="middle" fill="${c}">${value}</text>`;
const shadow = (x, y, rx, ry) => O(x, y, rx, ry, '#2e1a47', 0.14) + O(x, y, rx * 0.72, ry * 0.72, '#2e1a47', 0.14);
const at = (x, y, body, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${[body].flat(9).join('')}</g>`;

// Penyusunan rak: frame = [x, y, lebar, tinggi, jangkarX, jangkarY].
const SHEET_W = 1400, frames = {}, out = [];
let cx = 0, cy = 0, rowH = 0;
function add(name, w, h, ax, ay, body) {
  if (cx + w > SHEET_W) { cx = 0; cy += rowH + 4; rowH = 0; }
  frames[name] = [cx, cy, w, h, ax, ay];
  out.push(`<g transform="translate(${cx} ${cy})">${[body].flat(9).join('')}</g>`);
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

// ---------- kios pasar induk: atap genteng seng, rak bertingkat ----------
const sack = (x, y, fill, grain) => [P(`M${x - 10} ${y - 16} Q${x - 15} ${y} ${x - 9} ${y + 2} Q${x} ${y + 5} ${x + 9} ${y + 2} Q${x + 15} ${y} ${x + 10} ${y - 16} Z`, fill),
  E(x, y - 16, 10.5, 4.5, grain), [[-4, -17], [3, -18], [0, -15], [6, -16]].map(([dx, dy]) => O(x + dx, y + dy, 2, 1.5, light(grain, 0.4)))];
const jerry = (x, y, c) => [P(`M${x - 10} ${y - 30} h13 l7 7 v23 q0 3 -3 3 h-17 q-3 0 -3 -3 v-27 q0 -3 3 -3 Z`, c), L(`M${x - 7} ${y - 33} h8`, dark(c, 0.3), 3.5), L(`M${x - 7} ${y - 16} l12 9 M${x + 5} ${y - 16} l-12 9`, light(c, 0.35), 2)];
[['SEMBAKO', '#1f9b8a'], ['BAHAN MASAK', '#d9573c'], ['GROSIR MAINAN', '#7a56c9'], ['SOLAR', '#56607a']].forEach(([label, color], n) =>
  stall(`vendor${n}`, 3, label, color, (x, y, w, front) => ({
    base: [bambooPole(x - w - 4, y - 14, y - 96), bambooPole(x + w + 4, y - 14, y - 96),
      R(x - w + 4, y - 88, 2 * w - 8, 52, '#e8c48c', 4), [-70, -52].map(dy => L(`M${x - w + 8} ${y + dy} h${2 * w - 16}`, '#a5713f', 4)),
      Array.from({ length: 7 }, (_, k) => [R(x - w + 10 + k * 13, y - 85, 9, 13, ['#e5584a', '#f7c948', '#4a9be0', '#7fbf5a'][(k + n) % 4], 2),
        R(x - w + 10 + k * 13, y - 66, 9, 12, ['#3fb8a6', '#e86a9a', '#f08a4b'][(k + n) % 3], 3)]),
      counter(x, front, w, color),
      P(`M${x - w - 18} ${y - 90} L${x - w - 4} ${y - 122} Q${x} ${y - 130} ${x + w + 4} ${y - 122} L${x + w + 18} ${y - 90} Q${x} ${y - 80} ${x - w - 18} ${y - 90} Z`, color),
      [-3, -2, -1, 0, 1, 2, 3].map(k => L(`M${x + k * 15} ${y - 125 + Math.abs(k)} L${x + k * 19} ${y - 86 + Math.abs(k) * 1.2}`, dark(color, 0.3), 1.8))],
    goods: n === 3 ? [jerry(x - 30, y - 20, '#4a9be0'), jerry(x - 4, y - 14, '#e5584a'), jerry(x + 28, y - 24, '#f7c948')]
      : [sack(x - 30, y - 24, '#d9b36c', ['#fff1d0', '#e5584a', '#ff8fb4'][n]), sack(x - 3, y - 14, '#c99a58', ['#c98a32', '#7fbf5a', '#4a9be0'][n]), sack(x + 27, y - 26, '#d9b36c', ['#ffffff', '#f7c948', '#7fbf5a'][n])],
  })));

// ---------- kendaraan ----------
// Digambar tampak samping (depan di kanan), lalu dimiringkan mengikuti sumbu jalan isometrik.
const tyre = x => [E(x, 56, 11, 11, '#3b3050'), E(x, 56, 6, 6, '#cfd6e4'), O(x, 56, 2, 2, '#5a5470'), L(`M${x - 4} 56h8 M${x} 52v8`, '#8a86a0', 0.9)];
const scooter = c => [tyre(16), tyre(72),
  L('M71 55 L63 24', '#6a6480', 4),
  P('M62 47 Q72 39 84 51 Q76 48 62 53 Z', c),
  P('M4 49 C3 37 14 31 27 32 L40 33 C45 35 46 44 51 49 L62 49 C62 38 58 28 60 22 Q64 17 69 21 C70 34 74 40 72 46 C66 47 62 52 61 58 L30 58 C28 46 14 43 4 49 Z', c),
  F('M9 41 Q17 34 30 36 Q18 37 11 45 Z', '#ffffff', 0.45), L('M33 55.5 L58 55.5', '#3b3050', 3),
  P('M11 32 Q11 27 19 27 L39 28 Q45 29 42 33 L15 34 Q11 34 11 32 Z', '#3b3050'),
  L('M63 23 L58 15', '#6a6480', 3), L('M54 15 L64 13', '#3b3050', 4.5), E(69, 25, 4, 4.8, '#ffe9a0'), E(6, 43, 2.6, 3.4, RED)];
// Pengendara duduk, tampak samping: paha mendatar, kaki di pijakan, tangan di setang.
const limbPath = (d, c, w) => [L(d, dark(c, 0.45), w + 1.8), L(d, c, w)];
const driver = (jacket, helmet, pants = '#3f4470') => [
  limbPath('M24 28 Q36 27 47 33', pants, 8), limbPath('M47 33 L49 49', pants, 7), E(52, 52, 6, 3.4, '#5b3a35'),
  P('M19 30 C17 16 24 6 35 7 C43 8 44 16 39 22 L31 31 Q24 34 19 30 Z', jacket),
  F('M23 24 Q23 13 31 10 Q27 18 27 27 Z', '#ffffff', 0.25),
  limbPath('M34 13 Q39 23 47 22 L57 15', jacket, 5.5), E(58, 15, 2.8, 2.8, '#f4c197'),
  E(39, -2, 10, 10, '#f4c197'), O(45, -1, 1.5, 2.1, INK), O(44, 3.5, 2.2, 1.4, '#ff7a6b', 0.45), L('M46 5 q2 0.5 3 -0.8', '#8a3f3a', 1.1), O(49, 0.5, 1.6, 1.5, '#f4c197'),
  P('M28 2 C24 -16 52 -18 51 -4 Q46 -7 41 -5 Q37 -4 36 4 Q31 7 28 2 Z', helmet), F('M31 -5 Q34 -13 43 -12 Q36 -9 34 -3 Z', '#ffffff', 0.4),
  L('M36 4 Q39 8 44 8', '#3b3050', 1.2),
];
const tilted = (slope, body) => `<g transform="matrix(1 ${slope} 0 1 4 ${33 - slope * 44})">${[body].flat(9).join('')}</g>`;
const parcel = [R(-3, 8, 25, 23, '#2fa56a', 5), L('M1 15 h17 M9.5 9 v21', '#fff1d0', 2.4), E(9.5, 19, 4, 4, GOLD)];
[['', 0.5], ['_up', -0.5]].forEach(([suffix, slope]) => {
  add(`rider${suffix}`, 96, 132, 48, 100, [shadow(48, 100, 34, 11), tilted(slope, [scooter('#e5584a'), driver('#f08a4b', '#2f9b8a')])]);
  add(`courier${suffix}`, 96, 132, 48, 100, [shadow(48, 100, 34, 11), tilted(slope, [scooter('#2fa56a'), parcel, driver('#43a047', '#1f6b3a')])]);
});
add('courierbike', 96, 132, 48, 100, [shadow(48, 100, 34, 11), tilted(0.5, [scooter('#2fa56a'), parcel])]);
add('motor', 96, 132, 48, 100, [shadow(48, 100, 34, 11), tilted(0.5, scooter('#e5584a'))]);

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

const height = cy + rowH;
fs.writeFileSync(__dirname + '/sheet.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET_W}" height="${height}" viewBox="0 0 ${SHEET_W} ${height}">` +
  `<defs>${[...grads.values()].join('')}</defs>${out.join('\n')}</svg>`);
fs.writeFileSync(__dirname + '/frames.json', JSON.stringify(frames));
console.log(SHEET_W, height, Object.keys(frames).length, 'frame');
