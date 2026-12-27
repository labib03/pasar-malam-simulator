// Dunia isometrik (canvas): peta pasar malam dan peta pasar induk. Panel HTML ada di ui.js.
const FONT = '"Baloo 2", sans-serif';
const TW = 32, TH = 16; // setengah lebar dan setengah tinggi satu ubin
const iso = (c, r) => ({ x: (c - r) * TW, y: (c + r) * TH });
const tileAt = (x, y) => ({ c: (x / TW + y / TH) / 2, r: (y / TH - x / TW) / 2 });
const inRect = (t, a) => t.c >= a.c && t.c < a.c + a.w && t.r >= a.r && t.r < a.r + a.h;
const center = a => iso(a.c + a.w / 2, a.r + a.h / 2);
const corners = a => [iso(a.c, a.r), iso(a.c + a.w, a.r), iso(a.c + a.w, a.r + a.h), iso(a.c, a.r + a.h)];
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Denah: dua blok di utara jalan, dua di selatan, parkiran di timur, sungai paling selatan.
const COURIER_FROM = -7, COURIER_STOP = 10;
const BW = 15, BH = 11, ROAD = [13, 14], RIVER = 30, PARK = { c: 35, r: 4, w: 6, h: 6 };
const BLOCK_AT = [{ c: 1, r: 0 }, { c: 18, r: 0 }, { c: 1, r: 17 }, { c: 18, r: 17 },
  { c: 35, r: 0 }, { c: 35, r: 17 }, { c: 52, r: 0 }, { c: 52, r: 17 },
  { c: 69, r: 0 }, { c: 69, r: 17 }, { c: 86, r: 0 }, { c: 86, r: 17 }];
// Warna tanah dan hiasan tiap kota.
const LOOK = [
  { grass: [0x7db05f, 0x80b362, 0x7aad5d, 0x83b665], lot: [0xd3b587, 0xd6b98c, 0xd0b183], water: 0x4a97c9, shore: 0x6fb8d6, deco: ['tree0', 'tree0', 'tree1'] },
  { grass: [0xd9c98e, 0xddce94, 0xd5c489, 0xc8cf84], lot: [0xe8d3a4, 0xebd7aa, 0xe4ce9d], water: 0x2aa6c4, shore: 0x8fe0e0, deco: ['tree1', 'tree1', 'tree1', 'tree0'] },
  { grass: [0x8fa08a, 0x93a48e, 0x8b9c86, 0x97a892], lot: [0xbfb6ac, 0xc3bab0, 0xbbb2a8], water: 0x5580a8, shore: 0x86a9c4, deco: ['tower0', 'tower1', 'tree0', 'tree0'] },
  { grass: [0x6fae7a, 0x73b27e, 0x6baa76, 0x77b682], lot: [0xd8a98a, 0xdcae90, 0xd4a485], water: 0x3f8fa8, shore: 0x77c2c2, deco: ['tower0', 'tree1', 'tree1', 'tree0'] },
  { grass: [0x9bb05a, 0x9fb45e, 0x97ac56, 0xa3b862], lot: [0xd9a46c, 0xdda972, 0xd59f66], water: 0x6a8f6a, shore: 0x9dc29a, deco: ['tree1', 'tree0', 'tower1', 'house0'] },
  { grass: [0x7a9f86, 0x7ea38a, 0x769b82, 0x82a78e], lot: [0xc9b8c4, 0xcdbcc8, 0xc5b4c0], water: 0x4f7fa0, shore: 0x8ab8c8, deco: ['tower0', 'tower1', 'bambu', 'house1'] },
  { grass: [0x6f8f80, 0x739384, 0x6b8b7c, 0x779788], lot: [0xb9bccb, 0xbdc0cf, 0xb5b8c7], water: 0x2f6f9a, shore: 0x6fa8c8, deco: ['tower0', 'tower1', 'tower0', 'tree1'] },
];
const blockRect = b => ({ ...BLOCK_AT[b], w: BW, h: BH });
const plotRect = i => {
  const b = BLOCK_AT[blockOf(i)], [c, r, n] = LAYOUT[i % BLOCK_SIZE];
  return { c: b.c + c, r: b.r + r, w: n, h: n };
};

// Cahaya sepanjang hari: [menit, warna, kepekatan].
const LIGHT = [[360, 0xffa45c, 0.2], [450, 0xffd9a0, 0.04], [720, 0xffffff, 0], [930, 0xffd9a0, 0.03],
  [1035, 0xff7a2f, 0.22], [1095, 0x5a2a6e, 0.36], [1170, 0x141a4d, 0.48], [1440, 0x0c1038, 0.55]];
function lightAt(t) {
  const n = Math.max(1, LIGHT.findIndex(k => k[0] >= t));
  const [t0, c0, a0] = LIGHT[n - 1], [t1, c1, a1] = LIGHT[n], p = Phaser.Math.Clamp((t - t0) / (t1 - t0), 0, 1);
  const mix = shift => Math.round(((c0 >> shift) & 255) * (1 - p) + ((c1 >> shift) & 255) * p) << shift;
  return { color: mix(16) | mix(8) | mix(0), alpha: a0 + (a1 - a0) * p };
}

// Bagian yang dipakai kedua peta.
class Base extends Phaser.Scene {
  preload() {
    this.load.image('sheet', SHEET);
  }

  setup() {
    const sheet = this.textures.get('sheet');
    Object.entries(FRAMES).forEach(([name, [x, y, w, h]]) => {
      if (!sheet.has(name)) sheet.add(name, 0, x * 2, y * 2, w * 2, h * 2);
    });
    this.people = [];
    this.cameras.main.setBackgroundColor('#6f9e58');
    this.overlay = this.add.rectangle(0, 400, 8000, 5000, 0, 0).setDepth(9000);
    this.controls();
  }

  // PNG diekspor 2x, jadi skala 0.5 = ukuran dunia.
  art(x, y, name, scale = 1) {
    const [, , w, h, ax, ay] = FRAMES[name];
    return this.add.image(x, y, 'sheet', name).setOrigin(ax / w, ay / h).setScale(scale / 2);
  }

