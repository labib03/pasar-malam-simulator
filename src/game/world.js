// Peta pasar malam.
import * as Phaser from 'phaser';
import { Base, frameOf } from './base.js';
import { effectsMethods } from './effects.js';
import { groundMethods } from './ground.js';
import { TH, TW, center, corners, inRect, iso, still, tileAt } from './iso.js';
import { BH, GATE, BLOCK_AT, BW, FIELD, ICON_PARK, LOOK, LOTS, RIVER, ROAD, blockRect, plotRect } from './layout.js';
import { GATE_HALF, gatesOf } from './routes.js';
import { lightMethods } from './lights.js';
import { crewMethods } from './crew.js';
import { movementMethods } from './movement.js';
import { patrolMethods } from './patrol.js';
import { sceneMethods } from './scenes.js';
import { queueMethods } from './queue.js';
import { lotMethods } from './lot.js';
import { rideMethods } from './riders.js';
import { chatterMethods } from './chatter.js';
import { fieldMethods } from './field.js';
import { landmarkMethods } from './landmark-park.js';
import { stallViewsMethods } from './stall-views.js';
import { crowded } from '../rules/conditions.js';
import { GOODS } from '../rules/constants.js';
import { LEGACY, inLastCity } from '../rules/legacy.js';
import { DECORATIONS } from '../rules/progress.js';
import { LANDMARK_RANK } from '../rules/landmarks.js';
import { BALAI_FRAME } from './tier-frames.js';
import { frontCells, placeBlock } from '../rules/land.js';
import { BLOCKS, blockOf, cityOf } from '../rules/places.js';
import { ui } from '../ui/core.js';
import { rp } from '../ui/dom.js';
import { reveal, revealed } from '../ui/loader.js';

export class World extends Base {
  constructor() {
    super('world');
  }

  create() {
    this.items = [];
    this.stallViews = [];
    this.signature = '';
    this.arriving = new Set(); // lapak yang penjualnya masih di jalan
    this.stallCrew = new Map(); // isi tiap lapak, disembunyikan sampai penjualnya sampai
    this.cast = null;
    this.crowd = null;
    this.incidentType = null;
    this.wasOpen = undefined;
    this.stallLights = [];
    this.couriers = new Map();
    this.queues = new Map();
    this.badges = new Map();
    this.setup();
    this.blocks = cityOf(ui.state).blocks;
    this.look = LOOK[ui.state.city];
    this.edge = BLOCK_AT[this.blocks - 1].c + BW; // kolom paling timur
    // Utara dilebihkan supaya puncak Ikon Dunia bisa digeser keluar dari balik HUD; HUD di HP lebih tinggi.
    const north = this.scale.width <= 900 ? 1400 : 900;
    this.bounds = [-2200, -north, (this.edge + 14 + 8) * TW + 1500, (this.edge + 14 + 45) * TH + north];
    this.cameras.main.setBounds(...this.bounds);
    this.setupLights();
    this.drawMap();
    this.decorate();
    this.marker = this.add.graphics().setDepth(-5);
    this.focus(0, true);
    if (!still) {
      this.time.addEvent({ delay: 3200, loop: true, callback: () => this.traffic() });
      this.time.addEvent({ delay: 1600, loop: true, callback: () => this.passerby() });
      this.time.addEvent({ delay: 450, loop: true, callback: () => this.firework() });
    }
    ui.attach(this);
    // Masuk ke pasar: kamera mendekat pelan sambil tirai terbuka.
    if (!still) {
      const cam = this.cameras.main, zoom = cam.zoom;
      cam.setZoom(zoom * 0.86);
      revealed.then(() => cam.zoomTo(zoom, 900, 'Cubic.easeOut'));
    }
    reveal();
  }

