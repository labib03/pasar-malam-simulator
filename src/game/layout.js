// Denah peta, warna kota, dan cahaya sepanjang hari.
import * as Phaser from 'phaser';

import { BH, BLOCK_AT, BW, ROAD, plotRect } from './routes.js';

export { BH, BLOCK_AT, BW, ROAD, plotRect };

export const COURIER_FROM = -7, COURIER_STOP = BW - 1;
// Gapura jalan di celah antara blok pertama dan kedua; tiangnya di kedua trotoar.
export const GATE = { c: BW + 3, r: ROAD[1], half: 1.7 }; // tengah celah blok pertama dan kedua
export const RIVER = ROAD[1] + BH + 8;
// Komplek Ikon Dunia di barat Balai.
export const ICON_PARK = { c: -29, r: -1, w: 18, h: 13 };
// Parkiran di barat daya, seberang jalan dari Balai.
export const LOTS = { motor: { c: -13, r: ROAD[1] + 3, w: 11, h: 6 }, mobil: { c: -13, r: ROAD[1] + 11, w: 11, h: 7 } };

// Lapangan Acara di barat daya, seberang jalan dari Komplek Ikon Dunia.
export const FIELD = { c: -29, r: ROAD[1] + 3, w: 14, h: 13 };

// Warna tanah dan hiasan tiap kota.
export const LOOK = [
  { grass: [0xb0db6a, 0xb4de70, 0xacd866, 0xb8e076], lot: [0xf6dcc0, 0xf9e2c8, 0xf3d6b8], water: 0x7fd0ee, shore: 0xbfe9f5, deco: ['tree0', 'tree0', 'tree1'] },
  { grass: [0xf3e3a8, 0xf6e7b0, 0xf0dfa0, 0xdcea94], lot: [0xfbecc8, 0xfdf0d0, 0xf9e8c0], water: 0x6fd6e4, shore: 0xbdf0ee, deco: ['tree1', 'tree1', 'tree1', 'tree0'] },
  { grass: [0xbcdcae, 0xc0dfb3, 0xb8d9a9, 0xc4e2b8], lot: [0xe8e0ee, 0xece5f2, 0xe4dbeb], water: 0x8fb8e8, shore: 0xc6daf4, deco: ['tower0', 'tower1', 'tree0', 'tree0'] },
  { grass: [0xa2dfae, 0xa6e1b3, 0x9edca9, 0xaae3b8], lot: [0xf8d2bd, 0xfad8c5, 0xf5ccb5], water: 0x74c8d8, shore: 0xb8e8e6, deco: ['tower0', 'tree1', 'tree1', 'tree0'] },
  { grass: [0xcade7a, 0xcee180, 0xc6db74, 0xd2e486], lot: [0xf8cc9a, 0xfad2a4, 0xf5c690], water: 0x9ccc9c, shore: 0xcce6c8, deco: ['tree1', 'tree0', 'tower1', 'house0'] },
  { grass: [0xaed8bc, 0xb2dbc1, 0xaad5b7, 0xb6dec6], lot: [0xeedae8, 0xf1dfec, 0xebd5e4], water: 0x84b2e2, shore: 0xbed8f2, deco: ['tower0', 'tower1', 'bambu', 'house1'] },
  { grass: [0xa0cebc, 0xa4d1c1, 0x9ccbb7, 0xa8d4c6], lot: [0xe0e3f4, 0xe4e7f6, 0xdcdff2], water: 0x6eaadc, shore: 0xb0d6f0, deco: ['tower0', 'tower1', 'tower0', 'tree1'] },
];

export const blockRect = b => ({ ...BLOCK_AT[b], w: BW, h: BH });

// Cahaya sepanjang hari: [menit, warna, kepekatan].
export const LIGHT = [[360, 0xffa45c, 0.2], [450, 0xffd9a0, 0.04], [720, 0xffffff, 0], [930, 0xffd9a0, 0.03],
  [1035, 0xff8a3f, 0.14], [1095, 0x6a3a86, 0.22], [1170, 0x252a80, 0.3], [1440, 0x1a2066, 0.36]];

export function lightAt(t) {
  const n = Math.max(1, LIGHT.findIndex(k => k[0] >= t));
  const [t0, c0, a0] = LIGHT[n - 1], [t1, c1, a1] = LIGHT[n], p = Phaser.Math.Clamp((t - t0) / (t1 - t0), 0, 1);
  const mix = shift => Math.round(((c0 >> shift) & 255) * (1 - p) + ((c1 >> shift) & 255) * p) << shift;
  return { color: mix(16) | mix(8) | mix(0), alpha: a0 + (a1 - a0) * p };
}