  label(x, y, value, color = '#fff4da', background = '#2b2456', size = 13) {
    return this.add.text(x, y, value, {
      fontFamily: FONT, fontSize: size + 'px', fontStyle: '700', color, align: 'center',
      backgroundColor: background, padding: { x: 6, y: 1 },
    }).setOrigin(0.5).setResolution(2).setDepth(9500);
  }

  quad(g, color, points, alpha = 1) {
    g.fillStyle(color, alpha).fillPoints(points, true);
  }

  // Lantai digambar sekali ke satu tekstur supaya ringan.
  // Dilukis setengah ukuran lalu diperbesar, supaya peta besar tetap muat di tekstur.
  paintGround(key, [x0, y0, w, h], [c0, c1, r0, r1], colorOf, extra) {
    if (!this.textures.exists(key)) {
      const g = this.make.graphics({}, false);
      g.scaleCanvas(0.5, 0.5);
      g.translateCanvas(-x0, -y0);
      for (let r = r0; r < r1; r++) {
        for (let c = c0; c < c1; c++) this.quad(g, colorOf(c, r, (c + r) & 1), corners({ c, r, w: 1, h: 1 }));
      }
      extra?.(g);
      g.generateTexture(key, Math.ceil(w / 2), Math.ceil(h / 2));
      g.destroy();
    }
    this.add.image(x0, y0, key).setOrigin(0).setScale(2).setDepth(-100);
  }

  // Orang berjalan menyusuri titik-titik, kakinya bergantian.
  walker(points, speed, done) {
    return this.walk(`walker${Phaser.Math.Between(0, 7)}_`, points, speed, done);
  }

  walk(frames, points, speed, done) {
    const sprite = this.art(points[0].x, points[0].y, `${frames}0`, 0.95).setDepth(points[0].y);
    const person = { sprite, frames, step: 0 };
    this.people.push(person);
    const tweens = points.slice(1).map((p, n) => ({
      x: p.x, y: p.y,
      duration: Math.max(60, Phaser.Math.Distance.Between(points[n].x, points[n].y, p.x, p.y) * 11 / speed),
      onUpdate: () => sprite.setDepth(sprite.y),
    }));
    this.tweens.chain({ targets: sprite, tweens, onComplete: () => done(person) });
    return person;
  }

  leave(person) {
    this.people.splice(this.people.indexOf(person), 1);
    this.tweens.killTweensOf(person.sprite);
    person.sprite.destroy();
  }

  animatePeople(time) {
    const step = Math.floor(time / 130) % 4;
    this.people.forEach(p => {
      if (p.step !== step) p.sprite.setFrame(`${p.frames}${(p.step = step)}`);
    });
  }

  pop(x, y, value, color) {
    const text = this.label(x, y, value, color, undefined, 14).setBackgroundColor(null).setStroke('#0e1030', 4);
    this.tweens.add({ targets: text, y: y - 34, alpha: 0, duration: 900, onComplete: () => text.destroy() });
  }

  // Ayunan pelan di titik jangkar (tiang lampion, batang pohon, tali balon).
  sway(target, degrees, duration) {
    if (still) return;
    this.tweens.add({ targets: target, angle: { from: -degrees / 2, to: degrees / 2 }, duration, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * duration });
  }

  // ---------- kamera dan sentuhan ----------
  zoom(factor) {
    const cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Clamp(cam.zoom * factor, 0.35, 2.2));
  }

  controls() {
    const cam = this.cameras.main;
    this.input.addPointer(1);
    let drag = null, pinch = 0;
    this.input.on('pointerdown', p => { drag = { x: p.x, y: p.y, moved: 0 }; });
    this.input.on('pointermove', p => {
      const a = this.input.pointer1, b = this.input.pointer2;
      if (a.isDown && b.isDown) {
        const d = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
        if (pinch) this.zoom(d / pinch);
        pinch = d;
        if (drag) drag.moved = 99;
        return;
      }
      pinch = 0;
      if (!drag || !p.isDown) return;
      const dx = p.x - drag.x, dy = p.y - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      cam.scrollX -= dx / cam.zoom;
      cam.scrollY -= dy / cam.zoom;
      drag.x = p.x;
      drag.y = p.y;
    });
    this.input.on('pointerup', p => {
      if (drag && drag.moved < 10) this.tap(p.worldX, p.worldY);
      drag = null;
      pinch = 0;
    });
    this.input.on('wheel', (p, objects, dx, dy) => this.zoom(dy > 0 ? 0.9 : 1.1));
    this.input.keyboard.on('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const move = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key];
      if (move) { cam.scrollX += move[0]; cam.scrollY += move[1]; }
    });
  }
}

class World extends Base {
  constructor() {
    super('world');
  }

  create() {
    this.items = [];
    this.stallViews = [];
    this.signature = '';
    this.lamps = [];
    this.couriers = new Map();
    this.waiting = new Map();
    this.setup();
    this.blocks = cityOf(ui.state).blocks;
    this.look = LOOK[ui.state.city];
    this.edge = BLOCK_AT[this.blocks - 1].c + BW; // kolom paling timur
    PARK.c = this.edge + 2;
    this.bounds = [-1500, -340, (this.edge + 14 + 8) * TW + 1500, (this.edge + 14 + 36) * TH + 340];
    this.cameras.main.setBounds(...this.bounds);
    this.drawMap();
    this.decorate();
    this.marker = this.add.graphics().setDepth(-5);
    this.focus(0, true);
    if (!still) {
      this.time.addEvent({ delay: 3200, loop: true, callback: () => this.traffic() });
      this.time.addEvent({ delay: 1600, loop: true, callback: () => this.passerby() });
    }
    ui.attach(this);
  }

