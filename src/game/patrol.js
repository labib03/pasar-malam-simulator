// Petugas keliling di peta. Posisinya dibaca dari state tiap frame; hasilnya dihitung di src/rules/officers.js.
import { iso, still, tileAt } from './iso.js';
import { BLOCK_AT, pointAlong, routesFor } from './routes.js';
import { ENTRY, SPOT } from './scenes.js';
import { areaOf, frontCells, pathBetween } from '../rules/land.js';
import { DISPATCH, activePosts, sweepTargets } from '../rules/officers.js';
import { blockOf } from '../rules/places.js';
import { isStall } from '../rules/stalls.js';
import { GOODS } from '../rules/constants.js';
import { ui } from '../ui/core.js';

const HOME_MS = 1200, CATCH_UP = 0.3; // px per ms saat menyusul sesudah menunggu kendaraan
const at = ([c, r]) => iso(c, r);
const front = st => frontCells(areaOf(st))[Math.floor(GOODS[st.type].size / 2)];
const world = (b, [c, r]) => iso(BLOCK_AT[b].c + c + 0.5, BLOCK_AT[b].r + r + 0.5);

function cleanerPath(s, post, target) {
  const a = s.stalls[post], b = s.stalls[target], block = blockOf(post);
  if (block === blockOf(target)) return pathBetween(s, block, front(a), front(b)).map(p => world(block, p));
  return [world(block, front(a)), ...crossing(routesFor(s, post).leave, routesFor(s, target).enter)];
}

// Sambungan dua rute lewat jalan: menyusuri trotoar dulu, lalu menyeberang tegak lurus.
const crossing = (leave, enter) => [...leave, [enter[0][0], leave.at(-1)[1]], ...enter].map(at);

