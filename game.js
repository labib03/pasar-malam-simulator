// Dunia isometrik (canvas). Semua tombol dan teks panel ada di ui.js sebagai HTML.
const FONT = '"Baloo 2", sans-serif';
const TW = 32, TH = 16; // setengah lebar dan setengah tinggi satu ubin
const iso = (c, r) => ({ x: (c - r) * TW, y: (c + r) * TH });
const tileAt = (x, y) => ({ c: (x / TW + y / TH) / 2, r: (y / TH - x / TW) / 2 });
// Potongan di art/sheet.png (ukuran SVG, PNG-nya 2x): [x, y, lebar, tinggi, tinggi jangkar].
const FRAMES = {
  esteh: [0, 0, 160, 180, 114], gulali: [160, 0, 160, 180, 114], cilok: [320, 0, 160, 180, 114],
  mainan: [480, 0, 160, 180, 114], komidi: [640, 0, 160, 180, 114],
  tree0: [0, 180, 160, 180, 150], tree1: [160, 180, 160, 180, 150],
  house0: [320, 180, 160, 180, 134], house1: [480, 180, 160, 180, 134], house2: [640, 180, 160, 180, 134],
  person0: [0, 360, 160, 180, 150], person1: [160, 360, 160, 180, 150], person2: [320, 360, 160, 180, 150],
  person3: [480, 360, 160, 180, 150], motor: [640, 360, 160, 180, 150],
  gate: [0, 540, 320, 180, 165], wheel: [360, 540, 320, 360, 330],
};
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Denah: dua blok di utara jalan, dua di selatan, parkiran di timur, sungai paling selatan.
const BLOCK_AT = [{ c: 3, r: 3 }, { c: 14, r: 3 }, { c: 3, r: 13 }, { c: 14, r: 13 }];
const BW = 9, BH = 6, ROAD = [10, 11], RIVER = 21, PARK = { c: 25, r: 3, w: 5, h: 6 };
const plotRect = i => {
  const b = BLOCK_AT[blockOf(i)], n = i % BLOCK_SIZE;
  return { c: b.c + (n % 3) * 3, r: b.r + Math.floor(n / 3) * 3, w: 3, h: 3 };
};
const inRect = (t, a) => t.c >= a.c && t.c < a.c + a.w && t.r >= a.r && t.r < a.r + a.h;
const center = a => iso(a.c + a.w / 2, a.r + a.h / 2);
const corners = a => [iso(a.c, a.r), iso(a.c + a.w, a.r), iso(a.c + a.w, a.r + a.h), iso(a.c, a.r + a.h)];

class World extends Phaser.Scene {
  preload() {
    this.load.image('sheet', SHEET);
  }

  art(x, y, name, scale = 0.5) {
    const f = FRAMES[name];
    return this.add.image(x, y, 'sheet', name).setOrigin(0.5, f[4] / f[3]).setScale(scale);
  }

  create() {
    const sheet = this.textures.get('sheet');
    Object.entries(FRAMES).forEach(([name, [x, y, w, h]]) => sheet.add(name, 0, x * 2, y * 2, w * 2, h * 2));
    this.items = [];
    this.selected = null;
    this.cameras.main.setBackgroundColor('#6f9e58');
    this.drawGround();
    this.marker = this.add.graphics().setDepth(-5);
    this.night = this.add.rectangle(0, 0, 6000, 4000, 0x141a4d, 0).setDepth(9000);
    this.glows = [];
    this.decorate();
    this.controls();
    this.focus(0, true);
    ui.attach(this);
  }

  // ---------- gambar ----------
  quad(g, color, points, alpha = 1) {
    g.fillStyle(color, alpha).fillPoints(points.map(p => ({ x: p.x, y: p.y })), true);
  }