  drawMap() {
    this.paintGround('ground', this.bounds, [-10, this.edge + 14, -8, 36], (c, r, odd) => {
      if (ROAD.includes(r)) return 0x55586a;
      if (r === ROAD[0] - 1 || r === ROAD[1] + 1) return odd ? 0xb9bcc8 : 0xaeb1be;
      if (r >= RIVER) return r === RIVER ? this.look.shore : this.look.water;
      if (inRect({ c, r }, PARK)) return 0x737690;
      if (BLOCK_AT.slice(0, this.blocks).some((b, n) => inRect({ c, r }, blockRect(n)))) return this.look.lot[(c * 7 + r * 13 + 999) % 3];
      if (ui.state.city < 2 && r <= -3) return (c + 999) % 5 ? (r % 2 ? 0x9cc256 : 0x8fb84e) : 0x8a6a48; // sawah berpematang
      return this.look.grass[(c * 5 + r * 11 + 999) % 4];
    }, g => {
      // Kerikil di lahan, riak di sungai, lis trotoar.
      const rnd = new Phaser.Math.RandomDataGenerator(['tanah']);
      for (let n = 0; n < 1400; n++) {
        const c = rnd.realInRange(-8, this.edge + 12), r = rnd.realInRange(-6, 34), p = iso(c, r);
        if (r >= RIVER + 1) g.lineStyle(2, 0xbfe6f5, 0.45).lineBetween(p.x - 9, p.y, p.x + 9, p.y);
        else if (BLOCK_AT.some((b, i) => inRect({ c, r }, blockRect(i)))) g.fillStyle(rnd.pick([0xb89668, 0xe6cda2]), 0.8).fillEllipse(p.x, p.y, rnd.between(3, 7), rnd.between(2, 4));
      }
      [ROAD[0] - 1, ROAD[0], ROAD[1] + 1, ROAD[1] + 2, RIVER].forEach(r => {
        const a = iso(-10, r), b = iso(this.edge + 14, r);
        g.lineStyle(3, r === RIVER ? 0xc9b48a : 0x8b8ea2).lineBetween(a.x, a.y, b.x, b.y);
      });
      g.lineStyle(2, 0xf2e9c9, 0.8);
      for (let c = -10; c < this.edge + 14; c += 2) {
        const a = iso(c, ROAD[1]), b = iso(c + 1, ROAD[1]);
        g.lineBetween(a.x, a.y, b.x, b.y);
      }
    });
  }

  decorate() {
    // Acak tetap (bukan Math.random) supaya peta selalu sama.
    const rnd = new Phaser.Math.RandomDataGenerator(['lentera']);
    const busy = (c, r) => (c >= -1 && c <= this.edge + 9 && r >= -2 && r <= 29) || (r >= 11 && r <= 17) || r >= RIVER - 1;
    for (let r = -7; r < 30; r += 2) {
      for (let c = -8; c < this.edge + 14; c += 2) {
        if (busy(c, r) || rnd.frac() > 0.5) continue;
        const p = iso(c + rnd.frac(), r + rnd.frac());
        const house = rnd.frac() < 0.22;
        const image = this.art(p.x, p.y, house ? 'house' + rnd.between(0, 2) : rnd.pick([...this.look.deco, ...this.look.deco, 'beringin', 'bambu'])).setDepth(p.y);
        if (!house && image.frame.name.startsWith('tree')) this.sway(image, 1.6, 1800 + rnd.between(0, 900));
      }
    }
    for (let n = 0; n < 420; n++) {
      const c = rnd.realInRange(-8, this.edge + 12), r = rnd.realInRange(-6, 29);
      const paved = (r > 11 && r < 17) || inRect({ c, r }, PARK) || BLOCK_AT.slice(0, this.blocks).some((b, i) => inRect({ c, r }, blockRect(i)));
      if (!paved) { const p = iso(c, r); this.art(p.x, p.y, rnd.pick(['tuft', 'tuft', 'tuft', 'flower', 'rock'])).setDepth(-50); }
    }
    const gate = iso(16.5, 12.6);
    this.art(gate.x, gate.y, 'gate', 0.8).setDepth(gate.y);
    if (ui.state.city === 1) {
      [2, 13, 25, 39, 52].forEach((c, n) => {
        const p = iso(c, RIVER + 2.5 + (n % 2) * 2), boat = this.art(p.x, p.y, 'boat').setDepth(-60);
        if (!still) this.tweens.add({ targets: boat, y: p.y - 5, angle: 3, duration: 1700 + n * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      });
    }
    // Tiang lampu dan untaian lampu di sekeliling tiap blok.
    const wire = this.add.graphics().setDepth(-4);
    BLOCK_AT.slice(0, this.blocks).forEach((block, n) => {
      const pts = corners(blockRect(n));
      pts.forEach((a, side) => {
        const z = pts[(side + 1) % 4], parts = side % 2 ? 6 : 8;
        for (let k = 0; k < parts; k++) {
          const x = a.x + (z.x - a.x) * k / parts, y = a.y + (z.y - a.y) * k / parts;
          const nx = x + (z.x - a.x) / parts, ny = y + (z.y - a.y) / parts;
          this.art(x, y, 'post').setDepth(y);
          wire.lineStyle(1.2, 0x5a4232).strokePoints(new Phaser.Curves.QuadraticBezier(
            new Phaser.Math.Vector2(x, y - 37), new Phaser.Math.Vector2((x + nx) / 2, (y + ny) / 2 - 26), new Phaser.Math.Vector2(nx, ny - 37)).getPoints(8));
          const hang = this.art((x + nx) / 2, (y + ny) / 2 - 32, 'lantern' + (k % 2)).setDepth(Math.max(y, ny));
          this.sway(hang, 6, 1300 + (k % 4) * 170);
          this.lamps.push(this.add.circle(hang.x, hang.y + 12, 17, 0xffb84d, 0.22).setDepth(9001).setBlendMode('ADD'));
        }
      });
    });
    // Umbul-umbul di sudut blok dan bangku di trotoar.
    BLOCK_AT.slice(0, this.blocks).forEach(b => {
      [[b.c - 0.6, b.r + BH], [b.c + BW + 0.6, b.r + BH]].forEach(([c, r]) => {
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
      const cloud = this.add.ellipse(-1300 + n * 750, -100 + n * 260, 240, 80, 0xffffff, 0.16).setDepth(8000);
      if (!still) this.tweens.add({ targets: cloud, x: cloud.x + 900, duration: 60000, yoyo: true, repeat: -1 });
      return cloud;
    });
  }

  vehicle(name, from, to, duration, onComplete) {
    const bike = this.art(from.x, from.y, to.y < from.y ? `${name}_up` : name, 0.85).setFlipX(to.x < from.x);
    this.tweens.add({ targets: bike, x: to.x, y: to.y, duration, onUpdate: () => bike.setDepth(bike.y), onComplete: () => { bike.destroy(); onComplete?.(); } });
  }

  traffic() {
    if (Math.random() < 0.4) return;
    const east = Math.random() < 0.5, lane = ROAD[east ? 1 : 0] + 0.5;
    this.vehicle('rider', iso(east ? -8 : 44, lane), iso(east ? 44 : -8, lane), 11000);
  }

  passerby() {
    if (this.people.length > 6) return;
    const r = Math.random() < 0.5 ? ROAD[0] - 0.5 : ROAD[1] + 1.5, east = Math.random() < 0.5;
    const from = Phaser.Math.Between(-4, 30), to = from + (east ? 12 : -12);
    this.walker([iso(from, r), iso(to, r)], 1, p => this.leave(p));
  }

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
  }

  moveCouriers(delta) {
    const k = still ? 1 : Math.min(1, delta / 250);
    let n = 0;
    this.couriers.forEach(({ bike, tag, to }) => {
      bike.x += (to.x - bike.x) * k;
      bike.y += (to.y - bike.y) * k;
      bike.setDepth(bike.y);
      tag.setPosition(bike.x, bike.y - 92 - (n++ % 3) * 20);
    });
  }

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
  }

  // ---------- isi peta yang bisa berubah ----------
  sync(s, selected) {
    const light = lightAt(s.time);
    this.overlay.setFillStyle(light.color, light.alpha);
    const blackout = s.incident?.type === 'listrik';
    if (blackout) this.overlay.setFillStyle(0x05061a, 0.75);
    const dark = !blackout && (s.time >= 1050 || s.time < 390);
    this.lamps.forEach(l => l.setVisible(dark));
    this.weatherFx(s.weather === 'gerimis' || s.incident?.type === 'hujan');
    this.incidentFx(s.incident);
    this.clouds.forEach(c => c.setVisible(s.time < 1020));
    this.trackCouriers(s);
    const open = s.time >= 960 && !s.libur;
    const litter = Math.round((100 - s.bersih) / 4);
    const packed = s.blocks.map((own, b) => own && crowded(s, b));
    const signature = JSON.stringify([s.blocks, s.lots, s.parking, selected, open, s.day, litter, packed, s.staff.map(p => p.plot),
      s.stalls.map(st => st && [st.type, st.level, !!st.work, !!s.stock[GOODS[st.type].item], st.kondisi < 45, st.kondisi <= 0])]);
    if (signature !== this.signature) {
      this.signature = signature;
      this.rebuild(s, selected, open);
    }
    this.stallViews.forEach(v => v.glow?.setVisible(dark && open));
    this.stallViews.forEach(v => v.glow?.setVisible(dark && open));
    this.stallViews.forEach(v => v.site && this.progress(v.site, s.stalls[v.i]));
  }

  rebuild(s, selected, open) {
    this.items.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); });
    this.items = [];
    this.stallViews = [];
    const add = (...o) => { this.items.push(...o); return o[0]; };
    const sign = (x, y, value) => {
      add(this.add.rectangle(x, y, 4, 20, 0x6b4a2f).setDepth(y),
        this.label(x, y - 20, value, '#3a2a10', '#ffd35c').setDepth(y + 1));
    };

