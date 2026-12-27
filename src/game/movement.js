// Kendaraan, kurir, dan pejalan.
import * as Phaser from 'phaser';
import { sfx } from '../audio.js';
import { iso, still } from './iso.js';
import { BLOCK_AT, COURIER_FROM, COURIER_STOP, ROAD, plotRect } from './layout.js';
import { ITEMS } from '../rules/constants.js';

export const movementMethods = {
  vehicle(name, from, to, duration, onComplete) {
    const bike = this.art(from.x, from.y, to.y < from.y ? `${name}_up` : name, 0.85).setFlipX(to.x < from.x);
    this.tweens.add({ targets: bike, x: to.x, y: to.y, duration, onUpdate: () => bike.setDepth(bike.y), onComplete: () => { bike.destroy(); onComplete?.(); } });
  },

  traffic() {
    if (Math.random() < 0.4) return;
    const east = Math.random() < 0.5, lane = ROAD[east ? 1 : 0] + 0.5;
    this.vehicle('rider', iso(east ? -8 : 44, lane), iso(east ? 44 : -8, lane), 11000);
  },

  passerby() {
    if (this.people.length > 6) return;
    const r = Math.random() < 0.5 ? ROAD[0] - 0.5 : ROAD[1] + 1.5, east = Math.random() < 0.5;
    const from = Phaser.Math.Between(-4, 30), to = from + (east ? 12 : -12);
    this.walker([iso(from, r), iso(to, r)], 1, p => this.leave(p));
  },

  // Kurir di jalan: posisinya mengikuti sisa waktu kiriman, jadi ikut jeda dan percepatan.
  trackCouriers(s) {
    const now = s.day * 1440 + s.time;
    s.orders.forEach((order, n) => {
      let courier = this.couriers.get(order);
      if (!courier) {
        const start = iso(COURIER_FROM, ROAD[1] + 0.5);
        courier = { bike: this.art(start.x, start.y, 'courier', 0.85), tag: this.label(start.x, start.y - 92, '', '#ffffff', '#2f7d4a') };
        this.couriers.set(order, courier);
      }
      const left = Math.max(0, order.at - now);
      const progress = Phaser.Math.Clamp(1 - left / order.dur, 0, 1);
      // Kiriman yang lebih baru antre sedikit di belakang supaya tidak menumpuk.
      courier.to = iso(COURIER_FROM + (COURIER_STOP - COURIER_FROM) * progress - n * 2, ROAD[1] + 0.5);
      courier.tag.setText(`${order.qty} ${ITEMS[order.item].name}  ${left} mnt`);
    });
    this.couriers.forEach((courier, order) => {
      if (s.orders.includes(order)) return;
      courier.bike.destroy();
      courier.tag.destroy();
      this.couriers.delete(order);
    });
  },

  moveCouriers(delta) {
    const k = still ? 1 : Math.min(1, delta / 250);
    let n = 0;
    this.couriers.forEach(({ bike, tag, to }) => {
      bike.x += (to.x - bike.x) * k;
      bike.y += (to.y - bike.y) * k;
      bike.setDepth(bike.y);
      tag.setPosition(bike.x, bike.y - 92 - (n++ % 3) * 20);
    });
  },

  // Sampai: parkir, turun, panggul paket ke gerbang, serahkan, lalu pulang.
  arrive(value) {
    // Kurir yang datang berbarengan berhenti berjajar.
    const slot = this.people.filter(p => p.courier).length;
    const lane = ROAD[1] + 0.5, stop = iso(COURIER_STOP - slot * 2, lane), gate = iso(16.5 - slot * 0.8, 11.6);
    const bike = this.art(stop.x, stop.y, 'courierbike', 0.85).setDepth(stop.y);
    const path = [stop, iso(16.5 - slot * 0.8, lane), gate];
    const porter = this.walk('porter_', path, still ? 8 : 1.6, person => {
      this.pop(gate.x, gate.y - 90, value, '#b9ffb0');
      sfx('coin');
      this.time.delayedCall(900, () => {
        this.leave(person);
        this.walk('porter_', [...path].reverse(), still ? 8 : 2, back => {
          this.leave(back);
          bike.destroy();
          this.vehicle('courier', stop, iso(COURIER_FROM, lane), 2600);
        });
      });
    });
    porter.courier = true; // tidak ikut dibersihkan saat pasar tutup
  },

  // Pengunjung datang dari jalan, lewat lorong samping petak, beli, lalu pulang.,
};