  drawGround() {
    const x0 = -1500, y0 = -200, w = 3000, h = 1100;
    const g = this.make.graphics({}, false);
    g.translateCanvas(-x0, -y0);
    const tile = (c, r, color) => this.quad(g, color, corners({ c, r, w: 1, h: 1 }));
    for (let r = -6; r < 30; r++) {
      for (let c = -8; c < 40; c++) {
        const p = iso(c + 0.5, r + 0.5);
        if (p.x < x0 - TW || p.x > x0 + w + TW || p.y < y0 - TH || p.y > y0 + h + TH) continue;
        const odd = (c + r) & 1;
        if (ROAD.includes(r)) tile(c, r, 0x55586a);
        else if (r === ROAD[0] - 1 || r === ROAD[1] + 1) tile(c, r, odd ? 0xb9bcc8 : 0xaeb1be);
        else if (r >= RIVER) tile(c, r, odd ? 0x4a8fc4 : 0x458abf);
        else if (inRect({ c, r }, PARK)) tile(c, r, 0x6d7080);
        else if (BLOCK_AT.some(b => inRect({ c, r }, { ...b, w: BW, h: BH }))) tile(c, r, odd ? 0xd8bd8e : 0xd0b485);
        else tile(c, r, odd ? 0x77a85e : 0x72a35a);
      }
    }
    g.lineStyle(2, 0xf2e9c9, 0.8);
    for (let c = -8; c < 40; c += 2) {
      const a = iso(c, ROAD[1]), b = iso(c + 1, ROAD[1]);
      g.lineBetween(a.x, a.y, b.x, b.y);
    }
    g.generateTexture('ground', w, h);
    g.destroy();
    this.add.image(x0, y0, 'ground').setOrigin(0).setDepth(-10);
  }

  decorate() {
    // Acak tetap (bukan Math.random) supaya peta selalu sama.
    const rnd = new Phaser.Math.RandomDataGenerator(['lentera']);
    const busy = (c, r) => (r >= 1 && r <= 20 && c >= 1 && c <= 31) || (r >= 8 && r <= 13) || r >= RIVER - 1;
    for (let r = -5; r < 20; r += 2) {
      for (let c = -6; c < 36; c += 2) {
        if (busy(c, r) || rnd.frac() > 0.55) continue;
        const p = iso(c + rnd.frac(), r + rnd.frac());
        this.art(p.x, p.y, rnd.frac() < 0.2 ? 'house' + rnd.between(0, 2) : 'tree' + rnd.between(0, 1)).setDepth(p.y);
      }
    }
    const gate = iso(13, 9), ferris = iso(29, 16);
    this.art(gate.x, gate.y, 'gate', 0.3).setDepth(gate.y);
    this.art(ferris.x, ferris.y + 40, 'wheel', 0.42).setDepth(ferris.y);
    // Tiang lampu dan untaian lampu di sekeliling tiap blok.
    const wire = this.add.graphics().setDepth(-4);
    BLOCK_AT.forEach(b => {
      const pts = corners({ ...b, w: BW, h: BH });
      pts.forEach((a, n) => {
        const z = pts[(n + 1) % 4];
        for (let k = 0; k < 6; k++) {
          const x = a.x + (z.x - a.x) * k / 6, y = a.y + (z.y - a.y) * k / 6;
          this.add.rectangle(x, y, 3, 26, 0x5b4636).setOrigin(0.5, 1).setDepth(y);
          this.add.circle(x, y - 28, 4, [0xffc857, 0xef6f4a, 0xffe9a8][k % 3]).setDepth(y);
          this.glows.push(this.add.circle(x, y - 28, 16, 0xffc857, 0.28).setDepth(9001).setVisible(false));
          wire.lineStyle(1, 0x4a3a2a).lineBetween(x, y - 27, x + (z.x - a.x) / 6, y + (z.y - a.y) / 6 - 27);
        }
      });
    });
  }

  sign(x, y, text, depth) {
    const t = this.add.text(x, y - 22, text, {
      fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: '#3a2a10', align: 'center',
      backgroundColor: '#ffd35c', padding: { x: 7, y: 2 },
    }).setOrigin(0.5).setDepth(depth).setResolution(2);
    return [this.add.rectangle(x, y, 4, 20, 0x6b4a2f).setDepth(depth - 1), t];
  }

