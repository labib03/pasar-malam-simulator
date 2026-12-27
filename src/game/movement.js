// Kendaraan, kurir, dan pejalan.
import { pose } from './base.js';
import * as Phaser from 'phaser';
import { sfx } from '../audio.js';
import { iso, still } from './iso.js';
import { BLOCK_AT, COURIER_FROM, COURIER_STOP, ROAD, plotRect } from './layout.js';
import { routesFor } from './routes.js';
import { ITEMS } from '../rules/constants.js';
import { blockOf } from '../rules/places.js';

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

  // Pengunjung datang dari jalan, lewat lorong samping petak, beli, lalu pulang.
  visit(event, speed) {
    const view = this.stallViews.find(v => v.i === event.plot);
    if (!view || this.people.length > 70) return;
    // Yang harus menunggu berdiri berjajar di belakang pembeli di depannya.
    const slot = Math.min(4, this.waiting.get(event.plot) ?? 0);
    this.waiting.set(event.plot, slot + 1);
    const route = routesFor(event.plot, slot), points = list => list.map(([c, r]) => iso(c, r));
    const enter = points(route.enter), leave = points(route.leave);
    // Datang dari arah mana saja di trotoar, pulang juga begitu.
    const [gateIn, lane] = route.enter[0], gateOut = route.leave.at(-1)[0];
    enter.unshift(iso(gateIn + (Math.random() < 0.5 ? -6 : 5), lane));
    leave.push(iso(gateOut + (Math.random() < 0.5 ? -6 : 7), lane));
    const pace = Math.sqrt(speed);
    const stand = Math.min(4500, 700 + event.wait * 140) / pace;
    this.walker(enter, pace, person => {
      this.face(person, 1, -1); // menghadap meja lapak
      this.time.delayedCall(event.reason === 'antre' ? 900 / pace : stand, () => {
        if (!person.sprite.active) return;
        this.waiting.set(event.plot, Math.max(0, this.waiting.get(event.plot) - 1));
        const x = person.sprite.x, y = person.sprite.y - 52;
        if (event.price) {
          this.pop(x, y, `+${event.price / 1000}rb`, '#ffe9a8');
          if (view.seller?.active) {
            pose(view.seller, `${view.sellerName}_1`);
            if (!still) this.tweens.add({ targets: view.seller, scaleY: 0.47, duration: 60, yoyo: true });
            this.time.delayedCall(500, () => view.seller.active && pose(view.seller, `${view.sellerName}_0`));
          }
        } else if (event.reason !== 'lihat') this.pop(x, y, { habis: '😞 habis', mahal: '💸 mahal', antre: '⏳ antre lama' }[event.reason], '#ffb4a2');
        this.time.delayedCall(500 / pace, () => person.sprite.active && this.move(person, leave, pace * 0.85, p => this.leave(p)));
      });
    });
  },

  clearPeople() {
    this.waiting.clear();
    this.people.filter(p => !p.courier).forEach(p => this.leave(p));
  },
};