  decorate() {
    // Acak tetap (bukan Math.random) supaya peta selalu sama.
    const rnd = new Phaser.Math.RandomDataGenerator(['lentera']);
    const busy = (c, r) => (inLastCity(ui.state) && c >= 2 && c <= 34 && r >= -11 && r <= -2) || (c >= -1 && c <= this.edge + 9 && r >= -2 && r <= RIVER - 1) || (r >= ROAD[0] - 2 && r <= ROAD[1] + 3) || r >= RIVER - 1 || (c <= -1 && r >= ROAD[1] + 2) ||
      (c >= -10 && c <= -1 && r >= 1 && r <= 12) || // halaman Balai Pasar
      inRect({ c, r }, { c: ICON_PARK.c - 2, r: ICON_PARK.r - 3, w: ICON_PARK.w + 3, h: ICON_PARK.h + 4 }); // Komplek Ikon Dunia
    for (let r = -7; r < RIVER; r += 2) {
      for (let c = -8; c < this.edge + 14; c += 2) {
        if (busy(c, r) || rnd.frac() > 0.5) continue;
        const p = iso(c + rnd.frac(), r + rnd.frac());
        const house = rnd.frac() < 0.22;
        const name = house ? 'house' + rnd.between(0, 2) : rnd.pick([...this.look.deco, ...this.look.deco, 'beringin', 'bambu']);
        const image = this.art(p.x, p.y, name).setDepth(p.y);
        if (!house && name.startsWith('tree')) this.sway(image, 1.6, 1800 + rnd.between(0, 900));
        if (house) { // jendela menyala
          this.pool(this.fixedLights, p.x, p.y - 12, 62, 40, 0xffc872, 0.5);
          this.halo(p.x, p.y - 20, 40, 0xffc25a, 0.5);
        }
      }
    }
    for (let n = 0; n < 420; n++) {
      const c = rnd.realInRange(-8, this.edge + 12), r = rnd.realInRange(-6, RIVER - 1);
      const paved = (r > ROAD[0] - 2 && r < ROAD[1] + 3) || [...Object.values(LOTS), ICON_PARK].some(area => inRect({ c, r }, area)) || BLOCK_AT.slice(0, this.blocks).some((b, i) => inRect({ c, r }, blockRect(i)));
      if (!paved) { const p = iso(c, r); this.art(p.x, p.y, rnd.pick(['tuft', 'tuft', 'tuft', 'flower', 'rock'])).setDepth(-90000); }
    }
    // Dua lapis dengan kedalaman tiang masing-masing, supaya yang lewat ada di antara keduanya.
    const arch = iso(GATE.c, GATE.r);
    this.art(arch.x, arch.y, 'gate_back').setDepth(iso(GATE.c, GATE.r - GATE.half).y);
    this.art(arch.x, arch.y, 'gate').setDepth(iso(GATE.c, GATE.r + GATE.half).y);
    this.pool(this.fixedLights, arch.x, arch.y - 50, 170, 130, 0xffb45a, 0.85);
    this.halo(arch.x, arch.y - 105, 190, 0xff9a3a, 0.28);
    this.riverLights(-8, this.edge + 12);
    if (ui.state.city === 1) {
      [2, 13, 25, 39, 52].forEach((c, n) => {
        const p = iso(c, RIVER + 2.5 + (n % 2) * 2), boat = this.art(p.x, p.y, 'boat').setDepth(-60);
        if (!still) this.tweens.add({ targets: boat, y: p.y - 5, angle: 3, duration: 1700 + n * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      });
    }
    // Tiang lampu dan untaian lampu di sekeliling tiap blok.
    const wire = this.add.graphics().setDepth(-4);
    this.wires = []; // dipakai juga untuk menggantung bendera acara
    BLOCK_AT.slice(0, this.blocks).forEach((block, n) => {
      const pts = corners(blockRect(n)), gate = gatesOf(n);
      // Untaian lampu dari titik a ke z, dibagi sekian ruas.
      const fence = (a, z, parts) => {
        for (let k = 0; k <= parts; k++) this.art(a.x + (z.x - a.x) * k / parts, a.y + (z.y - a.y) * k / parts, 'post').setDepth(a.y + (z.y - a.y) * k / parts);
        for (let k = 0; k < parts; k++) {
          const x = a.x + (z.x - a.x) * k / parts, y = a.y + (z.y - a.y) * k / parts;
          const nx = x + (z.x - a.x) / parts, ny = y + (z.y - a.y) / parts;
          const curve = new Phaser.Curves.QuadraticBezier(
            new Phaser.Math.Vector2(x, y - 37), new Phaser.Math.Vector2((x + nx) / 2, (y + ny) / 2 - 26), new Phaser.Math.Vector2(nx, ny - 37));
          wire.lineStyle(1.2, 0x5a4232).strokePoints(curve.getPoints(8));
          this.wires.push(curve);
          const hang = this.art((x + nx) / 2, (y + ny) / 2 - 32, 'lantern' + (k % 2)).setDepth(Math.max(y, ny));
          this.sway(hang, 6, 1300 + (k % 4) * 170);
          this.lamp(hang.x, hang.y + 12);
        }
      };
      const roadSide = gate.north ? 2 : 0;
      pts.forEach((a, side) => {
        if (side !== roadSide) fence(a, pts[(side + 1) % 4], side % 2 ? 4 : 5);
      });
      const row = block.r + gate.edge;
      const cuts = [0, gate.in - GATE_HALF, gate.in + GATE_HALF, gate.out - GATE_HALF, gate.out + GATE_HALF, BW];
      for (let k = 0; k < cuts.length; k += 2) fence(iso(block.c + cuts[k], row), iso(block.c + cuts[k + 1], row), Math.ceil((cuts[k + 1] - cuts[k]) / 3));
      [['pintu_masuk', gate.in], ['pintu_keluar', gate.out]].forEach(([frame, col]) => {
        const p = iso(block.c + col, row);
        this.art(p.x, p.y, frame).setDepth(p.y);
      });
    });
    // Umbul-umbul di sudut blok dan bangku di trotoar.
    BLOCK_AT.slice(0, this.blocks).forEach(b => {
      [[b.c - 0.6, b.r + BH], [b.c + BW + 0.6, b.r + BH]].forEach(([c, r]) => {
        if (Math.abs(c - GATE.c) < 1 && Math.abs(r - GATE.r) < 4) return; // jangan berdempetan dengan gapura
        const p = iso(c, r);
        this.sway(this.art(p.x, p.y, 'umbul').setDepth(p.y), 4, 1600);
      });
    });
    for (let c = 4; c < this.edge; c += 9) {
      const p = iso(c, ROAD[1] + 1.8);
      this.art(p.x, p.y, 'bangku').setDepth(p.y);
    }
    // Burung dan awan untuk siang hari.
    this.clouds = [0, 1, 2, 3].map(n => {
      // Bayangan awan yang lembut, bukan bidang putih bertepi tegas.
      const cloud = this.add.image(-1300 + n * 750, -100 + n * 260, 'glow').setDisplaySize(620, 300).setTint(0x2f4a3a).setAlpha(0.13).setDepth(8000);
      if (!still) this.tweens.add({ targets: cloud, x: cloud.x + 900, duration: 60000, yoyo: true, repeat: -1 });
      return cloud;
    });
  }

  // ---------- isi peta yang bisa berubah ----------
  sync(s, selected) {
    const blackout = s.incident?.type === 'listrik';
    const raining = s.weather === 'gerimis' || s.incident?.type === 'hujan';
    this.weatherFx(raining);
    this.syncAudience(s);
    this.incidentFx(s.incident);
    this.clouds.forEach(c => c.setVisible(s.time < 1020));
    this.trackCouriers(s);
    const open = s.time >= 960 && !s.libur;
    const litter = Math.round((100 - s.bersih) / 4);
    // Pasar baru saja dibuka: penjual berjalan ke lapaknya, tidak muncul tiba-tiba.
    if (open && this.wasOpen === false && !still) this.callSellers(s);
    this.wasOpen = open;
    const packed = s.blocks.map((own, b) => own && crowded(s, b));
    const signature = JSON.stringify([s.legacy, s.balai, !!s.balaiWork, s.decor, s.ikon, s.megah, s.rank >= LANDMARK_RANK, s.festival, s.blocks, ui.placing, s.parking, s.motorLv, s.mobilLv, selected, open, s.day, this.fieldKey(s), litter, packed, s.staff.map(p => p.plot),
      s.stalls.map(st => st && [st.c, st.r, st.dir, st.type, st.level, !!st.work, !!s.stock[GOODS[st.type].item], st.kondisi < 45, st.kondisi <= 0])]);
    if (signature !== this.signature) {
      this.signature = signature;
      this.rebuild(s, selected, open);
    }
    this.light(s, blackout, raining);
    this.stallViews.forEach(v => v.site && this.progress(v.site, s.stalls[v.i]));
  }

  rebuild(s, selected, open) {
    this.items.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); });
    this.items = [];
    this.stallViews = [];
    this.stallCrew.clear();
    this.stallLights = [];
    this.halos = this.halos.filter(h => h.active);
    const add = (...o) => { this.items.push(...o); return o[0]; };
    const sign = (x, y, value) => {
      add(this.add.rectangle(x, y, 4, 20, 0x6b4a2f).setDepth(y),
        this.label(x, y - 20, value, '#3a2a10', '#ffd35c')); // di atas peta cahaya supaya terbaca malam hari
    };

