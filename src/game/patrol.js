// Petugas keliling di peta. Posisinya dibaca dari state tiap frame; hasilnya dihitung di src/rules/officers.js.
import { iso, still } from './iso.js';
import { BLOCK_AT, pointAlong, routesFor } from './routes.js';
import { ENTRY, SPOT } from './scenes.js';
import { areaOf, frontCells, pathBetween } from '../rules/land.js';
import { DISPATCH, activePosts, sweepTargets } from '../rules/officers.js';
import { blockOf } from '../rules/places.js';
import { isStall } from '../rules/stalls.js';
import { GOODS } from '../rules/constants.js';
import { ui } from '../ui/core.js';

const HOME_MS = 1200;
const at = ([c, r]) => iso(c, r);
const front = st => frontCells(areaOf(st))[Math.floor(GOODS[st.type].size / 2)];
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

    const dirty = sweepTargets(s);
    for (const [n, { st, plot }] of activePosts(s, 'sampah').entries()) {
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
      } else if (dirty.length && !still) {
        // Tiap petugas mulai dari tempat berbeda, supaya tidak menyapu bertumpuk.
        const others = dirty.filter(i => i !== plot), spots = others.length ? others : dirty;
        const round = this.courierClock / 20 + n * 0.37, target = spots[(Math.floor(round) + n * 3) % spots.length], to = s.stalls[target];
        const key = `sapu:${target}:${to.c}:${to.r}:${st.c}:${st.r}`;
        if (officer.key !== key) Object.assign(officer, { key, path: cleanerPath(s, plot, target) });
        const k = round % 1, far = Math.min(1, Math.min(k, 1 - k) * 2.6);
        // Di tempat tujuan ia mondar-mandir kecil sambil mengayun sapu.
        const spot = pointAlong(officer.path, far), sway = far === 1 ? Math.sin(time / 450) * 22 : 0;
        this.place(officer, { x: spot.x + sway, y: spot.y + sway / 4 }, time, far === 1);
        if (far === 1) this.dust(officer, time);
        officer.back = HOME_MS;
      } else if (officer.path && !still && officer.back < HOME_MS) {
        officer.back += delta; // pulang hanya tontonan; aturan tidak menghitungnya
        this.place(officer, pointAlong(officer.path, 1 - officer.back / HOME_MS), time);
      } else {
        Object.assign(officer, { path: null, key: null });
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
          if (officer.key !== guard.at) Object.assign(officer, { key: guard.at, path: [home, ...routesFor(s, plot).leave.map(at), ...ENTRY.map(at), at(SPOT)] });
          officer.at = still ? 1 : 1 - (guard.at - s.time - carry) / guard.trip;
          officer.back = 0;
          this.place(officer, pointAlong(officer.path, officer.at), time);
        } else if (officer.path && !still && officer.back < 1) {
          // Jalan pulang dari tempat terakhirnya; medis membawa yang pingsan.
          officer.back += delta / (HOME_MS * 2);
          const t = (officer.at ?? 1) * (1 - officer.back);
          this.place(officer, pointAlong(officer.path, t), time);
          if (type === 'posko' && this.patient) this.place(this.officer(seen, `pasien:${plot}`, 'walker4_'), pointAlong(officer.path, t + 0.04), time);
        } else {
          Object.assign(officer, { path: null, key: null, back: 1 });
          this.place(officer, home, time);
        }
      }
    }

    // Teknisi mendatangi wahana yang diservis; badut dan pengantar minum berkeliling di kompleknya.
    for (const { st, plot } of activePosts(s, 'bengkel')) {
      const officer = this.officer(seen, `bengkel:${plot}`, 'cast_teknisi_'), home = world(blockOf(plot), front(st)), job = st.job;
      if (!job || !s.stalls[job.plot]) { Object.assign(officer, { path: null, key: null }); this.place(officer, home, time); continue; }
      const to = s.stalls[job.plot], key = `${job.plot}:${to.c}:${to.r}:${st.c}:${st.r}`;
      if (officer.key !== key) Object.assign(officer, { key, path: cleanerPath(s, plot, job.plot) });
      this.place(officer, pointAlong(officer.path, still ? 1 : 1 - (job.walk - carry) / job.trip), time, !job.walk);
    }
    for (const [type, frames] of [['promosi', 'cast_badut_'], ['airminum', 'cast_minum_']]) {
      for (const { st, plot } of activePosts(s, type)) {
        const officer = this.officer(seen, `${type}:${plot}`, frames), home = world(blockOf(plot), front(st));
        const stalls = s.stalls.flatMap((o, i) => (isStall(o) && blockOf(i) === blockOf(plot) ? [i] : []));
        if (!stalls.length || still) { this.place(officer, home, time); continue; }
        const round = this.courierClock / 24 + (type === 'airminum' ? 0.5 : 0), target = stalls[Math.floor(round) % stalls.length];
        const key = `${target}:${s.stalls[target].c}:${s.stalls[target].r}:${st.c}:${st.r}`;
        if (officer.key !== key) Object.assign(officer, { key, path: cleanerPath(s, plot, target) });
        const k = round % 1;
        this.place(officer, pointAlong(officer.path, Math.min(1, Math.min(k, 1 - k) * 2.6)), time);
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
      if (officer.key !== key) Object.assign(officer, { key, path: cleanerPath(s, plot, target) });
      const k = round % 1;
      this.place(officer, pointAlong(officer.path, Math.min(1, Math.min(k, 1 - k) * 2.6)), time);
    }

    this.patrols.forEach((officer, key) => {
      if (seen.has(key)) return;
      officer.sprite.destroy();
      this.patrols.delete(key);
    });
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