    BLOCK_AT.slice(0, this.blocks).forEach((b, n) => {
      if (s.blocks[n]) return;
      const shade = this.add.graphics().setDepth(-6);
      this.quad(shade, 0x1d2b1a, corners(blockRect(n)), 0.45);
      add(shade);
      const p = center(blockRect(n));
      sign(p.x, p.y, `${BLOCKS[n].name}\n${rp(BLOCKS[n].price)}`);
    });

    const before = this.known;
    this.known = s.stalls.map(st => st?.type);
    s.stalls.forEach((st, i) => {
      if (!s.blocks[blockOf(i)]) return;
      const area = plotRect(i), p = center(area);
      const edge = add(this.add.graphics().setDepth(-6));
      edge.fillStyle(s.lots[i] ? 0xe8cf9c : 0x9c8a68, 0.7).fillPoints(corners(area), true)
        .lineStyle(2, 0xfff1d6, 0.8).strokePoints(corners(area), true);
      if (!s.lots[i]) return sign(p.x, p.y, `${area.w}x${area.h} dijual\n${rp(lotPrice(i))}`);
      if (!st) return add(this.label(p.x, p.y, `+ ${area.w}x${area.h}`, '#ffffff', '#2f7d4a', 14).setDepth(p.y));
      const first = this.items.length;
      this.stallView(s, st, i, p, open, add);
      if (before && before[i] !== st.type && !still) {
        this.items.slice(first).filter(o => o.type === 'Image').forEach(o =>
          this.tweens.add({ targets: o, alpha: { from: 0, to: 1 }, scaleX: { from: o.scaleX * 0.9, to: o.scaleX }, scaleY: { from: o.scaleY * 0.9, to: o.scaleY }, duration: 220, ease: 'Cubic.easeOut' }));
      }
    });

    this.eventDecor(s, add);

    BLOCK_AT.slice(0, this.blocks).forEach((b, n) => {
      if (!s.blocks[n] || !crowded(s, n)) return;
      const p = center(blockRect(n));
      add(this.label(p.x, p.y - 30, 'Sesak!', '#ffffff', '#c4402f', 16));
    });
    // Karyawan berdiri di samping lapaknya dengan nama.
    if (open) s.staff.forEach(w => {
      const st = s.stalls[w.plot];
      if (!st || st.work || !s.blocks[blockOf(w.plot)]) return;
      const area = plotRect(w.plot), p = iso(area.c, area.r + area.h);
      add(this.art(p.x + 10, p.y - 4, `walker${w.name.length % 8}_0`, 0.9).setDepth(p.y + 40),
        this.label(p.x + 10, p.y - 70, w.name, '#ffffff', '#2f7d4a', 11));
    });

    // Sampah berserakan sebanding dengan kotornya pasar.
    const rnd = new Phaser.Math.RandomDataGenerator(['sampah']);
    const owned = BLOCK_AT.slice(0, this.blocks).filter((b, n) => s.blocks[n]);
    for (let n = 0; n < Math.round((100 - s.bersih) / 4) * owned.length; n++) {
      const b = owned[n % owned.length], t = iso(b.c + rnd.realInRange(0, BW), b.r + rnd.realInRange(0, BH));
      add(this.art(t.x, t.y, `litter${n % 2}`).setDepth(-3));
    }