    BLOCK_AT.slice(0, this.blocks).forEach((b, n) => {
      if (s.blocks[n]) return;
      // Lahan yang belum dibeli: hamparan rumput rapi.
      const shade = this.add.graphics().setDepth(-6);
      this.quad(shade, this.look.grass[0], corners(blockRect(n)));
      this.quad(shade, 0x3f6b2a, corners(blockRect(n)), 0.1);
      shade.lineStyle(3, 0xfff1d6, 0.45).strokePoints(corners(blockRect(n)), true);
      add(shade);
      const wild = new Phaser.Math.RandomDataGenerator(['kosong' + n]);
      for (let k = 0; k < 40; k++) {
        const t = iso(b.c + wild.realInRange(0.5, BW - 0.5), b.r + wild.realInRange(0.5, BH - 0.5));
        add(this.art(t.x, t.y, wild.pick(['tuft', 'tuft', 'tuft', 'flower'])).setDepth(-5.5));
      }
      const p = center(blockRect(n));
      sign(p.x, p.y, `${BLOCKS[n].name}\n${rp(BLOCKS[n].price)}`);
    });

    const before = this.known;
    this.known = s.stalls.map(st => st?.type);
    BLOCK_AT.slice(0, this.blocks).forEach((b, n) => {
      if (!s.blocks[n] || s.stalls.some((st, i) => st && blockOf(i) === n)) return;
      const p = center(blockRect(n));
      add(this.label(p.x, p.y, '+ Ketuk lahan untuk membangun', '#ffffff', '#2f7d4a', 14));
    });
    s.stalls.forEach((st, i) => {
      if (!st || !s.blocks[blockOf(i)]) return;
      const area = plotRect(i, st), p = center(area);
      const edge = add(this.add.graphics().setDepth(-6));
      edge.fillStyle(0xffffff, 0.35).fillPoints(corners(area), true)
        .lineStyle(2, 0xfff1d6, 0.8).strokePoints(corners(area), true);
      const first = this.items.length;
      this.stallView(s, st, i, p, open, add);
      if (before && before[i] !== st.type && !still) {
        this.items.slice(first).filter(o => o.type === 'Image').forEach(o =>
          this.tweens.add({ targets: o, alpha: { from: 0, to: 1 }, scaleX: { from: o.scaleX * 0.9, to: o.scaleX }, scaleY: { from: o.scaleY * 0.9, to: o.scaleY }, duration: 220, ease: 'Cubic.easeOut' }));
      }
    });

