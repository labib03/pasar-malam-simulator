// Parkiran motor dan mobil: lantai, kendaraan terparkir, dan pengunjung yang datang lalu pulang.
// Hanya tampilan; pengunjung tambahan dan uang parkir dihitung di src/rules/parking.js.
import * as Phaser from 'phaser';
import { MOTOR_KINDS } from './movement.js';
import { center, corners, iso, still } from './iso.js';
import { BH, BLOCK_AT, LOTS, ROAD } from './layout.js';
import { CAR_FRAME } from './tier-frames.js';
import { PARKING, parkingLevel } from '../rules/parking.js';
import { gatesAt } from '../rules/places.js';
import { PARKING_PRICE } from '../rules/constants.js';
import { ui } from '../ui/core.js';
import { rp } from '../ui/dom.js';

const WEST = -16; // tempat kendaraan muncul dan menghilang
// Dua baris slot; diisi baris depan jalan dulu.
const SLOTS = {
  motor: Array.from({ length: 16 }, (_, n) => [LOTS.motor.c + 1 + (n % 8) * 1.15, LOTS.motor.r + (n < 8 ? 1.4 : 4)]),
  mobil: Array.from({ length: 8 }, (_, n) => [LOTS.mobil.c + 1.6 + (n % 4) * 2.4, LOTS.mobil.r + (n < 4 ? 1.6 : 4.8)]),
};
const FLOOR = [0xd9b98c, 0xd8cfd2, 0xc3bbd0];
const carName = n => `mobil${n % 3}`;

