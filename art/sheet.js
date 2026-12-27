// Menyusun semua aset jadi satu lembar SVG. Setelah diedit: `node art/sheet.js`,
// ekspor art/sheet.svg ke art/sheet.png (skala 2) lewat VectorCraft, lalu `node art/pack.js`.
const fs = require('fs');
const INK = '#2b2150';
const out = [];

const attrs = o => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');
const el = (tag, o) => `<${tag} ${attrs({ stroke: INK, 'stroke-width': 1.6, 'stroke-linejoin': 'round', ...o })}/>`;
const poly = (pts, fill, o = {}) => el('path', { d: 'M' + pts.map(p => p.join(' ')).join(' L') + ' Z', fill, ...o });
const rect = (x, y, w, h, fill, rx = 0) => el('rect', { x, y, width: w, height: h, fill, rx });
const oval = (cx, cy, rx, ry, fill, o = {}) => el('ellipse', { cx, cy, rx, ry, fill, ...o });
const line = (x1, y1, x2, y2, color = INK, width = 2) =>
  el('line', { x1, y1, x2, y2, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' });
const text = (x, y, size, value, fill = '#fff4da') =>
  `<text x="${x}" y="${y}" font-family="Arial" font-weight="bold" font-size="${size}" text-anchor="middle" fill="${fill}">${value}</text>`;
const shadow = (x, y, rx, ry) => oval(x, y, rx, ry, '#000000', { stroke: 'none', 'fill-opacity': 0.2 });
const cell = (x, y, body) => out.push(`<g transform="translate(${x} ${y})">${body.join('')}</g>`);

// Kotak isometrik: (x, y) sudut depan bawah, w setengah lebar, h tinggi.
function box(x, y, w, h, top, left, right) {
  const d = w / 2;
  return [
    poly([[x - w, y - d], [x, y], [x, y - h], [x - w, y - d - h]], left),
    poly([[x, y], [x + w, y - d], [x + w, y - d - h], [x, y - h]], right),
    poly([[x, y - h], [x + w, y - d - h], [x, y - 2 * d - h], [x - w, y - d - h]], top),
  ].join('');
}

// Atap limas bergaris dengan rumbai; (x, y) sudut depan tepi atap.
function awning(x, y, w, h, color, light = '#fff4da') {
  const d = w / 2, peak = [x, y - d - h], parts = [];
  [[[x - w, y - d], [x, y]], [[x, y], [x + w, y - d]]].forEach(([a, b], side) => {
    for (let n = 0; n < 5; n++) {
      const at = k => [a[0] + (b[0] - a[0]) * k / 5, a[1] + (b[1] - a[1]) * k / 5];
      const p = at(n), q = at(n + 1), fill = n % 2 ? light : color;
      parts.push(poly([p, q, peak], fill));
      parts.push(el('path', { d: `M${p} Q${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2 + 12} ${q} Z`, fill }));
    }
    if (side) parts.push(poly([a, b, peak], '#000000', { stroke: 'none', 'fill-opacity': 0.14 }));
  });
  parts.push(oval(x, peak[1], 4, 4, '#ffd35c'));
  return parts.join('');
}

// Orang menghadap depan, kaki di (x, y).
function person(x, y, { shirt, pants = '#3b3f6b', skin = '#f0bd8c', hair = '#3a2a20', hat, hijab, s = 1, legs = true }) {
  const p = [
    ...(legs ? [rect(-7, -12, 5, 12, pants, 2), rect(2, -12, 5, 12, pants, 2)] : []),
    rect(-13, -30, 5, 15, shirt, 2.5), rect(8, -30, 5, 15, shirt, 2.5),
    rect(-9, -32, 18, 22, shirt, 6),
  ];
  if (hijab) p.push(el('path', { d: 'M-13 -26 Q-15 -56 0 -55 Q15 -56 13 -26 Q0 -33 -13 -26 Z', fill: hijab }));
  p.push(oval(0, -41, 9, 10, skin));
  if (!hijab) p.push(el('path', { d: 'M-9.5 -42 Q-10 -54 0 -52.5 Q10 -54 9.5 -42 Q3 -48 -9.5 -42 Z', fill: hair }));
  if (hat) p.push(el('path', { d: 'M-9 -47 L-8 -55 Q0 -58 8 -55 L9 -47 Q0 -50 -9 -47 Z', fill: hat }));
  p.push(oval(-3.5, -41, 1.3, 1.6, INK, { stroke: 'none' }), oval(3.5, -41, 1.3, 1.6, INK, { stroke: 'none' }));
  p.push(el('path', { d: 'M-3 -36 Q0 -33.5 3 -36', fill: 'none' }));
  return `<g transform="translate(${x} ${y}) scale(${s})">${p.join('')}</g>`;
}

const sign = (label, color) => [rect(44, 140, 72, 18, color, 4), text(80, 153.5, 12, label)].join('');
const wheel = (x, y) => oval(x, y, 9, 11, '#4a3b36') + oval(x, y, 3.5, 4.5, '#d9c9b0');

// Gerobak: dasar lapak makanan. Penjual berdiri di belakang meja.
const cart = (color, dark, label, goods, seller) => [
  shadow(80, 128, 62, 26),
  line(34, 108, 34, 34, '#8d6a4f', 4), line(126, 108, 126, 34, '#8d6a4f', 4),
  box(80, 140, 52, 28, '#f3d9ae', color, dark),
  person(80, 95, { ...seller, legs: false }),
  ...goods,
  wheel(38, 116), wheel(122, 116),
  awning(80, 42, 58, 12, color),
  sign(label, dark),
];

// Baris 0: lapak (jangkar di 80,115 = tengah petak).
const cup = (x, y) => poly([[x - 6, y - 16], [x + 6, y - 16], [x + 4, y], [x - 4, y]], '#c98a3d') +
  rect(x - 7, y - 19, 14, 4, '#fff4da', 1) + line(x + 1, y - 19, x + 5, y - 28, '#e05d44', 2);
cell(0, 0, cart('#2a9d8f', '#1f776d', 'ES TEH', [
  rect(48, 74, 24, 28, '#d8f3ff', 6), rect(50, 84, 20, 16, '#c98a3d', 4), rect(46, 70, 28, 6, '#1f776d', 2),
  cup(92, 108), cup(108, 101),
], { shirt: '#f4a261' }));

const puff = (x, y, color) => line(x, y, x, y + 18, '#fff4da', 2.5) +
  oval(x - 5, y, 7, 7, color) + oval(x + 5, y, 7, 7, color) + oval(x, y - 6, 8, 8, color);
cell(160, 0, cart('#e76f9a', '#b84a74', 'GULALI', [
  puff(50, 80, '#ffb3d1'), puff(106, 82, '#a8d8ff'), puff(122, 74, '#ffe08a'),
], { shirt: '#7b5cd6', hijab: '#5ec2b7' }));

const skewer = (x, y) => line(x, y - 22, x, y, '#8d6a4f', 2) +
  [0, 1, 2].map(n => oval(x, y - 21 + n * 7, 4, 4, '#e8c9a0')).join('');
cell(320, 0, cart('#e05d44', '#a93e2a', 'CILOK', [
  rect(46, 82, 34, 22, '#b9c2cf', 4), oval(63, 82, 17, 6, '#dbe2ea'), oval(63, 75, 4, 3, '#4a3b36'),
  el('path', { d: 'M52 68 q-6 -7 0 -13 M66 66 q-6 -8 0 -14', fill: 'none', stroke: '#ffffff', 'stroke-width': 3 }),
  skewer(94, 108), skewer(104, 103), skewer(114, 98),
], { shirt: '#90be6d', hat: '#2b2150' }));

const balloon = (x, y, color) => line(x, y + 9, 120, 96, INK, 1) + oval(x, y, 8, 10, color);
cell(480, 0, cart('#7b5cd6', '#5941a8', 'MAINAN', [
  poly([[56, 72], [70, 86], [56, 104], [42, 86]], '#ffd35c'), line(56, 72, 56, 104, INK, 1), line(42, 86, 70, 86, INK, 1),
  oval(94, 102, 9, 9, '#e05d44'), rect(104, 88, 13, 13, '#4895ef', 2),
  balloon(128, 52, '#e05d44'), balloon(142, 62, '#4895ef'), balloon(132, 74, '#ffd35c'),
], { shirt: '#e05d44' }));

const horse = (x, y, color) => line(x, 58, x, y + 12, '#ffd35c', 2.5) +
  oval(x, y, 11, 6, color) + oval(x + 9, y - 8, 4.5, 6.5, color) + line(x - 6, y + 4, x - 9, y + 12, color, 3) +
  line(x + 6, y + 4, x + 9, y + 12, color, 3);
cell(640, 0, [
  shadow(80, 126, 66, 28),
  box(80, 144, 60, 12, '#e8c48c', '#a9744f', '#8a5a3c'),
  rect(74, 48, 12, 66, '#fff4da', 3),
  horse(58, 86, '#e05d44'), horse(102, 86, '#4895ef'), horse(36, 100, '#fff4da'), horse(122, 100, '#90be6d'),
  horse(80, 106, '#e76f9a'),
  awning(80, 70, 66, 30, '#f2a541'),
  sign('KOMIDI', '#b06a14'),
]);

// Baris 1: pohon dan rumah (jangkar di 80,150).
const tree = (leaf, mid, light) => [
  shadow(80, 150, 28, 10), rect(75, 120, 10, 30, '#8a5a3c', 3),
  oval(80, 100, 30, 28, leaf), oval(72, 90, 21, 20, mid), oval(66, 84, 10, 9, light, { stroke: 'none' }),
];
cell(0, 180, tree('#2f7045', '#40925a', '#6cbd78'));
cell(160, 180, tree('#48793a', '#619a48', '#9ac96a'));
const house = (roof, wall, shade) => [
  shadow(80, 134, 60, 24), box(80, 154, 50, 34, wall, wall, shade),
  poly([[25, 93], [80, 120], [80, 62]], roof), poly([[80, 120], [135, 93], [80, 62]], roof),
  poly([[80, 120], [135, 93], [80, 62]], '#000000', { stroke: 'none', 'fill-opacity': 0.18 }),
  poly([[94, 147], [108, 140], [108, 116], [94, 123]], '#6b4a34'),
  poly([[42, 118], [58, 126], [58, 112], [42, 104]], '#ffe08a'),
];
cell(320, 180, house('#c0503f', '#f0e2c6', '#cbb994'));
cell(480, 180, house('#3f74b5', '#f0e2c6', '#cbb994'));
cell(640, 180, house('#46855c', '#f6d9c4', '#d3b098'));

// Baris 2: pengunjung (jangkar kaki di 80,150) dan motor.
[
  { shirt: '#f4a261' },
  { shirt: '#e76f9a', hijab: '#7b5cd6', pants: '#5b3a6b' },
  { shirt: '#4895ef', hat: '#2b2150', pants: '#4a4a4a' },
  { shirt: '#ffd35c', s: 1.1, pants: '#a93e2a' },
].forEach((look, n) => cell(n * 160, 360, [shadow(80, 150, 16, 6), person(80, 150, { ...look, s: look.s ? 1.1 : 1.3 })]));
cell(640, 360, [
  shadow(80, 150, 36, 9),
  oval(54, 138, 12, 12, '#3a3340'), oval(54, 138, 5, 5, '#cfd5de'),
  oval(108, 138, 12, 12, '#3a3340'), oval(108, 138, 5, 5, '#cfd5de'),
  el('path', { d: 'M48 130 Q52 112 74 116 L88 126 L94 106 L108 108 L114 130 Q100 124 94 136 L68 138 Z', fill: '#d64550' }),
  rect(54, 108, 30, 9, '#2b2150', 4), line(100, 108, 94, 96, INK, 3), line(88, 97, 102, 95, INK, 3),
]);

// Baris 3: gapura (320 x 180, jangkar 160,165) dan bianglala (320 x 360, jangkar 160,330).
const pillar = x => rect(x - 12, 60, 24, 105, '#c0503f', 3) + [78, 106, 134].map(y => rect(x - 12, y, 24, 9, '#ffd35c')).join('');
cell(0, 540, [
  shadow(70, 165, 22, 7), shadow(250, 165, 22, 7), pillar(70), pillar(250),
  el('path', { d: 'M52 70 Q160 -6 268 70 L268 98 Q160 34 52 98 Z', fill: '#ffd35c' }),
  text(160, 58, 23, 'PASAR MALAM', INK),
  ...[...Array(9)].map((_, n) => oval(76 + n * 21, 92 - Math.sin(n / 8 * Math.PI) * 27, 5, 6, ['#fff4da', '#e76f9a', '#5ec2b7'][n % 3])),
]);
const gondolas = ['#e05d44', '#ffd35c', '#2a9d8f', '#e76f9a', '#4895ef', '#90be6d', '#f2a541', '#7b5cd6'];
const spot = n => [160 + Math.cos(n * Math.PI / 4) * 118, 150 + Math.sin(n * Math.PI / 4) * 118];
cell(360, 540, [
  shadow(160, 330, 118, 22),
  line(160, 150, 92, 330, '#6a5a9a', 9), line(160, 150, 228, 330, '#6a5a9a', 9), line(116, 268, 204, 268, '#6a5a9a', 5),
  el('circle', { cx: 160, cy: 150, r: 118, fill: 'none', stroke: '#8d7bc0', 'stroke-width': 7 }),
  el('circle', { cx: 160, cy: 150, r: 74, fill: 'none', stroke: '#8d7bc0', 'stroke-width': 3 }),
  ...gondolas.map((_, n) => line(160, 150, ...spot(n), '#8d7bc0', 3)),
  ...gondolas.map((color, n) => {
    const [x, y] = spot(n);
    return rect(x - 16, y - 2, 32, 24, color, 8) + rect(x - 11, y + 2, 22, 9, '#fff4da', 3) + oval(x, y, 4, 4, '#ffd35c');
  }),
  oval(160, 150, 16, 16, '#ffd35c'),
]);

fs.writeFileSync(__dirname + '/sheet.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="900" viewBox="0 0 800 900">${out.join('\n')}</svg>`);