    this.eventDecor(s, add);
    // Balai Pasar di utara lapangan; diketuk untuk membuka lembar Juragan.
    const hall = iso(-5, 6), stage = s.balai >= 10 ? 4 : s.balai >= 7 ? 3 : s.balai >= 4 ? 2 : 1;
    const balai = add(this.plate(hall.x, hall.y, `balai${stage}`, BALAI_FRAME).setDepth(hall.y).setInteractive({ useHandCursor: true }));
    this.pool(this.stallLights, hall.x, hall.y - 30, 170, 115, 0xffc872, 0.85);
    this.halo(hall.x, hall.y - 50, 150, 0xffb050, 0.2, add);
    // Ketukannya ditangani di tap(): pendengar sendiri akan langsung ditimpa oleh ketukan peta.
    this.hall = [balai, add(this.label(hall.x, hall.y + 30, `Balai Pasar Lv${s.balai}${s.balaiWork ? ' · dikerjakan' : ''}`, '#3a2a10', '#ffd35c', 13))];
    DECORATIONS.filter(d => s.decor.includes(d.id)).forEach((d, n) => {
      const spot = iso(4 + n * 2.4, -2);
      add(this.art(spot.x, spot.y, d.frame).setDepth(spot.y));
    });
    this.drawLandmarks(s, add);
    this.drawField(s, add);
    LEGACY.slice(0, s.legacy).forEach((stage, n) => {
      const p = iso(8 + n * 11, -5.5);
      add(this.art(p.x, p.y, stage.id).setDepth(p.y), this.label(p.x, p.y + 26, stage.name, '#3a2a10', '#ffd35c', 13));
    });