export const lotMethods = {
  drawLots(s, add, sign, open) {
    const floor = add(this.add.graphics().setDepth(-8));
    this.lotTaken = { motor: new Set(), mobil: new Set() };
    Object.entries(LOTS).forEach(([kind, area]) => {
      const level = parkingLevel(s, kind);
      if (!level) {
        const p = center(area);
        if (kind === 'motor') sign(p.x, p.y, `Parkiran motor\n${rp(PARKING_PRICE)}`);
        else if (s.parking) sign(p.x, p.y, `Parkiran mobil\n${rp(PARKING.mobil.levels[0].price)}`);
        return;
      }
      floor.fillStyle(FLOOR[level - 1]).fillPoints(corners(area), true).lineStyle(3, 0xfff1d6).strokePoints(corners(area), true);
      const { slots } = PARKING[kind].levels[level - 1];
      if (level > 1) { // garis pemisah slot
        floor.lineStyle(2, 0xffffff, 0.8);
        SLOTS[kind].slice(0, slots).forEach(([c, r]) => {
          const half = kind === 'motor' ? 0.55 : 1.1, a = iso(c - half, r - 0.9), b = iso(c - half, r + 0.9);
          floor.lineBetween(a.x, a.y, b.x, b.y);
        });
      }
      // Sebagian slot selalu terisi; sisanya dipakai pengunjung yang datang dan pergi.
      const parked = open ? Math.ceil(slots / 2) : kind === 'motor' ? 2 : 1;
      for (let n = 0; n < parked; n++) {
        const p = iso(...SLOTS[kind][n]);
        add(kind === 'motor' ? this.art(p.x, p.y, `${MOTOR_KINDS[n % 4]}bike`, 0.7).setDepth(p.y) : this.plate(p.x, p.y, `${carName(n)}_up`, CAR_FRAME).setDepth(p.y));
        this.lotTaken[kind].add(n);
      }
      if (level < 3) return;
      // Atap hanya di baris belakang supaya kendaraan di depan tetap terlihat.
      for (let k = 0; k < 3; k++) {
        const p = iso(area.c + 2 + k * 3.4, SLOTS[kind][0][1]);
        add(this.plate(p.x, p.y, 'atap_parkir', CAR_FRAME).setDepth(p.y + 8));
        this.pool(this.stallLights, p.x, p.y - 20, 90, 55, 0xffc872, 0.6);
        this.halo(p.x, p.y - 40, 50, 0xffc25a, 0.3, add);
      }
    });
    // Kendaraan yang sedang di perjalanan tetap memegang slotnya walau peta digambar ulang.
    (this.commuters ??= new Set()).forEach(trip => this.lotTaken[trip.kind].add(trip.slot));
  },

  // Mengendarai menyusuri titik ubin; gambar mengikuti arah seperti vehicle() di movement.js.
  driveLot(sprite, kind, name, tiles, done) {
    const points = tiles.map(([c, r]) => iso(c, r)), pace = Math.sqrt(ui.speed || 1);
    sprite.heard = false; // terdengar lagi saat pulang
    const tweens = points.slice(1).map((p, n) => ({
      x: p.x, y: p.y, duration: Math.max(1, Phaser.Math.Distance.Between(points[n].x, points[n].y, p.x, p.y) * 7 / pace),
      onUpdate: () => {
        sprite.setTexture(p.y < points[n].y ? `${name}_up` : name);
        sprite.setFlipX(p.x < points[n].x).setDepth(sprite.y);
        this.hearVehicle(sprite, kind === 'mobil' ? kind : name, Math.sign(p.x - points[n].x));
      },
    }));
    this.tweens.chain({ targets: sprite, tweens, onComplete: done });
  },

  // Satu pengunjung datang berkendara, parkir, jalan ke komplek, lalu kembali dan pulang.
  commute() {
    const s = ui.state;
    if (still || !s.parking || !this.lotTaken || this.commuters.size >= 6) return;
    const kind = s.mobilLv && Math.random() < 0.4 ? 'mobil' : 'motor';
    const free = Array.from({ length: PARKING[kind].levels[parkingLevel(s, kind) - 1].slots }, (_, n) => n).filter(n => !this.lotTaken[kind].has(n));
    const owned = s.blocks.map((own, b) => (own ? b : -1)).filter(b => b >= 0 && b < this.blocks);
    if (!free.length || !owned.length) return;
    const slot = free[Math.floor(Math.random() * free.length)], block = owned[Math.floor(Math.random() * owned.length)];
    const area = LOTS[kind], [c, r] = SLOTS[kind][slot], gate = gatesAt(block), at = BLOCK_AT[block];
    const door = area.c + area.w - 0.5, aisle = r + 1.3, lane = ROAD[1] + 0.5, walk = ROAD[1] + 1.5;
    const tiles = [[WEST, lane], [door, lane], [door, aisle], [c, aisle], [c, r]];
    const gateC = at.c + gate.in;
    const foot = [[c, r], [c, aisle], [door, aisle], [door, walk], [gateC, walk],
      ...(gate.north ? [[gateC, ROAD[0] - 0.5], [gateC, BH - 1.5]] : [[gateC, at.r + 1.5]])].map(([x, y]) => iso(x, y));
    const name = kind === 'motor' ? Phaser.Utils.Array.GetRandom(MOTOR_KINDS) : carName(Math.floor(Math.random() * 3)), start = iso(WEST, lane);
    const sprite = kind === 'motor' ? this.art(start.x, start.y, name, 0.75) : this.plate(start.x, start.y, name, CAR_FRAME);
    const trip = { kind, slot, sprite, person: null, timer: null };
    this.commuters.add(trip);
    this.lotTaken[kind].add(slot);
    this.headlight(sprite);

    const drop = () => {
      this.commuters.delete(trip);
      this.lotTaken[kind].delete(slot);
      sprite.destroy();
    };
    const goHome = () => {
      trip.person = this.walker([...foot].reverse(), Math.sqrt(ui.speed || 1), person => {
        this.leave(person);
        if (kind === 'motor') sprite.setTexture(name);
        this.driveLot(sprite, kind, name, [...tiles].reverse(), drop);
      });
    };
    this.driveLot(sprite, kind, name, tiles, () => {
      if (kind === 'motor') sprite.setTexture(`${name}bike`); // pengendaranya turun
      trip.person = this.walker(foot, Math.sqrt(ui.speed || 1), person => {
        this.leave(person);
        trip.timer = this.time.delayedCall(12000 / (ui.speed || 1), goHome);
      });
    });
  },

  // Pasar tutup: semua pengendara pulang tanpa animasi.
  clearCommuters() {
    this.commuters?.forEach(trip => {
      trip.timer?.remove();
      this.tweens.killTweensOf(trip.sprite);
      trip.sprite.destroy();
      this.lotTaken?.[trip.kind].delete(trip.slot);
    });
    this.commuters?.clear();
  },
};