    const p = center(PARK);
    if (s.parking) {
      for (let n = 0; n < 8; n++) {
        const m = iso(PARK.c + 1 + (n % 4) * 1.3, PARK.r + 1.5 + Math.floor(n / 4) * 2.5);
        add(this.art(m.x, m.y, 'motor', 0.7).setDepth(m.y));
      }
    } else sign(p.x, p.y, `Parkiran\n${rp(400000)}`);

    this.marker.clear();
    if (selected && ['plot', 'block', 'parking'].includes(selected.kind)) {
      const area = selected.kind === 'plot' ? plotRect(selected.id) : selected.kind === 'block' ? blockRect(selected.id) : PARK;
      this.marker.fillStyle(0xfff1a8, 0.3).fillPoints(corners(area), true)
        .lineStyle(5, 0xffd35c).strokePoints(corners(area), true);
    }
  }

  stallView(s, st, i, p, open, add) {
    if (st.work) return this.siteView(st, i, p, add);
    if (GOODS[st.type].facility) return this.facilityView(st.type, i, p, open, add);
    const type = st.type, ride = GOODS[type].size === 4, stocked = !!s.stock[GOODS[type].item], sealed = ride && st.kondisi <= 0;
    const view = { i, type, p, open: open && stocked && !sealed, parts: [] };
    this.stallViews.push(view);
    view.glow = add(this.add.ellipse(p.x, p.y - 30, ride ? 260 : 150, ride ? 170 : 100, 0xffb74d, 0.2).setDepth(9001).setBlendMode('ADD'));
    const seller = (x, y, depth) => {
      if (!open) return;
      view.seller = add(this.art(x, y, `seller${i % 4}_0`).setDepth(depth));
      view.sellerName = `seller${i % 4}`;
      if (!still) this.tweens.add({ targets: view.seller, y: y - 2, duration: 500 + (i % 4) * 90, yoyo: true, repeat: -1 });
    };

    if (type === 'bianglala') {
      add(this.art(p.x, p.y, 'bianglala').setDepth(p.y));
      view.ring = add(this.art(p.x, p.y - 140, 'ring').setDepth(p.y + 1));
      view.parts = [0, 1, 2, 3, 4, 5, 6, 7].map(n => add(this.art(p.x, p.y, `gondola${n % 4}`).setDepth(p.y + 2)));
      seller(p.x + 90, p.y + 30, p.y + 40);
    } else if (type === 'komidi') {
      add(this.art(p.x, p.y, 'komidi').setDepth(p.y));
      view.parts = [0, 1, 2, 3, 4, 5].map(n => add(this.art(p.x, p.y, `horse${n % 4}`)));
      add(this.art(p.x, p.y, 'komidi_front').setDepth(p.y + 3));
      seller(p.x + 106, p.y + 30, p.y + 40);
    } else if (type === 'korakora') {
      add(this.art(p.x, p.y, 'korakora').setDepth(p.y));
      view.parts = [add(this.art(p.x, p.y - 144, 'kapal').setDepth(p.y + 2))];
      seller(p.x + 106, p.y + 30, p.y + 40);
    } else if (type === 'hantu') {
      add(this.art(p.x, p.y, 'hantu').setDepth(p.y));
      view.parts = [0, 1, 2].map(() => add(this.art(p.x, p.y, 'hantu_ghost').setDepth(p.y + 2)));
      seller(p.x + 112, p.y + 30, p.y + 40);
    } else {
      add(this.art(p.x, p.y, type).setDepth(p.y));
      seller(p.x, p.y - 31, p.y + 1);
      add(this.art(p.x, p.y, `${type}_front`).setDepth(p.y + 2));
      if (type === 'mainan') this.sway(add(this.art(p.x + 54, p.y - 16, 'balloons').setDepth(p.y + 3)), 5, 1500);
      if (view.open && !still && ['cilok', 'nasgor'].includes(type)) {
        [0, 1, 2].forEach(n => {
          const puff = add(this.add.circle(p.x - 20 - n * 4, p.y - 48, 5, 0xffffff, 0.7).setDepth(p.y + 3));
          this.tweens.add({ targets: puff, y: p.y - 92, x: puff.x + 8, scale: 2.2, alpha: 0, duration: 1600, delay: n * 520, repeat: -1 });
        });
      }
    }
    this.spin(view, 0);
    if (st.level >= 2) {
      const reach = GOODS[type].size * 24;
      [-1, 1].forEach(side => {
        this.sway(add(this.art(p.x + side * reach, p.y - 62, `lantern${side > 0 ? 1 : 0}`, 1.3).setDepth(p.y + 4)), 8, 1400 + side * 150);
        add(this.add.rectangle(p.x + side * reach, p.y - 64, 3, 66, 0x8a5a3c).setOrigin(0.5, 0).setDepth(p.y - 1));
      });
    }
    if (st.level === MAX_LEVEL) {
      if (open && !ride) add(this.art(p.x + GOODS[type].size * 17, p.y - 4, `seller${(i + 2) % 4}_0`).setDepth(p.y + 4));
      add(this.label(p.x, p.y + GOODS[type].size * 13 + 8, stallName(st), '#3a2a10', '#ffd35c', 12));
    }
    const top = { bianglala: 252, komidi: 176, korakora: 190, hantu: 188 }[type] ?? (GOODS[type].size === 3 ? 134 : 122);
    const trouble = sealed ? 'disegel' : !stocked ? 'stok habis' : GOODS[type].food && st.kondisi < 45 ? 'kotor' : ride && st.kondisi < 40 ? 'perlu servis' : '';
    const tag = add(this.label(p.x + 9, p.y - top, trouble || '★'.repeat(st.level), trouble ? '#ffffff' : '#8a4b00', trouble ? '#c4402f' : '#fff1d0'));
    add(this.art(tag.x - tag.width / 2 - 8, tag.y, `icon_${GOODS[type].item}`, 0.62).setDepth(9501));
  }

  // Lokasi proyek: bangunan naik sedikit demi sedikit, ada perancah, tukang, dan debu.
  siteView(st, i, p, add) {
    const n = sizeOf(i), half = n * 24, top = 70 + n * 14;
    const image = add(this.art(p.x, p.y, st.type).setDepth(p.y));
    const poles = add(this.add.graphics().setDepth(p.y + 1));
    [[-half, 0], [half, 0], [0, n * 12]].forEach(([dx, dy]) => {
      poles.lineStyle(5, 0x8a6a2f).lineBetween(p.x + dx, p.y + dy, p.x + dx, p.y + dy - top)
        .lineStyle(3, 0xd9a94e).lineBetween(p.x + dx, p.y + dy, p.x + dx, p.y + dy - top);
    });
    [0.35, 0.7, 1].forEach(k => poles.lineStyle(3, 0xb8794a)
      .strokePoints([{ x: p.x - half, y: p.y - top * k }, { x: p.x, y: p.y + n * 12 - top * k }, { x: p.x + half, y: p.y - top * k }]));
    add(this.art(p.x - half - 8, p.y + n * 8, 'material', 0.9).setDepth(p.y + n * 8));

    [-1, 1].forEach(side => {
      const x = p.x + side * half * 0.62, y = p.y + n * 13;
      const worker = add(this.art(x, y, 'worker0', 0.95).setDepth(y + 2).setFlipX(side > 0));
      if (still) return;
      let hit = 0;
      this.tweens.add({
        targets: worker, y: y - 2, duration: 240 + (side > 0 ? 50 : 0), yoyo: true, repeat: -1,
        onYoyo: () => worker.active && worker.setFrame(`worker${(hit ^= 1)}`),
      });
      const dust = add(this.add.circle(x - side * 16, y - 10, 6, 0xf3e2bd, 0.85).setDepth(y + 3));
      this.tweens.add({ targets: dust, y: y - 30, scale: 2, alpha: 0, duration: 600, delay: side > 0 ? 300 : 0, repeat: -1 });
    });

    const barY = p.y - top - 22;
    add(this.add.rectangle(p.x, barY, 90, 12, 0x2b2456).setStrokeStyle(2, 0xfff1d0).setDepth(9500));
    const bar = add(this.add.rectangle(p.x - 43, barY, 86, 8, 0x57c27a).setOrigin(0, 0.5).setDepth(9501));
    const text = add(this.label(p.x, barY - 18, '', '#3a2a10', '#ffd35c', 12));
    const view = { i, type: st.type, p, open: false, parts: [], site: { image, bar, text } };
    this.stallViews.push(view);
    this.progress(view.site, st);
  }

  progress({ image, bar, text }, st) {
    if (!st?.work) return;
    const p = Phaser.Math.Clamp(1 - st.work / st.total, 0, 1);
    const { realWidth: w, realHeight: h } = image.frame, shown = 0.18 + 0.82 * p;
    image.setCrop(0, h * (1 - shown), w, h * shown);
    bar.width = 86 * p;
    text.setText(`${st.next ? 'Meningkatkan' : 'Membangun'} ${st.work} mnt`);
  }

  // Serpihan warna-warni saat pekerjaan selesai.
  celebrate(plot, message) {
    const p = center(plotRect(plot));
    this.pop(p.x, p.y - 100, message, '#b9ffb0');
    if (still) return;
    for (let k = 0; k < 24; k++) {
      const bit = this.add.rectangle(p.x, p.y - 60, 6, 9, [0xffc94d, 0xd9483b, 0x3fb8a6, 0xe86a9a][k % 4]).setDepth(9480);
      const angle = (k / 24) * Math.PI * 2;
      this.tweens.add({
        targets: bit, x: p.x + Math.cos(angle) * (50 + (k % 3) * 22), y: p.y - 70 + Math.sin(angle) * 40 + 50,
        angle: 360, alpha: 0, duration: 800 + (k % 4) * 120, ease: 'Cubic.easeOut', onComplete: () => bit.destroy(),
      });
    }
  }

  facilityView(type, i, p, open, add) {
    this.stallViews.push({ i, type, p, open: false, parts: [] });
    add(this.art(p.x, p.y, type).setDepth(p.y));
    if (type !== 'panggung' || !open) return;
    // Penyanyi dan penonton bergoyang di depan panggung.
    [-30, 0, 30].forEach((dx, n) => {
      const singer = add(this.art(p.x + dx, p.y + 6 + Math.abs(dx) / 4, `walker${(i + n * 3) % 8}_0`, 0.95).setDepth(p.y + 2));
      if (!still) this.tweens.add({ targets: singer, y: singer.y - 7, angle: n % 2 ? 7 : -7, duration: 300 + n * 40, yoyo: true, repeat: -1 });
    });
    if (!still) ['♪', '♫'].forEach((note, n) => {
      const float = add(this.label(p.x - 40 + n * 80, p.y - 110, note, '#fff1d0', undefined, 22).setBackgroundColor(null));
      this.tweens.add({ targets: float, y: float.y - 34, alpha: 0, duration: 1400, delay: n * 600, repeat: -1 });
    });
  }

  // Bendera saat hari acara, tenda saingan di seberang sungai.
  eventDecor(s, add) {
    const event = eventOn(s.day);
    if (!event) return;
    if (event.rival) {
      ['esteh', 'gulali', 'cilok', 'mainan', 'esteh'].forEach((type, n) => {
        const p = iso(8 + n * 4, RIVER + 6);
        add(this.art(p.x, p.y, type, 0.9).setTint(0xb9a0d8).setDepth(p.y),
          this.art(p.x, p.y, `${type}_front`, 0.9).setTint(0xb9a0d8).setDepth(p.y + 1));
      });
      const p = iso(16, RIVER + 4);
      return add(this.label(p.x, p.y - 140, 'Pasar Saingan', '#ffffff', '#7a2f5f', 16));
    }
    for (let c = 2; c < this.edge; c += 5) {
      [ROAD[0] - 1, ROAD[1] + 2].forEach(r => {
        const p = iso(c, r);
        add(this.art(p.x, p.y - 52, 'bendera', 1.3).setAngle(26.5).setDepth(p.y + 40));
      });
    }
    const gate = iso(16.5, 12.6);
    add(this.label(gate.x, gate.y - 118, event.name, '#ffffff', '#c4402f', 15));
  }

  weatherFx(on) {
    if (on === !!this.rain) return;
    if (!on) {
      this.rain.forEach(drop => { this.tweens.killTweensOf(drop); drop.destroy(); });
      this.rain = null;
      return;
    }
    const { width, height } = this.scale;
    this.rain = Array.from({ length: still ? 40 : 120 }, () => {
      const x = Math.random() * width, y = Math.random() * height;
      const drop = this.add.rectangle(x, y, 1.6, 16, 0xcfe6ff, 0.55).setScrollFactor(0).setAngle(14).setDepth(9400);
      if (!still) this.tweens.add({ targets: drop, y: y + 220, x: x - 55, duration: 420 + Math.random() * 200, repeat: -1 });
      return drop;
    });
  }

  incidentFx(incident) {
    if ((incident?.type ?? null) === (this.incidentType ?? null)) return;
    this.incidentType = incident?.type ?? null;
    this.incidentMarks?.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); });
    this.incidentMarks = [];
    const OTHER = { kebakaran: ['api', '!  Kebakaran'], korsleting: [null, '⚡ Kabel panas'], preman: ['npc_preman', '!  Preman'], razia: ['npc_satpol', '!  Razia izin'], warga: ['npc_warga', '!  Warga protes'] };
    if (OTHER[this.incidentType]) {
      const [frame, text] = OTHER[this.incidentType];
      // Api muncul di lapak berkompor; yang lain menunggu di depan gerbang.
      const stall = this.stallViews.find(v => GOODS[v.type].fire);
      const at = frame === 'api' && stall ? { x: stall.p.x, y: stall.p.y - 40 } : iso(14.5, 11.4);
      const mark = this.label(at.x, at.y - 76, text, '#ffffff', '#c4402f', 15);
      this.incidentMarks = [mark];
      if (frame) this.incidentMarks.push(this.art(at.x, at.y, frame, frame === 'api' ? 1.3 : 1).setDepth(9450));
      if (!still) this.tweens.add({ targets: this.incidentMarks, y: '-=6', duration: 320, yoyo: true, repeat: -1 });
      return;
    }
    if (!['anak', 'copet'].includes(this.incidentType)) return;
    const p = iso(14.5, 11.4);
    const who = this.art(p.x, p.y, this.incidentType === 'anak' ? 'walker3_0' : 'walker2_0', this.incidentType === 'anak' ? 0.7 : 0.95).setDepth(9450);
    const mark = this.label(p.x, p.y - 66, this.incidentType === 'anak' ? '?  Anak terpisah' : '!  Copet', '#ffffff', '#c4402f', 15);
    if (!still) this.tweens.add({ targets: mark, y: mark.y - 6, duration: 400, yoyo: true, repeat: -1 });
    if (this.incidentType === 'copet' && !still) this.tweens.add({ targets: who, x: p.x + 120, y: p.y + 60, duration: 1100, yoyo: true, repeat: -1 });
    this.incidentMarks = [who, mark];
  }

  spin(view, time) {
    const { p, parts, type } = view;
    const turn = view.open && !still ? time / (type === 'komidi' ? 1400 : 3200) : 0;
    if (type === 'komidi') {
      parts.forEach((horse, n) => {
        const a = turn + (n * Math.PI) / 3;
        horse.setPosition(p.x + Math.cos(a) * 86, p.y - 4 + Math.sin(a) * 40 + Math.sin(a * 3) * 5)
          .setFlipX(Math.sin(a) < 0).setDepth(p.y + 1 + (Math.sin(a) + 1) / 2);
      });
    } else if (type === 'korakora') {
      parts[0].setAngle(Math.sin(turn * 4) * 34);
    } else if (type === 'hantu') {
      parts.forEach((ghost, n) => ghost.setPosition(p.x - 70 + n * 70 + Math.sin(turn * 2 + n * 2) * 14, p.y - 70 - (n % 2) * 40 + Math.cos(turn * 3 + n) * 10)
        .setAlpha(view.open && !still ? 0.55 + 0.45 * Math.sin(turn * 3 + n * 2) : 0.35));
    } else if (type === 'bianglala') {
      view.ring.setRotation(turn);
      parts.forEach((gondola, n) => {
        const a = turn + (n * Math.PI) / 4;
        gondola.setPosition(p.x + Math.cos(a) * 92, p.y - 140 + Math.sin(a) * 92);
      });
    }
  }

  update(time, delta) {
    this.moveCouriers(delta);
    this.stallViews.forEach(v => { if (v.open && v.parts.length) this.spin(v, time); });
    this.animatePeople(time);
  }

  // Pengunjung datang dari jalan, lewat lorong samping petak, beli, lalu pulang.
  visit(event, speed) {
    const view = this.stallViews.find(v => v.i === event.plot);
    if (!view || this.people.length > 70) return;
    const a = plotRect(event.plot), lane = ROAD[BLOCK_AT[blockOf(event.plot)].r < ROAD[0] ? 0 : 1] + 0.5;
    // Yang harus menunggu berdiri berjajar di belakang pembeli di depannya.
    const slot = Math.min(4, this.waiting.get(event.plot) ?? 0);
    this.waiting.set(event.plot, slot + 1);
    const aisle = a.c + a.w + 0.5, front = a.r + a.h + 0.2 + slot * 0.3, col = a.c + a.w * 0.8 - slot * 0.55;
    const path = [iso(aisle + (Math.random() < 0.5 ? -9 : 7), lane), iso(aisle, lane), iso(aisle, front), iso(col, front)];
    const pace = Math.sqrt(speed) * 1.3;
    const stand = Math.min(4500, 400 + event.wait * 140) / pace;
    this.walker(path, pace, person => this.time.delayedCall(event.reason === 'antre' ? 900 / pace : stand, () => {
      if (!person.sprite.active) return;
      this.waiting.set(event.plot, Math.max(0, this.waiting.get(event.plot) - 1));
      const x = person.sprite.x, y = person.sprite.y - 52;
      if (event.price) {
        this.pop(x, y, `+${event.price / 1000}rb`, '#ffe9a8');
        if (view.seller?.active) {
          view.seller.setFrame(`${view.sellerName}_1`);
          if (!still) this.tweens.add({ targets: view.seller, scaleY: 0.47, duration: 60, yoyo: true });
          this.time.delayedCall(500, () => view.seller.active && view.seller.setFrame(`${view.sellerName}_0`));
        }
      } else if (event.reason !== 'lihat') this.pop(x, y, { habis: '😞 habis', mahal: '💸 mahal', antre: '⏳ antre lama' }[event.reason], '#ffb4a2');
      this.time.delayedCall(350 / pace, () => {
        this.tweens.chain({
          targets: person.sprite,
          tweens: path.slice(0, 3).reverse().map(p => ({ x: p.x, y: p.y, duration: 700 / pace, onUpdate: () => person.sprite.setDepth(person.sprite.y) })),
          onComplete: () => this.leave(person),
        });
      });
    }));
  }

  clearPeople() {
    this.waiting.clear();
    this.people.filter(p => !p.courier).forEach(p => this.leave(p));
  }

  focus(block, instant) {
    const p = center(blockRect(block)), cam = this.cameras.main;
    if (instant) {
      cam.setZoom(Phaser.Math.Clamp(Math.min(this.scale.width / 900, this.scale.height / 640), 0.45, 1.3));
      cam.centerOn(p.x, p.y + 20);
    } else cam.pan(p.x, p.y + 20, still ? 0 : 450, 'Sine.easeInOut');
  }

  tap(x, y) {
    // Atap menjorok ke belakang, jadi gambar lapak diperiksa dulu (yang terdepan menang).
    const hit = [...this.stallViews].sort((a, b) => b.p.y - a.p.y)
      .find(v => Math.abs(x - v.p.x) < 36 + GOODS[v.type].size * 6 && y > v.p.y - 100 && y < v.p.y + 20);
    if (hit) return ui.select({ kind: 'plot', id: hit.i });
    const t = tileAt(x, y), s = ui.state;
    const block = BLOCK_AT.slice(0, this.blocks).findIndex((b, n) => inRect(t, blockRect(n)));
    if (block >= 0 && !s.blocks[block]) return ui.select({ kind: 'block', id: block });
    for (let i = 0; i < this.blocks * BLOCK_SIZE; i++) if (s.blocks[blockOf(i)] && inRect(t, plotRect(i))) return ui.select({ kind: 'plot', id: i });
    ui.select(inRect(t, PARK) ? { kind: 'parking' } : null);
  }
}

