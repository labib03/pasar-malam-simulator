// Denah peta, warna kota, dan cahaya sepanjang hari.
import * as Phaser from 'phaser';
import { BLOCK_SIZE, LAYOUT, blockOf } from '../rules/places.js';

// Denah: dua blok di utara jalan, dua di selatan, parkiran di timur, sungai paling selatan.
export const COURIER_FROM = -7, COURIER_STOP = 10;

export const BW = 15, BH = 11, ROAD = [13, 14], RIVER = 30, PARK = { c: 35, r: 4, w: 6, h: 6 };

export const BLOCK_AT = [{ c: 1, r: 0 }, { c: 18, r: 0 }, { c: 1, r: 17 }, { c: 18, r: 17 },
  { c: 35, r: 0 }, { c: 35, r: 17 }, { c: 52, r: 0 }, { c: 52, r: 17 },
  { c: 69, r: 0 }, { c: 69, r: 17 }, { c: 86, r: 0 }, { c: 86, r: 17 }];

// Warna tanah dan hiasan tiap kota.
export const LOOK = [
  { grass: [0x7db05f, 0x80b362, 0x7aad5d, 0x83b665], lot: [0xd3b587, 0xd6b98c, 0xd0b183], water: 0x4a97c9, shore: 0x6fb8d6, deco: ['tree0', 'tree0', 'tree1'] },
  { grass: [0xd9c98e, 0xddce94, 0xd5c489, 0xc8cf84], lot: [0xe8d3a4, 0xebd7aa, 0xe4ce9d], water: 0x2aa6c4, shore: 0x8fe0e0, deco: ['tree1', 'tree1', 'tree1', 'tree0'] },
  { grass: [0x8fa08a, 0x93a48e, 0x8b9c86, 0x97a892], lot: [0xbfb6ac, 0xc3bab0, 0xbbb2a8], water: 0x5580a8, shore: 0x86a9c4, deco: ['tower0', 'tower1', 'tree0', 'tree0'] },
  { grass: [0x6fae7a, 0x73b27e, 0x6baa76, 0x77b682], lot: [0xd8a98a, 0xdcae90, 0xd4a485], water: 0x3f8fa8, shore: 0x77c2c2, deco: ['tower0', 'tree1', 'tree1', 'tree0'] },
  { grass: [0x9bb05a, 0x9fb45e, 0x97ac56, 0xa3b862], lot: [0xd9a46c, 0xdda972, 0xd59f66], water: 0x6a8f6a, shore: 0x9dc29a, deco: ['tree1', 'tree0', 'tower1', 'house0'] },
  { grass: [0x7a9f86, 0x7ea38a, 0x769b82, 0x82a78e], lot: [0xc9b8c4, 0xcdbcc8, 0xc5b4c0], water: 0x4f7fa0, shore: 0x8ab8c8, deco: ['tower0', 'tower1', 'bambu', 'house1'] },
  { grass: [0x6f8f80, 0x739384, 0x6b8b7c, 0x779788], lot: [0xb9bccb, 0xbdc0cf, 0xb5b8c7], water: 0x2f6f9a, shore: 0x6fa8c8, deco: ['tower0', 'tower1', 'tower0', 'tree1'] },
];

export const blockRect = b => ({ ...BLOCK_AT[b], w: BW, h: BH });

export const plotRect = i => {
  const b = BLOCK_AT[blockOf(i)], [c, r, n] = LAYOUT[i % BLOCK_SIZE];
  return { c: b.c + c, r: b.r + r, w: n, h: n };
};

// Cahaya sepanjang hari: [menit, warna, kepekatan].
export const LIGHT = [[360, 0xffa45c, 0.2], [450, 0xffd9a0, 0.04], [720, 0xffffff, 0], [930, 0xffd9a0, 0.03],
  [1035, 0xff7a2f, 0.22], [1095, 0x5a2a6e, 0.36], [1170, 0x141a4d, 0.48], [1440, 0x0c1038, 0.55]];

export function lightAt(t) {
  const n = Math.max(1, LIGHT.findIndex(k => k[0] >= t));
  const [t0, c0, a0] = LIGHT[n - 1], [t1, c1, a1] = LIGHT[n], p = Phaser.Math.Clamp((t - t0) / (t1 - t0), 0, 1);
  const mix = shift => Math.round(((c0 >> shift) & 255) * (1 - p) + ((c1 >> shift) & 255) * p) << shift;
  return { color: mix(16) | mix(8) | mix(0), alpha: a0 + (a1 - a0) * p };
}