export const patrolMethods = {
  patrol(s, time, delta) {
    this.patrols ??= new Map();
    const seen = new Set();
    // Jam gambar yang mulus milik kurir (moveCouriers); jam aturan sendiri hanya maju tiap 100 ms.
    const carry = this.courierClock - (s.day * 1440 + s.time);

    const dirty = sweepTargets(s);
    for (const [n, { st, plot }] of activePosts(s, 'sampah').entries()) {
      const officer = this.officer(seen, `sampah:${plot}`, 'cast_bersih_');
      const home = world(blockOf(plot), front(st)), job = st.job;
      if (job && s.stalls[job.plot]) {
        const to = s.stalls[job.plot], key = `${job.plot}:${to.c}:${to.r}:${st.c}:${st.r}`;
        if (officer.key !== key) {
          // Tugas baru saat masih di jalan pulang: lewat pos dari tempatnya sekarang, tidak meloncat.
          this.route(officer, key, cleanerPath(s, plot, job.plot), officer.path && officer.back < HOME_MS);
        }
        const t = still ? 1 : 1 - (job.walk - carry) / job.trip;
        this.place(officer, this.along(officer, t, delta), time, !job.walk && !officer.lag);
        officer.back = 0;
      } else if (dirty.length && !still) {
        // Tiap petugas mulai dari tempat berbeda, supaya tidak menyapu bertumpuk.
        const others = dirty.filter(i => i !== plot), spots = others.length ? others : dirty;
        const round = this.courierClock / 20 + n * 0.37, target = spots[(Math.floor(round) + n * 3) % spots.length], to = s.stalls[target];
        const key = `sapu:${target}:${to.c}:${to.r}:${st.c}:${st.r}`;
        if (officer.key !== key) this.route(officer, key, cleanerPath(s, plot, target));
        const k = round % 1, far = Math.min(1, Math.min(k, 1 - k) * 2.6);
        // Di tempat tujuan ia mondar-mandir kecil sambil mengayun sapu.
        const spot = this.along(officer, far, delta), there = far === 1 && !officer.lag, sway = there ? Math.sin(time / 450) * 22 : 0;
        this.place(officer, { x: spot.x + sway, y: spot.y + sway / 4 }, time, there);
        if (there) this.dust(officer, time);
        officer.back = HOME_MS;
      } else if (officer.path && !still && (officer.back < HOME_MS || officer.lag)) {
        officer.back += delta; // pulang hanya tontonan; aturan tidak menghitungnya
        this.place(officer, this.along(officer, Math.max(0, 1 - officer.back / HOME_MS), delta), time);
      } else {
        Object.assign(officer, { path: null, key: null, lag: false });
        this.place(officer, home, time);
      }
    }

    const guard = s.incident?.guard;
    for (const [type, frames] of [['keamanan', 'cast_satpam_'], ['posko', 'cast_medis_']]) {
      for (const { st, plot } of activePosts(s, type)) {
        const officer = this.officer(seen, `${type}:${plot}`, frames);
        const home = world(blockOf(plot), front(st));
        officer.duty = guard?.plot === plot && type === DISPATCH[s.incident.type].post;
        if (officer.duty) {
          if (officer.key !== guard.at) this.route(officer, guard.at, [home, ...crossing(routesFor(s, plot).leave, [...ENTRY, SPOT])]);
          officer.at = still ? 1 : 1 - (guard.at - s.time - carry) / guard.trip;
          officer.back = 0;
          this.place(officer, this.along(officer, officer.at, delta), time);
        } else if (officer.path && !still && (officer.back < 1 || officer.lag)) {
          // Jalan pulang dari tempat terakhirnya; medis membawa yang pingsan.
          officer.back += delta / (HOME_MS * 2);
          const t = (officer.at ?? 1) * Math.max(0, 1 - officer.back);
          this.place(officer, this.along(officer, t, delta), time);
          if (type === 'posko' && this.patient) this.place(this.officer(seen, `pasien:${plot}`, 'walker4_'), pointAlong(officer.path, (officer.t ?? t) + 0.04), time);
        } else {
          Object.assign(officer, { path: null, key: null, lag: false, back: 1 });
          this.place(officer, home, time);
        }
      }
    }

    // Teknisi mendatangi wahana yang diservis; badut dan pengantar minum berkeliling di kompleknya.
    for (const { st, plot } of activePosts(s, 'bengkel')) {
      const officer = this.officer(seen, `bengkel:${plot}`, 'cast_teknisi_'), home = world(blockOf(plot), front(st)), job = st.job;
      if (!job || !s.stalls[job.plot]) { Object.assign(officer, { path: null, key: null, lag: false }); this.place(officer, home, time); continue; }
      const to = s.stalls[job.plot], key = `${job.plot}:${to.c}:${to.r}:${st.c}:${st.r}`;
      if (officer.key !== key) this.route(officer, key, cleanerPath(s, plot, job.plot));
      this.place(officer, this.along(officer, still ? 1 : 1 - (job.walk - carry) / job.trip, delta), time, !job.walk && !officer.lag);
    }
    for (const [type, frames] of [['promosi', 'cast_badut_'], ['airminum', 'cast_minum_']]) {
      for (const { st, plot } of activePosts(s, type)) {
        const officer = this.officer(seen, `${type}:${plot}`, frames), home = world(blockOf(plot), front(st));
        const stalls = s.stalls.flatMap((o, i) => (isStall(o) && blockOf(i) === blockOf(plot) ? [i] : []));
        if (!stalls.length || still) { this.place(officer, home, time); continue; }
        const round = this.courierClock / 24 + (type === 'airminum' ? 0.5 : 0), target = stalls[Math.floor(round) % stalls.length];
        const key = `${target}:${s.stalls[target].c}:${s.stalls[target].r}:${st.c}:${st.r}`;
        if (officer.key !== key) this.route(officer, key, cleanerPath(s, plot, target));
        const k = round % 1;
        this.place(officer, this.along(officer, Math.min(1, Math.min(k, 1 - k) * 2.6), delta), time);
      }
    }

    for (const { st, plot } of activePosts(s, 'pangkalan')) {
      if (!s.autoStock) continue;
      const officer = this.officer(seen, `pangkalan:${plot}`, 'cast_manajer_');
      const stalls = s.stalls.flatMap((o, i) => (isStall(o) && s.blocks[blockOf(i)] ? [i] : []));
      const home = world(blockOf(plot), front(st));
      if (!stalls.length || still) { this.place(officer, home, time); continue; }
      // Keliling hanya tontonan: pergi ke satu lapak, memeriksa, lalu kembali, bergiliran.
      const round = this.courierClock / 30, target = stalls[Math.floor(round) % stalls.length];
      const key = `${target}:${s.stalls[target].c}:${s.stalls[target].r}:${st.c}:${st.r}`;
      if (officer.key !== key) this.route(officer, key, cleanerPath(s, plot, target));
      const k = round % 1;
      this.place(officer, this.along(officer, Math.min(1, Math.min(k, 1 - k) * 2.6), delta), time);
    }

    this.patrols.forEach((officer, key) => {
      if (seen.has(key)) return;
      officer.sprite.destroy();
      this.patrols.delete(key);
    });
  },

  // Rute baru saat masih di jalan (away) atau tertinggal: pulang dulu lewat rute lama, supaya tidak meloncat atau memotong jalan.
  route(officer, key, path, away = false) {
    if (away) officer.lag = true;
    officer.home = officer.lag && officer.t > 0;
    if (!officer.home) Object.assign(officer, { key, path, t: officer.lag ? 0 : null });
  },

  // Titik petugas di rutenya. Aturan menentukan t; gambarnya boleh tertinggal karena menunggu kendaraan, lalu menyusul.
  // shortcut: di 12x satu frame bisa beberapa ubin, jadi tikungan di tepi jalan sesekali terlewat; pecah langkahnya kalau mengganggu.
  along(officer, t, delta) {
    const { path, home } = officer;
    if (still) return pointAlong(path, t);
    officer.t ??= t;
    officer.home = false;
    if (home) t = 0;
    let next = t;
    if (officer.lag) {
      const length = path.slice(1).reduce((sum, p, n) => sum + Math.hypot(p.x - path[n].x, p.y - path[n].y), 0) || 1;
      const most = CATCH_UP * Math.max(1, ui.speed) * delta / length;
      next = officer.t + Math.max(-most, Math.min(most, t - officer.t));
    }
    const here = pointAlong(path, officer.t), to = pointAlong(path, next), dx = to.x - here.x, dy = to.y - here.y;
    if (this.trafficAhead(here.x, here.y, dx, dy, 1, Math.abs(tileAt(dx, dy).r))) {
      officer.lag = true;
      return here;
    }
    officer.t = next;
    officer.lag = home || next !== t;
    return to;
  },

  dust(officer, time) {
    if (time < (officer.puff ?? 0)) return;
    officer.puff = time + 280;
    const { x, y } = officer.sprite, side = Math.random() < 0.5 ? -1 : 1;
    const puff = this.add.circle(x + side * 14, y - 4, 5, 0xf3e2bd, 0.85).setDepth(y + 1);
    this.tweens.add({ targets: puff, x: puff.x + side * 14, y: y - 18, scale: 2, alpha: 0, duration: 550, onComplete: () => puff.destroy() });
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