// ---------- pasar induk: tempat belanja bahan ----------
const KIOSK_AT = [{ c: 2, r: 2 }, { c: 8, r: 2 }, { c: 14, r: 2 }, { c: 2, r: 9 }, { c: 9, r: 9 }];

class Market extends Base {
  constructor() {
    super('pasar');
  }

  create() {
    this.setup();
    this.paintGround('paving', [-640, -60, 1400, 660], [0, 20, 0, 16], (c, r, odd) => [0xc9b9a0, 0xd0c1a8, 0xc2b299][(c * 5 + r * 7) % 3]);
    for (let n = 0; n < 11; n++) {
      [iso(n * 2 - 1, -1.5), iso(-1.5, n * 1.6)].forEach(p => this.art(p.x, p.y, n % 4 ? 'tree' + (n % 2) : 'house' + (n % 3)).setDepth(p.y));
    }
    this.kiosks = KIOSK_AT.map((k, n) => {
      const p = center({ ...k, w: 3, h: 3 });
      this.art(p.x, p.y, `vendor${n}`).setDepth(p.y);
      const seller = this.art(p.x, p.y - 31, `seller${(n + 1) % 4}_0`).setDepth(p.y + 1);
      this.art(p.x, p.y, `vendor${n}_front`).setDepth(p.y + 2);
      this.label(p.x, p.y - 138, VENDORS[n]);
      if (!still) this.tweens.add({ targets: seller, y: seller.y - 2, duration: 520 + n * 80, yoyo: true, repeat: -1 });
      return { p, seller, n };
    });
    const start = iso(14, 13);
    this.player = this.art(start.x, start.y, 'rider', 0.9).setDepth(start.y);
    this.youLabel = this.label(start.x, start.y - 100, 'Kamu', '#3a2a10', '#ffd35c');
    this.cameras.main.setZoom(Phaser.Math.Clamp(Math.min(this.scale.width / 1000, this.scale.height / 620), 0.45, 1.3));
    this.cameras.main.centerOn(40, 250);
    this.time.addEvent({ delay: 900, loop: true, callback: () => this.shopper() });
    ui.market = this;
    ui.sync();
  }

