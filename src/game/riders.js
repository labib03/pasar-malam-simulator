// Penumpang wahana: pembeli yang sudah dilayani naik, ikut bergerak, lalu turun dan pulang.
// Hanya tampilan; uangnya sudah dihitung aturan saat dilayani.
import { queueSpot } from './routes.js';
import { iso, still } from './iso.js';
import { ui } from '../ui/core.js';
import { $ } from '../ui/dom.js';

const RIDE_MS = 9000, CUT = 0.64; // bagian atas sprite yang tampak saat duduk
const SEATS = { komidi: 6, bianglala: 8, korakora: 6, hantu: 3 };

// Tempat duduk ke-n: [x, y bawah badan, kedalaman], mengikuti gerak bagian wahananya (lihat spin).
function seatAt(view, n, time) {
  const { p, parts, type } = view;
  if (type === 'komidi') return [parts[n].x, parts[n].y - 24, parts[n].depth + 0.01];
  if (type === 'bianglala') return [parts[n].x, parts[n].y + 20, parts[n].depth + 0.01];
  if (type === 'korakora') {
    const boat = parts[0], a = boat.rotation, x = -45 + (n % 6) * 18, y = 98;
    return [boat.x + x * Math.cos(a) - y * Math.sin(a), boat.y + x * Math.sin(a) + y * Math.cos(a), boat.depth + 0.01];
  }
  // Rumah hantu: kepala mengintip dari jendela, naik-turun.
  return [p.x - 46 + n * 46, p.y - 58 + Math.sin(time / 300 + n * 2) * 5, p.y + 3];
}

export const rideMethods = {
  // true kalau pembeli ini diambil alih wahana.
  board(entry, view) {
    const seats = view && SEATS[view.type];
    if (!seats || still || !entry.person.sprite.active) return false;
    this.riders ??= new Set();
    const taken = new Set([...this.riders].filter(r => r.entry.plot === entry.plot).map(r => r.seat));
    const free = Array.from({ length: seats }, (_, n) => n).filter(n => !taken.has(n));
    if (!free.length) return false;
    const { person } = entry;
    person.up = false;
    person.moving = false;
    this.stance(person); // duduk menghadap depan
    const sprite = this.add.image(0, 0, person.sprite.texture.key, person.sprite.frame.name)
      .setOrigin(0.5, CUT).setScale(person.sprite.scaleX).setVisible(false);
    sprite.setCrop(0, 0, sprite.frame.realWidth, sprite.frame.realHeight * CUT);
    this.riders.add({ entry, sprite, origin: [person.sprite.originX, person.sprite.originY], seat: free[Math.floor(Math.random() * free.length)], frames: person.frames, wear: person.wear, left: RIDE_MS });
    this.leave(person);
    return true;
  },

  rideAlong(delta) {
    this.riders?.forEach(rider => {
      const { entry, sprite } = rider, view = this.stallViews.find(v => v.i === entry.plot);
      rider.left -= delta * ($('popup').open ? 0 : ui.speed);
      if (rider.left > 0 && view?.open && SEATS[view.type]) {
        const [x, y, depth] = seatAt(view, rider.seat, this.time.now);
        sprite.setPosition(x, y).setDepth(depth).setVisible(true);
        return;
      }
      this.riders.delete(rider);
      sprite.destroy();
      if (!ui.state.stalls[entry.plot]) return;
      // Turun di depan wahana, lalu pulang seperti biasa.
      const at = iso(...queueSpot(ui.state, entry.plot, entry.place));
      entry.person = this.walk(rider.frames, [at, at], 1, () => {});
      Object.assign(entry.person, { wear: rider.wear });
      this.stance(entry.person);
      // walk() bisa memberi pakaian acak; kembalikan jangkar yang dipakai sebelum naik.
      entry.person.sprite.setOrigin(...rider.origin);
      entry.person.origin = [entry.person.sprite.displayOriginX, entry.person.sprite.displayOriginY];
      this.goHome(entry, entry.place);
    });
  },

  clearRiders() {
    this.riders?.forEach(r => r.sprite.destroy());
    this.riders?.clear();
  },
};
