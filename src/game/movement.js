// Kendaraan, kurir, dan pejalan.
import * as Phaser from 'phaser';
import { sfx } from '../audio.js';
import { mustWait } from './crowd.js';
import { iso, still, tileAt } from './iso.js';
import { BH, BLOCK_AT, COURIER_FROM, COURIER_STOP, GATE, ROAD, plotRect } from './layout.js';
import { ITEMS } from '../rules/constants.js';
import { facilityLevel } from '../rules/stalls.js';
import { MS_PER_MINUTE } from '../rules/offline.js';
import { ui } from '../ui/core.js';
import { $ } from '../ui/dom.js';

// Rupa kurir mengikuti tingkat Pangkalan Kurir.
const courierLook = () => {
  const level = facilityLevel(ui.state, 'pangkalan'), name = level >= 5 ? 'kurir5' : level >= 3 ? 'kurir3' : 'courier';
  return { name, parked: name === 'courier' ? 'courierbike' : `${name}bike` };
};

// Jenis motor (lihat MOTORS di art/clay/pack3.js).
export const MOTOR_KINDS = ['bebek', 'duatak', 'sport', 'matic'];

export const movementMethods = {
  vehicle(name, from, to, duration, onComplete) {
    const bike = this.art(from.x, from.y, to.y < from.y ? `${name}_up` : name, 0.85).setFlipX(to.x < from.x);
    this.headlight(bike);
    this.tweens.add({ targets: bike, x: to.x, y: to.y, duration, onUpdate: () => { bike.setDepth(bike.y); this.hearVehicle(bike, name, Math.sign(to.x - from.x)); }, onComplete: () => { bike.destroy(); onComplete?.(); } });
  },

  // Letak dan laju tiap kendaraan (didaftarkan di headlight), dibaca penyeberang jalan.
  trackVehicles(delta) {
    this.vehicles?.forEach((o, sprite) => {
      const { c, r } = tileAt(sprite.x, sprite.y);
      Object.assign(o, { v: o.c === undefined || !delta ? 0 : (c - o.c) / delta, c, r });
    });
  },

  // Pejalan di titik (x, y) yang melangkah ke arah (dx, dy) harus menunggu kendaraan lewat?
  trafficAhead(x, y, dx, dy, pace, reach, lane) {
    if (!this.vehicles?.size) return false;
    const step = tileAt(dx, dy);
    return mustWait({ ...tileAt(x, y), dr: step.r / (Math.hypot(step.c, step.r) || 1), pace, reach, lane }, [...this.vehicles.values()]);
  },

  onRoad: (x, y) => ROAD.includes(Math.floor(tileAt(x, y).r)),

  traffic() {
    if (Math.random() < 0.4) return;
    const east = Math.random() < 0.5, lane = ROAD[east ? 1 : 0] + 0.5;
    this.vehicle(Phaser.Utils.Array.GetRandom(MOTOR_KINDS), iso(east ? -8 : 44, lane), iso(east ? 44 : -8, lane), 11000);
  },

  passerby() {
    if (this.people.length > 6) return;
    const r = Math.random() < 0.5 ? ROAD[0] - 0.5 : ROAD[1] + 1.5, east = Math.random() < 0.5;
    const from = Phaser.Math.Between(-4, 30), to = from + (east ? 12 : -12);
    this.walker([iso(from, r), iso(to, r)], 1, p => this.leave(p));
  },

  // Kurir di jalan: dibuat dan dihapus di sini; posisinya dihitung tiap frame di moveCouriers.
  trackCouriers(s) {
    const now = s.day * 1440 + s.time;
    s.orders.forEach((order, n) => {
      let courier = this.couriers.get(order);
      if (!courier) {
        const start = iso(COURIER_FROM, ROAD[1] + 0.5);
        courier = { bike: this.art(start.x, start.y, courierLook().name, 0.85), tag: this.label(start.x, start.y - 92, '', '#ffffff', '#2f7d4a') };
        this.couriers.set(order, courier);
        this.headlight(courier.bike);
      }
      const left = Math.max(0, order.at - now);
      courier.queue = n;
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
    // Jam aturan maju bertahap (tiap 100 ms); gambar memakai jam sendiri yang jalan mulus dan pelan-pelan diselaraskan.
    const s = ui.state, running = ui.speed && !$('popup').open && !$('confirm').open;
    const real = s.day * 1440 + s.time + ui.carry;
    const clock = (this.courierClock ?? real) + (running ? (delta / MS_PER_MINUTE) * ui.speed : 0), off = real - clock;
    this.courierClock = !running || Math.abs(off) > ui.speed ? real : clock + off * Math.min(1, delta / 1000);
    let n = 0;
    this.couriers.forEach(({ bike, tag, queue }, order) => {
      const progress = Phaser.Math.Clamp(1 - (order.at - this.courierClock) / order.dur, 0, 1);
      // Kiriman yang lebih baru antre sedikit di belakang supaya tidak menumpuk.
      const p = iso(COURIER_FROM + (COURIER_STOP - COURIER_FROM) * progress - queue * 2, ROAD[1] + 0.5);
      bike.setPosition(p.x, p.y).setDepth(p.y);
      tag.setPosition(p.x, p.y - 92 - (n++ % 3) * 20);
    });
  },

  // Sampai: parkir, turun, panggul paket ke gerbang, serahkan, lalu pulang.
  arrive(value) {
    // Kurir yang datang berbarengan berhenti berjajar.
    const slot = this.people.filter(p => p.courier).length;
    const lane = ROAD[1] + 0.5, stop = iso(COURIER_STOP - slot * 2, lane), gate = iso(GATE.c - 0.5 - slot * 0.8, BH + 0.6);
    const look = courierLook(), bike = this.art(stop.x, stop.y, look.parked, 0.85).setDepth(stop.y);
    const path = [stop, iso(GATE.c - 0.5 - slot * 0.8, lane), gate];
    const porter = this.walk('porter_', path, still ? 8 : 1.6, person => {
      this.pop(gate.x, gate.y - 90, value, '#b9ffb0');
      sfx('coin');
      this.time.delayedCall(900, () => {
        this.leave(person);
        this.walk('porter_', [...path].reverse(), still ? 8 : 2, back => {
          this.leave(back);
          bike.destroy();
          this.vehicle(look.name, stop, iso(COURIER_FROM, lane), 2600);
        });
      });
    });
    porter.courier = true; // tidak ikut dibersihkan saat pasar tutup
  },

  // Pengunjung datang dari jalan, lewat lorong samping petak, beli, lalu pulang.,
};