  shopper() {
    if (still || this.people.length > 14) return;
    const k = KIOSK_AT[Phaser.Math.Between(0, KIOSK_AT.length - 1)], front = iso(k.c + Math.random() * 3, k.r + 3.6);
    this.walker([iso(19, k.r + 5), iso(k.c + 4, k.r + 4.2), front], 1, person => {
      this.time.delayedCall(1200, () => this.walker([front, iso(-1, k.r + 5)], 1, p => this.leave(p)) && this.leave(person));
    });
  }

  tap(x, y) {
    const kiosk = this.kiosks.find(k => Math.abs(x - k.p.x) < 80 && y > k.p.y - 140 && y < k.p.y + 50);
    if (!kiosk) return ui.select(null);
    const to = { x: kiosk.p.x + 40, y: kiosk.p.y + 66 };
    this.tweens.killTweensOf(this.player);
    this.player.setFrame(to.y < this.player.y ? 'rider_up' : 'rider').setFlipX(to.x < this.player.x);
    this.tweens.add({
      targets: this.player, x: to.x, y: to.y, duration: still ? 0 : Phaser.Math.Distance.Between(this.player.x, this.player.y, to.x, to.y) * 2.4,
      onUpdate: () => { this.player.setDepth(this.player.y); this.youLabel.setPosition(this.player.x, this.player.y - 100); },
      onComplete: () => ui.select({ kind: 'vendor', id: kiosk.n }),
    });
  }

  sync(s) {
    const light = lightAt(s.time);
    this.overlay.setFillStyle(light.color, light.alpha);
  }

  update(time) {
    this.animatePeople(time);
  }
}

// Tunggu font supaya teks canvas tidak pakai font cadangan.
document.fonts.load('700 20px "Baloo 2"').catch(() => {}).then(() => {
  window.game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    scale: { mode: Phaser.Scale.RESIZE },
    scene: [World, Market],
  });
});