    BLOCK_AT.slice(0, this.blocks).forEach((b, n) => {
      if (!s.blocks[n] || !crowded(s, n)) return;
      const p = center(blockRect(n));
      add(this.label(p.x, p.y - 30, 'Sesak!', '#ffffff', '#c4402f', 16));
    });
    // Karyawan berdiri di samping lapaknya dengan nama.
    if (open) s.staff.forEach(w => {
      const st = s.stalls[w.plot];
      if (!st || st.work || !s.blocks[blockOf(w.plot)]) return;
      const area = plotRect(w.plot, st), p = iso(area.c, area.r + area.h);
      const look = `walker${w.name.length % 8}_4`;
      const worker = add(this.art(p.x + 10, p.y - 4, look, 0.9).setDepth(p.y + 40).setFlipX(true));
      const tag = add(this.label(p.x + 10, p.y - 70, w.name, '#ffffff', '#2f7d4a', 11));
      this.stroll(worker, `walker${w.name.length % 8}_`, tag, w.plot);
      this.join(w.plot, worker, tag);
    });

    // Lapak makanan yang kotor (sama dengan label "kotor") menodai lantai di sekelilingnya.
    const grime = add(this.add.graphics().setDepth(-5.8)), spots = new Phaser.Math.RandomDataGenerator(['noda']);
    s.stalls.forEach((st, i) => {
      if (!st || st.work || !s.blocks[blockOf(i)] || !GOODS[st.type].food || st.kondisi >= 45) return;
      const area = plotRect(i, st);
      for (let k = 0; k < 9; k++) {
        const t = iso(area.c + spots.realInRange(-0.2, area.w + 0.2), area.r + spots.realInRange(-0.2, area.h + 0.8));
        this.stain(grime, spots, t.x, t.y, 34);
        if (k < 3) add(this.art(t.x, t.y, `litter${k % 2}`).setDepth(-3));
      }
    });

    // Sampah dan noda berserakan sebanding dengan kotornya pasar.
    const rnd = new Phaser.Math.RandomDataGenerator(['sampah']);
    const owned = BLOCK_AT.slice(0, this.blocks).filter((b, n) => s.blocks[n]);
    for (let n = 0; n < Math.round((100 - s.bersih) / 4) * owned.length; n++) {
      const b = owned[n % owned.length], t = iso(b.c + rnd.realInRange(0, BW), b.r + rnd.realInRange(0, BH));
      add(this.art(t.x, t.y, `litter${n % 2}`).setDepth(-3));
      this.stain(grime, spots, t.x, t.y, 30);
    }

    this.drawLots(s, add, sign, open);