  // Gambar ulang hanya isi yang bisa berubah: papan, lapak, penanda pilihan.
  refresh(s, selected) {
    this.items.forEach(o => o.destroy());
    this.items = [];
    this.stallImages = [];
    this.selected = selected;
    const add = (...o) => this.items.push(...o);

    BLOCK_AT.forEach((b, n) => {
      if (s.blocks[n]) return;
      const area = { ...b, w: BW, h: BH }, p = center(area);
      const shade = this.add.graphics().setDepth(-6);
      this.quad(shade, 0x1d2b1a, corners(area), 0.45);
      add(shade, ...this.sign(p.x, p.y, `${BLOCKS[n].name}\n${rp(BLOCKS[n].price)}`, p.y + 500));
    });

    s.stalls.forEach((st, i) => {
      if (!s.blocks[blockOf(i)]) return;
      const area = plotRect(i), p = center(area);
      const edge = this.add.graphics().setDepth(-6);
      edge.lineStyle(2, 0xfff1d6, 0.6).strokePoints(corners({ c: area.c + 0.15, r: area.r + 0.15, w: 2.7, h: 2.7 }), true);
      add(edge);
      if (!s.lots[i]) return add(...this.sign(p.x, p.y, `Dijual\n${rp(BLOCKS[blockOf(i)].lot)}`, p.y));
      if (!st) return add(this.add.text(p.x, p.y, '+', { fontFamily: FONT, fontSize: '34px', fontStyle: '800', color: '#ffffff' })
        .setOrigin(0.5).setDepth(p.y).setStroke('#2f7d4a', 6));
      const image = this.art(p.x, p.y, st.type, 0.39).setDepth(p.y + 20);
      this.stallImages.push({ image, i });
      const tag = this.add.text(p.x, p.y - 64, `${GOODS[st.type].icon} ${'★'.repeat(st.level)}  ${st.stock ? st.stock : 'habis'}`, {
        fontFamily: FONT, fontSize: '14px', fontStyle: '700', color: '#fff1d6',
        backgroundColor: st.stock ? '#2b2456' : '#a8321f', padding: { x: 6, y: 1 },
      }).setOrigin(0.5).setDepth(8000).setResolution(2);
      add(image, tag);
    });

    const p = center(PARK);
    if (s.parking) {
      const g = this.add.graphics().setDepth(-6).lineStyle(2, 0xffffff, 0.7);
      for (let c = PARK.c; c <= PARK.c + PARK.w; c++) {
        const a = iso(c, PARK.r + 1), b = iso(c, PARK.r + 3);
        g.lineBetween(a.x, a.y, b.x, b.y);
      }
      add(g);
      for (let n = 0; n < 4; n++) {
        const m = iso(PARK.c + 0.5 + n, PARK.r + 2);
        add(this.art(m.x, m.y + 10, 'motor', 0.32).setDepth(m.y));
      }
    } else add(...this.sign(p.x, p.y, `Parkiran\n${rp(PARKING_PRICE)}`, p.y));

    this.marker.clear();
    if (selected !== null) {
      const area = selected.kind === 'plot' ? plotRect(selected.id)
        : selected.kind === 'block' ? { ...BLOCK_AT[selected.id], w: BW, h: BH } : PARK;
      this.marker.fillStyle(0xfff1a8, 0.35).fillPoints(corners(area), true)
        .lineStyle(4, 0xffd35c).strokePoints(corners(area), true);
    }
  }

  // ---------- kamera dan sentuhan ----------
  focus(block, instant) {
    const p = center({ ...BLOCK_AT[block], w: BW, h: BH }), cam = this.cameras.main;
    if (instant) {
      cam.setZoom(Phaser.Math.Clamp(Math.min(this.scale.width / 620, this.scale.height / 620), 0.6, 1.5));
      cam.centerOn(p.x, p.y + 40);
    } else cam.pan(p.x, p.y + 40, still ? 0 : 450, 'Sine.easeInOut');
  }

