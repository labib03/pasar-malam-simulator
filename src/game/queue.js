// Antrean yang terlihat: pembeli berbaris, dilayani selama waktu layanan yang sama dengan simulasi,
// lalu pulang. Karena itu upgrade dan karyawan cepat langsung terlihat memendekkan barisan.
import { iso, still } from './iso.js';
import { sfx } from '../audio.js';
import { queueSpot, routesFor } from './routes.js';
import { fromField } from './field.js';
import { MS_PER_MINUTE } from '../rules/offline.js';
import { GOODS } from '../rules/constants.js';
import { ui } from '../ui/core.js';
import { $ } from '../ui/dom.js';

const MAX_PEOPLE = 90;
const toWorld = list => list.map(([c, r]) => iso(c, r));
const GIVE_UP = { habis: 'habis', mahal: 'kemahalan', antre: 'antre lama' };

// Arah layar dari pembeli ke meja, kebalikan arah muka lapak.
const toStall = st => [[1, -1], [-1, -1], [-1, 1], [1, 1]][st?.dir ?? 0];

export const queueMethods = {
  visit(event, speed) {
    const view = this.stallViews.find(v => v.i === event.plot);
    if (!view || this.people.length >= MAX_PEOPLE) return;
    const line = this.queueAt(event.plot), place = line.length, st = ui.state.stalls[event.plot];
    // Dua baris saja yang terlihat; lebih dari itu orang akan menumpuk di satu titik (angka antrean tetap tampil).
    if (!st) return;
    // Yang cuma lihat mengisi titik dari ujung belakang, masing-masing satu, supaya tidak berdiri menumpuk.
    const spots = GOODS[st.type].size * 4, looking = this.people.filter(p => p.looking === event.plot).length;
    const stand = event.price ? place : spots - 1 - looking;
    if (stand < 0 || place + looking >= spots) return;
    const route = routesFor(ui.state, event.plot, stand), enter = toWorld(route.enter);
    this.extraVisit();
    if (Math.random() < 0.25) this.commute();
    const [gate, lane] = route.enter[0], walk = event.acara && fromField(gate, lane);
    enter.unshift(...(walk || [iso(gate + (Math.random() < 0.5 ? -6 : 5), lane)])); // dari Lapangan Acara, atau dari arah mana saja di trotoar
    const pace = Math.sqrt(speed);
    const person = this.walker(enter, pace, () => this.arrive_(entry));
    if (!event.price) person.looking = event.plot;
    const entry = { person, plot: event.plot, event, pace, place: stand, arrived: false, left: event.serve ?? 0 };
    if (event.price) line.push(entry);
  },

  // Sebagian pengunjung juga mampir ke bangunan pemasukan (hanya tampilan; uangnya dihitung saat tutup).
  extraVisit() {
    const s = ui.state;
    if (Math.random() > 0.15 || this.people.length >= MAX_PEOPLE) return;
    const spots = s.stalls.map((st, i) => (st && !st.work && GOODS[st.type].income ? i : -1)).filter(i => i >= 0);
    const plot = spots[Math.floor(Math.random() * spots.length)];
    if (plot === undefined) return;
    const route = routesFor(s, plot, Math.floor(Math.random() * 3)), [gate, lane] = route.enter[0], enter = toWorld(route.enter);
    enter.unshift(iso(gate + (Math.random() < 0.5 ? -6 : 5), lane));
    const entry = { plot, place: 0, pace: Math.sqrt(ui.speed || 1) };
    entry.person = this.walker(enter, entry.pace, person => {
      this.face(person, ...toStall(ui.state.stalls[plot]));
      this.time.delayedCall(1800 / entry.pace, () => person.sprite.active && this.goHome(entry, 0));
    });
  },

  queueAt(plot) {
    if (!this.queues.has(plot)) this.queues.set(plot, []);
    return this.queues.get(plot);
  },

  // Sampai di ujung barisan.
  arrive_(entry) {
    const { person, event } = entry;
    if (!person.sprite.active) return;
    this.face(person, ...toStall(ui.state.stalls[entry.plot])); // menghadap meja lapak
    if (event.price) {
      entry.arrived = true;
      if (Math.random() < 0.3) this.speak(person.sprite, 'order', ui.state.stalls[entry.plot].type, 1.25 + (person.id % 5) * 0.12);
      this.lineUp(entry.plot);
      return;
    }
    // Batal beli: lihat sebentar, lalu pergi dengan alasannya.
    this.time.delayedCall(700 / entry.pace, () => {
      if (!person.sprite.active) return;
      if (event.reason !== 'lihat') this.pop(person.sprite.x, person.sprite.y - 52, GIVE_UP[event.reason], '#ffb4a2');
      this.goHome(entry, entry.place);
    });
  },

  goHome(entry, place) {
    entry.person.looking = undefined;
    if (!ui.state.stalls[entry.plot]) return this.leave(entry.person); // bangunannya sudah dibongkar
    const route = routesFor(ui.state, entry.plot, place), leave = toWorld(route.leave);
    const [gate, lane] = route.leave.at(-1);
    leave.push(iso(gate + (Math.random() < 0.5 ? -6 : 7), lane));
    leave[0] = { x: entry.person.sprite.x, y: entry.person.sprite.y };
    this.move(entry.person, leave, entry.pace * 0.85, p => this.leave(p));
  },

  // Yang di belakang maju mengisi tempat kosong.
  lineUp(plot) {
    this.queueAt(plot).forEach((entry, k) => {
      const { person } = entry;
      if (!entry.arrived || person.moving || entry.place === k) return;
      entry.place = k;
      if (!ui.state.stalls[plot]) return;
      const to = iso(...queueSpot(ui.state, plot, k));
      this.move(person, [{ x: person.sprite.x, y: person.sprite.y }, to], entry.pace, p => {
        this.face(p, ...toStall(ui.state.stalls[plot]));
        this.lineUp(plot);
      });
    });
  },

  // Dipanggil tiap frame: pelayan bekerja sesuai jam game, jadi ikut jeda dan percepatan.
  serveQueues(delta) {
    const minutes = $('popup').open ? 0 : (delta / MS_PER_MINUTE) * ui.speed;
    this.queues.forEach((line, plot) => {
      const view = this.stallViews.find(v => v.i === plot);
      for (let k = Math.min(line.length, line[0]?.event.servers ?? 1) - 1; k >= 0; k--) {
        const entry = line[k];
        if (!entry.arrived || entry.person.moving) continue;
        entry.left -= minutes;
        if (entry.left > 0 && view) continue;
        line.splice(k, 1);
        this.served(entry, view);
        this.lineUp(plot);
      }
      this.queueBadge(plot, line.filter(e => e.arrived).length, view);
    });
  },

  served(entry, view) {
    const { person, event } = entry;
    this.pop(person.sprite.x, person.sprite.y - 52, `+${event.price / 1000}rb`, '#ffe9a8');
    if (view?.seller?.active) this.handOver(view.seller);
    this.cheerSale(view);
    // Bergantian: penjual menjawab, atau pembelinya yang senang.
    if (Math.random() < 0.25) {
      if (view?.seller?.active && Math.random() < 0.6) this.speak(view.seller, 'reply', view.type, 1 + (view.i % 4) * 0.18);
      else this.speak(person.sprite, 'happy', view?.type, 1.25 + (person.id % 5) * 0.12);
    }
    if (!this.board(entry, view)) this.goHome(entry, entry.place);
  },

  // Bunyi dan angka uang bereaksi saat penjualan terlihat; diberi jeda supaya tidak riuh di 12×.
  cheerSale(view) {
    const { day } = ui.state;
    if (view && this.cheeredDay !== day) {
      this.cheeredDay = day;
      this.celebrate(view.i, 'Laku pertama!');
    }
    if (this.time.now - (this.lastSale ?? -Infinity) < 600) return;
    this.lastSale = this.time.now;
    sfx('coin');
    if (!still) $('money').animate({ transform: ['scale(1)', 'scale(1.08)', 'scale(1)'] }, { duration: 220, easing: 'ease-out' });
  },

  // Angka antrean di atas lapak; merah kalau sudah panjang.
  queueBadge(plot, waiting, view) {
    let badge = this.badges.get(plot);
    if (waiting < 2 || !view) {
      badge?.destroy();
      this.badges.delete(plot);
      return;
    }
    if (!badge) this.badges.set(plot, (badge = this.label(view.p.x, view.p.y + 22, '', '#ffffff', '#241b3a', 13)));
    badge.setText(`${waiting} antre`).setBackgroundColor(waiting >= 5 ? '#c4402f' : '#241b3a');
  },

  clearPeople() {
    this.queues.clear();
    this.clearCommuters();
    this.clearRiders();
    this.badges.forEach(badge => badge.destroy());
    this.badges.clear();
    this.people.filter(p => !p.courier).forEach(p => this.leave(p));
  },
};