    this.marker.clear();
    const mark = (area, color, line) => this.marker.fillStyle(color, 0.3).fillPoints(corners(area), true).lineStyle(5, line).strokePoints(corners(area), true);
    const st = selected?.kind === 'plot' && s.stalls[selected.id];
    if (st) mark(plotRect(selected.id, st), 0xfff1a8, 0xffd35c);
    else if (selected?.kind === 'block') mark(blockRect(selected.id), 0xfff1a8, 0xffd35c);
    else if (selected?.kind === 'parking') Object.values(LOTS).forEach(area => mark(area, 0xfff1a8, 0xffd35c));
    else if (selected?.kind === 'tile') mark({ c: BLOCK_AT[selected.id].c + selected.c, r: BLOCK_AT[selected.id].r + selected.r, w: 1, h: 1 }, 0xfff1a8, 0xffd35c);
    if (ui.placing) this.ghost(s, ui.placing, mark, add);
  }

  // Bayangan bangunan yang sedang ditaruh: hijau boleh, merah tidak. Baris depan = tempat antre.
  ghost(s, { type, block, c, r, from, dir = 0 }, mark, add) {
    const n = GOODS[type].size, area = { c: BLOCK_AT[block].c + c, r: BLOCK_AT[block].r + r, w: n, h: n }, p = center(area);
    const bad = !!placeBlock(s, block, type, c, r, from, dir);
    mark(area, bad ? 0xe4483f : 0x57c27a, bad ? 0xc4302b : 0x2f7d4a);
    this.marker.fillStyle(bad ? 0xe4483f : 0x57c27a, 0.18);
    frontCells({ c: area.c, r: area.r, n, dir }).forEach(([x, y]) => this.marker.fillPoints(corners({ c: x, r: y, w: 1, h: 1 }), true));
    add(this.building(p.x, p.y, type, dir).setDepth(9460).setAlpha(0.7));
    if (!dir && !GOODS[type].facility && GOODS[type].size < 4) add(this.art(p.x, p.y, `${type}_front`).setDepth(9461).setAlpha(0.7));
    if (dir === 1 && !GOODS[type].facility) add(this.plate(p.x, p.y, `${type}_d1_front`, frameOf(type)).setDepth(9461).setAlpha(0.7));
  }

  update(time, delta) {
    this.moveCouriers(delta);
    this.trackVehicles(delta);
    this.stallViews.forEach(v => { if (v.open && v.parts.length) this.spin(v, time); });
    this.rideAlong(delta);
    this.chat(delta);
    this.serveQueues(delta);
    this.animatePeople(time);
    this.patrol(ui.state, time, delta);
    this.glow(time);
  }

  focus(block, instant) {
    const p = center(blockRect(block)), cam = this.cameras.main;
    if (instant) {
      cam.setZoom(Phaser.Math.Clamp(Math.min(this.scale.width / 900, this.scale.height / 640), 0.45, 1.3));
      cam.centerOn(p.x, p.y + 20);
    } else cam.pan(p.x, p.y + 20, still ? 0 : 450, 'Sine.easeInOut');
  }

  focusIcons() {
    // Diperkecil sampai seluruh pelataran muat, dan digeser turun supaya puncaknya tidak di balik HUD.
    const p = center(ICON_PARK), cam = this.cameras.main, narrow = this.scale.width <= 900;
    cam.setZoom(Phaser.Math.Clamp(this.scale.width / (narrow ? 1020 : 1300), 0.36, 1.1));
    cam.pan(p.x, p.y - (narrow ? 420 : 90), still ? 0 : 450, 'Sine.easeInOut');
  }

  focusField() {
    const p = center(FIELD), cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Clamp(this.scale.width / 1000, 0.45, 1.1));
    cam.pan(p.x, p.y - (this.scale.width <= 900 ? 60 : 20), still ? 0 : 450, 'Sine.easeInOut');
  }

  // Kamera ke bayangan bangunan; di layar sempit digeser ke atas karena panel menutupi bagian bawah.
  showPlacing() {
    const { type, block, c, r } = ui.placing, n = GOODS[type].size, cam = this.cameras.main;
    const p = center({ c: BLOCK_AT[block].c + c, r: BLOCK_AT[block].r + r, w: n, h: n });
    const lift = this.scale.width <= 900 ? (this.scale.height * 0.1) / cam.zoom : 0;
    cam.pan(p.x, p.y + lift, still ? 0 : 300, 'Sine.easeInOut');
  }

  // Memegang bayangan bangunan: simpan jarak jari ke sudut bangunan supaya tidak meloncat.
  grab(x, y) {
    if (!ui.placing) return null;
    const { type, block, c, r } = ui.placing, n = GOODS[type].size;
    const left = BLOCK_AT[block].c + c, top = BLOCK_AT[block].r + r, p = center({ c: left, r: top, w: n, h: n });
    const t = tileAt(x, y);
    const onFloor = inRect(t, { c: left - 0.5, r: top - 0.5, w: n + 1, h: n + 1 });
    const onImage = Math.abs(x - p.x) < n * 26 && y > p.y - 130 && y < p.y + n * 12;
    return onFloor || onImage ? { c: t.c - left, r: t.r - top } : null;
  }

  dragTo(x, y, held) {
    if (!ui.placing) return;
    const t = tileAt(x, y), { block, c, r, type } = ui.placing, n = GOODS[type].size;
    const toC = Math.round(t.c - held.c - BLOCK_AT[block].c), toR = Math.round(t.r - held.r - BLOCK_AT[block].r);
    if (toC !== c || toR !== r) ui.movePlacing(block, Math.min(BW - n, Math.max(0, toC)), toR);
  }

  // Tombol panah papan ketik menggeser bayangan satu ubin.
  nudgePlacing(key) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    if (!ui.placing || !step) return false;
    ui.movePlacing(ui.placing.block, ui.placing.c + step[0], ui.placing.r + step[1]);
    return true;
  }

  tap(x, y) {
    const t = tileAt(x, y), s = ui.state;
    const block = BLOCK_AT.slice(0, this.blocks).findIndex((b, n) => inRect(t, blockRect(n)));
    const own = block >= 0 && s.blocks[block];
    if (ui.placing) {
      if (!own) return;
      const n = GOODS[ui.placing.type].size, at = BLOCK_AT[block];
      return ui.movePlacing(block, Math.round(t.c - at.c - n / 2), Math.round(t.r - at.r - n / 2));
    }
    if (ui.state.rank >= LANDMARK_RANK && inRect(t, ICON_PARK)) return ui.select({ kind: 'player' });
    if (inRect(t, FIELD)) return ui.select({ kind: 'lapangan' });
    if (this.hall?.some(o => o.getBounds().contains(x, y))) return ui.select({ kind: 'player' });
    // Atap menjorok ke belakang, jadi gambar lapak diperiksa dulu (yang terdepan menang).
    const hit = [...this.stallViews].sort((a, b) => b.p.y - a.p.y)
      .find(v => Math.abs(x - v.p.x) < 36 + GOODS[v.type].size * 6 && y > v.p.y - 100 && y < v.p.y + 20);
    if (hit) return ui.select({ kind: 'plot', id: hit.i });
    const under = s.stalls.findIndex((st, i) => st && s.blocks[blockOf(i)] && inRect(t, plotRect(i, st)));
    if (under >= 0) return ui.select({ kind: 'plot', id: under });
    if (block >= 0 && !own) return ui.select({ kind: 'block', id: block });
    if (own) return ui.select({ kind: 'tile', id: block, c: Math.floor(t.c - BLOCK_AT[block].c), r: Math.floor(t.r - BLOCK_AT[block].r) });
    ui.select(Object.values(LOTS).some(area => inRect(t, area)) ? { kind: 'parking' } : null);
  }
}

Object.assign(World.prototype, crewMethods, patrolMethods, sceneMethods, groundMethods, lightMethods, movementMethods, effectsMethods, stallViewsMethods, queueMethods, lotMethods, landmarkMethods, fieldMethods, rideMethods, chatterMethods);