  zoom(factor) {
    const cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Clamp(cam.zoom * factor, 0.45, 2.2));
  }

  controls() {
    const cam = this.cameras.main;
    cam.setBounds(-1300, -200, 2600, 1100);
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
      const move = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key];
      if (move) { cam.scrollX += move[0]; cam.scrollY += move[1]; }
    });
  }

  tap(x, y) {
    // Atap lapak menjorok ke petak belakang, jadi gambar lapak diperiksa dulu (yang terdepan menang).
    const hit = [...this.stallImages].reverse().sort((a, b) => b.image.depth - a.image.depth)
      .find(({ image }) => Math.abs(x - image.x) < 34 && y > image.y - 46 && y < image.y + 22);
    if (hit) return ui.select({ kind: 'plot', id: hit.i });
    const t = tileAt(x, y), s = ui.state;
    const block = BLOCK_AT.findIndex(b => inRect(t, { ...b, w: BW, h: BH }));
    if (block >= 0 && !s.blocks[block]) return ui.select({ kind: 'block', id: block });
    for (let i = 0; i < PLOTS; i++) if (s.blocks[blockOf(i)] && inRect(t, plotRect(i))) return ui.select({ kind: 'plot', id: i });
    ui.select(inRect(t, PARK) ? { kind: 'parking' } : null);
  }

  // ---------- malam ----------
  setNight(on) {
    this.tweens.add({ targets: this.night, fillAlpha: on ? 0.42 : 0, duration: still ? 0 : 600 });
    this.glows.forEach(g => g.setVisible(on));
  }

  walker(p) {
    return this.art(p.x, p.y, 'person' + Phaser.Math.Between(0, 3), 0.34);
  }

  // Menampilkan paling banyak 60 pengunjung sebagai contoh; hasil hitungannya sudah final.
  crowd(sales, done) {
    const sample = sales.filter((_, n) => n % Math.ceil(sales.length / 60) === 0);
    const gap = 5000 / Math.max(sample.length, 1);
    const people = [], timers = [];
    sample.forEach(({ plot, sold, price }, n) => {
      timers.push(this.time.delayedCall(n * gap, () => {
        const a = plotRect(plot), col = a.c + 1 + Math.random(), north = a.r < ROAD[0];
        const lane = ROAD[north ? 0 : 1] + 0.5;
        const front = iso(col, north ? a.r + 2.7 : a.r + 2.9);
        const person = this.walker(iso(col + (Math.random() < 0.5 ? -7 : 7), lane));
        people.push(person);
        const onRoad = iso(col, lane);
        this.tweens.chain({
          targets: person,
          tweens: [
            { x: onRoad.x, y: onRoad.y, duration: 900, onUpdate: () => person.setDepth(person.y) },
            { x: front.x, y: front.y, duration: 600, onUpdate: () => person.setDepth(person.y) },
          ],
          onComplete: () => {
            const pop = this.add.text(person.x, person.y - 40, sold ? `+${price / 1000}rb` : '💨', {
              fontFamily: FONT, fontSize: '16px', fontStyle: '800', color: '#ffe9a8',
            }).setOrigin(0.5).setDepth(9500).setStroke('#0e1030', 4).setResolution(2);
            people.push(pop);
            this.tweens.add({ targets: pop, y: pop.y - 34, alpha: 0, duration: 800 });
            this.tweens.add({ targets: person, alpha: 0, delay: 200, duration: 400 });
            if (sold && n % 2 === 0) sfx('coin');
          },
        });
      }));
    });
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      timers.forEach(t => t.remove());
      end.remove();
      people.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); });
      done();
    };
    const end = this.time.delayedCall(7800, finish);
    return finish;
  }
}

// Tunggu font supaya teks canvas tidak pakai font cadangan.
document.fonts.load('700 20px "Baloo 2"').catch(() => {}).then(() => {
  window.game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    scale: { mode: Phaser.Scale.RESIZE },
    scene: World,
  });
});
