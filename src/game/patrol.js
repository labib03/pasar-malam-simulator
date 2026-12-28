// Petugas keliling di peta. Posisinya dibaca dari state tiap frame; hasilnya dihitung di src/rules/officers.js.
import { iso, still } from './iso.js';
import { BLOCK_AT, pointAlong, routesFor } from './routes.js';
import { ENTRY, SPOT } from './scenes.js';
import { pathBetween } from '../rules/land.js';
import { activePosts } from '../rules/officers.js';
import { blockOf } from '../rules/places.js';
import { GOODS } from '../rules/constants.js';
import { ui } from '../ui/core.js';

const HOME_MS = 1200;
const at = ([c, r]) => iso(c, r);
const front = st => [st.c + Math.floor(GOODS[st.type].size / 2), st.r + GOODS[st.type].size];
const world = (b, [c, r]) => iso(BLOCK_AT[b].c + c + 0.5, BLOCK_AT[b].r + r + 0.5);

function cleanerPath(s, post, target) {
  const a = s.stalls[post], b = s.stalls[target], block = blockOf(post);
  if (block === blockOf(target)) return pathBetween(s, block, front(a), front(b)).map(p => world(block, p));
  return [world(block, front(a)), ...routesFor(s, post).leave.map(at), ...routesFor(s, target).enter.map(at)];
}

export const patrolMethods = {
  patrol(s, time, delta) {
    this.patrols ??= new Map();
    const seen = new Set();
    // Jam gambar yang mulus milik kurir (moveCouriers); jam aturan sendiri hanya maju tiap 100 ms.
    const carry = this.courierClock - (s.day * 1440 + s.time);

    for (const { st, plot } of activePosts(s, 'sampah')) {
      const officer = this.officer(seen, `sampah:${plot}`, 'cast_bersih_');
      const home = world(blockOf(plot), front(st)), job = st.job;
      if (job && s.stalls[job.plot]) {
        const to = s.stalls[job.plot], key = `${job.plot}:${to.c}:${to.r}:${st.c}:${st.r}`;
        if (officer.key !== key) {
          // Tugas baru saat masih di jalan pulang: lewat pos dari tempatnya sekarang, tidak meloncat.
          const away = officer.path && officer.back < HOME_MS, path = cleanerPath(s, plot, job.plot);
          Object.assign(officer, { key, path: away ? [{ x: officer.sprite.x, y: officer.sprite.y }, ...path] : path });
        }
        const t = still ? 1 : 1 - (job.walk - carry) / job.trip;
        this.place(officer, pointAlong(officer.path, t), time, !job.walk);
        officer.back = 0;
      } else if (officer.path && !still && officer.back < HOME_MS) {
        officer.back += delta; // pulang hanya tontonan; aturan tidak menghitungnya
        this.place(officer, pointAlong(officer.path, 1 - officer.back / HOME_MS), time);
      } else {
        Object.assign(officer, { path: null, key: null });
        this.place(officer, home, time);
      }
    }

    const guard = s.incident?.guard;
    for (const { st, plot } of activePosts(s, 'keamanan')) {
      const officer = this.officer(seen, `keamanan:${plot}`, 'cast_satpam_');
      const home = world(blockOf(plot), front(st));
      if (guard?.plot === plot) {
        if (officer.key !== guard.at) Object.assign(officer, { key: guard.at, path: [home, ...routesFor(s, plot).leave.map(at), ...ENTRY.map(at), at(SPOT)] });
        this.place(officer, pointAlong(officer.path, still ? 1 : 1 - (guard.at - s.time - carry) / guard.trip), time);
      } else this.place(officer, home, time);
    }

    this.patrols.forEach((officer, key) => {
      if (seen.has(key)) return;
      officer.sprite.destroy();
      this.patrols.delete(key);
    });
  },

  officer(seen, key, frames) {
    seen.add(key);
    if (!this.patrols.has(key)) {
      this.patrols.set(key, { sprite: this.art(0, 0, `${frames}4`, 0.95), frames, step: 0, up: false, moving: false, back: HOME_MS });
    }
    return this.patrols.get(key);
  },

  place(officer, p, time, working = false) {
    const { sprite } = officer, dx = p.x - sprite.x, dy = p.y - sprite.y;
    const moving = Math.abs(dx) + Math.abs(dy) > 0.05 && Math.abs(dx) + Math.abs(dy) < 200; // lompatan bukan langkah
    const step = Math.floor(time / 130) % 4;
    if (moving) this.face(officer, dx, dy);
    if (moving !== officer.moving || (moving && step !== officer.step)) {
      Object.assign(officer, { moving, step });
      this.stance(officer);
    }
    // Ayunan sapu.
    sprite.setPosition(p.x, p.y).setDepth(p.y).setAngle(working && !still ? Math.sin(time / 90) * 6 : 0);
  },
};
