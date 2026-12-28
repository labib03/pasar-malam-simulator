// Tanah, jalan, dan sungai bergaya diorama: bidang tenang, serat halus, dan tepi bertebal.
// Digambar sekali ke satu tekstur (lihat paintGround).
import * as Phaser from 'phaser';
import { corners, inRect, iso } from './iso.js';
import { BLOCK_AT, ICON_PARK, LOTS, RIVER, ROAD, blockRect } from './layout.js';
import { ui } from '../ui/core.js';

const ASPHALT = 0xb58c84, PAVING = 0xf4e7dc, SLAB = 8;

// Campur dua warna; k = bagian warna kedua.
const mix = (a, b, k) => [16, 8, 0].reduce((out, s) => out | (Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s), 0);

export const groundMethods = {
  drawMap() {
    const west = -32, east = this.edge + 14, south = RIVER + 6;
    this.cameras.main.setBackgroundColor(this.look.grass[0]); // di luar lantai tetap sewarna rumput kota
    this.paintGround('ground', this.bounds, [west, east, -8, south], (c, r) => {
      if (ROAD.includes(r)) return ASPHALT;
      if (r === ROAD[0] - 1 || r === ROAD[1] + 1) return PAVING;
      // Sungai makin dalam makin pekat.
      if (r >= RIVER) return r === RIVER ? this.look.shore : mix(this.look.water, 0x2f6f9e, Math.min(0.45, (r - RIVER - 1) * 0.08));
      if (BLOCK_AT.slice(0, this.blocks).some((b, n) => inRect({ c, r }, blockRect(n)))) return mix(this.look.lot[0], 0xffffff, 0.3);
      if (ui.state.city < 2 && r <= -3) return (c + 999) % 5 ? (r % 2 ? 0xc3e27c : 0xbcde76) : 0xcfa686; // sawah berpematang
      return this.look.grass[0];
    }, g => this.groundDetails(g, west, east, south));
  },

  // Noda di lantai; hanya muncul kalau pasar atau lapaknya kotor.
  stain(g, rnd, x, y, size) {
    for (let k = 0; k < 4; k++) {
      const w = size * rnd.realInRange(0.35, 0.8);
      g.fillStyle(rnd.pick([0x6b4a2a, 0x7a6a3a, 0x54402c]), 0.2)
        .fillEllipse(x + rnd.between(-size, size) * 0.4, y + rnd.between(-size, size) * 0.2, w, w * 0.5);
    }
  },

  groundDetails(g, west, east, south) {
    const rnd = new Phaser.Math.RandomDataGenerator(['tanah']);
    const grass = this.look.grass[0], lot = mix(this.look.lot[0], 0xffffff, 0.3);
    const blocks = BLOCK_AT.slice(0, this.blocks).map((b, n) => blockRect(n));
    const paved = t => inRect(t, ICON_PARK) || Object.values(LOTS).some(area => inRect(t, area)) || (t.r >= ROAD[0] - 1 && t.r < ROAD[1] + 2) || blocks.some(b => inRect(t, b));
    const line = (a, z, width, color, alpha = 1, drop = 0) => g.lineStyle(width, color, alpha).lineBetween(a.x, a.y + drop, z.x, z.y + drop);
    const row = (r, width, color, alpha, drop) => line(iso(west, r), iso(east, r), width, color, alpha, drop);

    // Bercak besar yang lembut di rumput saja: lantai komplek harus terlihat bersih.
    for (let n = 0; n < 4200; n++) {
      const t = { c: rnd.realInRange(west + 2, east - 2), r: rnd.realInRange(-6, RIVER - 1) }, p = iso(t.c, t.r), w = rnd.between(14, 60);
      if (paved(t) || (t.r >= ROAD[0] - 1.5 && t.r < ROAD[1] + 2.5)) continue;
      g.fillStyle(mix(grass, rnd.pick([0xffffff, 0x6b7f3a, 0xfff2b0]), 0.5), 0.16).fillEllipse(p.x, p.y, w, w * 0.5);
    }
    // Rumpun rumput kecil.
    for (let n = 0; n < 3000; n++) {
      const t = { c: rnd.realInRange(west, east), r: rnd.realInRange(-6, RIVER - 1) };
      if (paved(t)) continue;
      const { x, y } = iso(t.c, t.r);
      g.lineStyle(2, mix(grass, rnd.pick([0x3f6b2a, 0x3f6b2a, 0xffffff]), 0.3), 0.8).lineBetween(x - 4, y, x - 2, y - 5).lineBetween(x, y, x, y - 7).lineBetween(x + 4, y, x + 2, y - 5);
    }
    // Butiran aspal.
    for (let n = 0; n < (east - west) * 26; n++) {
      const p = iso(rnd.realInRange(west, east), rnd.realInRange(ROAD[0], ROAD[1] + 1));
      g.fillStyle(rnd.pick([0x6d4c48, 0xe8cfc6]), 0.3).fillEllipse(p.x, p.y, rnd.between(2, 4), 2);
    }

    // Lahan komplek sedikit terangkat: sisi depan bertebal, bayangan di bawahnya, tepi atas berkilau.
    blocks.forEach(b => {
      const [top, right, bottom, left] = corners(b), down = p => ({ x: p.x, y: p.y + SLAB });
      g.fillStyle(0x2f3b16, 0.16).fillPoints([down(left), down(bottom), down(right), { x: right.x, y: right.y + SLAB * 2 }, { x: bottom.x, y: bottom.y + SLAB * 2 }, { x: left.x, y: left.y + SLAB * 2 }], true);
      g.fillStyle(mix(lot, 0x7a5232, 0.35)).fillPoints([left, bottom, down(bottom), down(left)], true);
      g.fillStyle(mix(lot, 0x7a5232, 0.22)).fillPoints([bottom, right, down(right), down(bottom)], true);
      line(left, top, 3, 0xffffff, 0.55);
      line(top, right, 3, 0xffffff, 0.55);
      line(left, bottom, 2, 0xffffff, 0.7);
      line(bottom, right, 2, 0xffffff, 0.7);
      // Sambungan ubin besar yang tipis: lantai rapi, bukan tanah.
      for (let c = 3; c < b.w; c += 3) line(iso(b.c + c, b.r), iso(b.c + c, b.r + b.h), 2, 0xffffff, 0.55);
      for (let r = 3; r < b.h; r += 3) line(iso(b.c, b.r + r), iso(b.c + b.w, b.r + r), 2, 0xffffff, 0.55);
    });

    // Trotoar: sambungan paving, lis bertebal, dan bayangan tipis di aspal.
    [ROAD[0] - 1, ROAD[1] + 1].forEach(r => {
      for (let c = west; c < east; c++) line(iso(c, r), iso(c, r + 1), 2, 0xc9ab9c, 0.55);
      row(r, 2, 0xffffff, 0.8);
      row(r + 1, 5, 0xa87b6e, 1, 2);
      row(r + 1, 2, 0xffffff, 0.85, -1);
    });
    row(ROAD[0], 9, 0x5a3b36, 0.16, 7);
    for (let c = west; c < east; c += 2) line(iso(c + 0.15, ROAD[1]), iso(c + 1.05, ROAD[1]), 4, 0xfff6e6, 0.85);

    // Tepi sungai: dinding tanah, buih, lalu riak.
    row(RIVER, 4, 0xfff1d0, 0.9, -1);
    row(RIVER, 7, 0xc39a6b, 1, 4);
    row(RIVER + 1, 5, 0xffffff, 0.5, 2);
    row(RIVER + 1, 3, 0xffffff, 0.22, 10);
    for (let n = 0; n < (east - west) * 14; n++) {
      const p = iso(rnd.realInRange(west, east), rnd.realInRange(RIVER + 1.3, south)), w = rnd.between(6, 16);
      g.lineStyle(2, 0xe6f8ff, rnd.realInRange(0.18, 0.5)).lineBetween(p.x - w, p.y, p.x + w, p.y);
    }
  },
};
