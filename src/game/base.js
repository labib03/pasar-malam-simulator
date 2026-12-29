// Bagian yang dipakai kedua peta.
import { KHAS, TWIN } from '../rules/khas.js';
import * as Phaser from 'phaser';
import { PASS_MS, PATIENCE_MS, blocked, ground, keepRight, nudge } from './crowd.js';
import { eventOn } from '../rules/events.js';
import { ui } from '../ui/core.js';
import { $ } from '../ui/dom.js';
import { progress } from '../ui/loader.js';
import { FRAMES, SHEETS } from '../assets/frames.js';
import { FONT, corners, still } from './iso.js';
import { CAST, CAST_FRAME } from './scenes.js';
import CAST_SHEET from '../assets/cast.png';
import SELLER_SHEET from '../assets/penjual.png';
import { SELLER_FRAME } from './crew.js';
import { VEHICLE_FRAME } from './tier-frames.js';

// Frame bernama cast_* ada di lembar pelaku adegan, sisanya di lembar peta.
// cast_* = pelaku adegan, penjual* = pose penjual; keduanya di lembar sendiri.
const sheetKey = name => (name.startsWith('cast_') ? 'cast' : name.startsWith('penjual') ? 'penjual' : `sheet${FRAMES[name][6]}`);
const dims = name => (name.startsWith('cast_') ? CAST_FRAME : name.startsWith('penjual') ? SELLER_FRAME : frameOf(name));
// Jualan khas dan ikon bahannya seukuran frame yang sudah ada di lembar.
export const frameOf = name => (FRAMES[name] ?? FRAMES[name.startsWith('icon_') ? 'icon_teh' : TWIN[name.split('_')[0]] ?? name])?.slice(2, 6);
// Ganti pose: frame bisa berada di lembar lain, jadi teksturnya ikut ditentukan.
export const pose = (sprite, name) => sprite.setTexture(sheetKey(name), name);

// Tahapan bangunan dan Balai: satu gambar per berkas (lihat art/clay/tiers.js).
const TIERS = import.meta.glob('../assets/tier/*.png', { eager: true, import: 'default' });

// Pakaian mengikuti suasana: satu lembar 10 x 8 frame per suasana (lihat art/clay/scene.js).
const WEAR = import.meta.glob('../assets/wear/*.png', { eager: true, import: 'default' });

// Set bangunan dan penjual khas kota (lihat art/clay/theme.js); dipakai menggantikan gambar bawaan bernama sama.
const CITY_ART = import.meta.glob('../assets/kota*/*.png', { eager: true, import: 'default' });

// share = bagian pengunjung yang berpakaian sesuai suasana.
function mood(s) {
  if (s.weather === 'gerimis' || s.incident?.type === 'hujan') return { key: 'rain', share: 1 };
  if (eventOn(s.day)?.id === 'agustus') return { key: 'merdeka', share: 0.85 };
  if (s.weather === 'gerah') return { key: 'hot', share: 0.9 };
  if (s.weather === 'minggu') return { key: 'fest', share: 0.75 };
  return KHAS[s.city] ? { key: KHAS[s.city].theme, share: 0.9 } : null;
}

export class Base extends Phaser.Scene {
  preload() {
    this.load.on('progress', value => progress(0.3 + value * 0.55));
    Object.entries(TIERS).forEach(([path, url]) => this.load.image(path.slice(path.lastIndexOf('/') + 1, -4), url));
    SHEETS.forEach((url, n) => this.load.image(`sheet${n}`, url));
    this.load.image('cast', CAST_SHEET);
    const own = Object.entries(CITY_ART).filter(([path]) => path.includes(`/kota${ui.state.city}/`))
      .map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]);
    own.filter(([name]) => name !== 'penjual').forEach(([name, url]) => this.load.image(`k:${name}`, url));
    this.load.image('penjual', own.find(([name]) => name === 'penjual')?.[1] ?? SELLER_SHEET);
    Object.entries(WEAR).forEach(([path, url]) => this.load.spritesheet(`wear_${path.slice(path.lastIndexOf('/') + 1, -4)}`, url, { frameWidth: 128, frameHeight: 200 }));
  }

  setup() {
    Object.entries(FRAMES).forEach(([name, [x, y, w, h]]) => {
      const sheet = this.textures.get(sheetKey(name));
      if (!sheet.has(name)) sheet.add(name, 0, x * 2, y * 2, w * 2, h * 2);
    });
    const cast = this.textures.get('cast'), [w, h] = CAST_FRAME.map(v => v * 2);
    CAST.forEach((id, n) => ['', 'up_'].forEach((dir, d) => [0, 1, 2, 3, 4].forEach(step => {
      const name = `cast_${id}_${dir}${step}`;
      if (!cast.has(name)) cast.add(name, 0, (d * 5 + step) * w, n * h, w, h);
    })));
    const sellers = this.textures.get('penjual'), [sw, sh] = SELLER_FRAME.map(v => v * 2);
    for (let n = 0; n < 4; n++) {
      for (let p = 0; p < 5; p++) if (!sellers.has(`penjual${n}_${p}`)) sellers.add(`penjual${n}_${p}`, 0, p * sw, n * sh, sw, sh);
    }
    this.people = [];
    this.cameras.main.setBackgroundColor('#b0db6a');
    this.overlay = this.add.rectangle(0, 400, 8000, 5000, 0, 0).setDepth(9000);
    this.controls();
  }

  // PNG diekspor 2x, jadi skala 0.5 = ukuran dunia.
  art(x, y, name, scale = 1) {
    // Kendaraan kurir tingkat lanjut ada di berkas sendiri, bukan di lembar.
    // Gambar satu berkas (set kota, jualan khas, ikon bahan baru) didahulukan daripada lembar.
    const file = this.textures.exists(`k:${name}`) ? `k:${name}` : !FRAMES[name] && !/^(cast_|penjual)/.test(name) ? name : null;
    const [w, h, ax, ay] = dims(name) ?? VEHICLE_FRAME;
    const image = file ? this.add.image(x, y, file) : this.add.image(x, y, sheetKey(name), name);
    return image.setOrigin(ax / w, ay / h).setScale(scale / 2);
  }

  plate(x, y, name, [w, h, ax, ay]) {
    return this.add.image(x, y, this.textures.exists(`k:${name}`) ? `k:${name}` : name).setOrigin(ax / w, ay / h).setScale(0.5);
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
        for (let c = c0; c < c1; c++) {
          const color = colorOf(c, r, (c + r) & 1), tile = corners({ c, r, w: 1, h: 1 });
          this.quad(g, color, tile);
          g.lineStyle(2, color).strokePoints(tile, true); // menutup celah antialias antar-ubin
        }
      }
      extra?.(g);
      g.generateTexture(key, Math.ceil(w / 2), Math.ceil(h / 2));
      g.destroy();
    }
    this.add.image(x0, y0, key).setOrigin(0).setScale(2).setDepth(-100000);
  }

  // Orang berjalan menyusuri titik-titik, kakinya bergantian.
  walker(points, speed, done) {
    return this.walk(`walker${Phaser.Math.Between(0, 7)}_`, points, speed, done);
  }

  walk(frames, points, speed, done) {
    const sprite = this.art(points[0].x, points[0].y, `${frames}0`, 0.95).setDepth(points[0].y);
    const person = { sprite, frames, step: 0, up: false, moving: false, id: (this.born = (this.born ?? 0) + 1), hx: 0, hy: 1, waited: 0, pass: 0, ox: 0, oy: 0 };
    this.people.push(person);
    if (frames.startsWith('walker')) this.dress(person);
    person.origin = [sprite.displayOriginX, sprite.displayOriginY];
    return this.move(person, points, speed, done);
  }

  // Jalan menyusuri titik dengan kecepatan tetap: lamanya sebanding dengan jarak.
  move(person, points, speed, done) {
    const { sprite } = person;
    person.moving = true;
    person.pace = speed;
    person.lane = this.onRoad?.(points[0].x, points[0].y);
    points = keepRight(points);
    const head = (a, b) => {
      const [hx, hy] = ground(b.x - a.x, b.y - a.y), length = Math.hypot(hx, hy) || 1;
      person.hx = hx / length;
      person.hy = hy / length;
    };
    head(points[0], points[1]);
    const tweens = points.slice(1).map((p, n) => ({
      x: p.x, y: p.y,
      duration: Math.max(60, Phaser.Math.Distance.Between(points[n].x, points[n].y, p.x, p.y) * 11 / speed),
      // Arah dihitung tiap pembaruan: onStart pada rangkaian tween tidak selalu terpanggil.
      onUpdate: () => {
        this.face(person, p.x - points[n].x, p.y - points[n].y);
        head(points[n], p);
        sprite.setDepth(sprite.y);
      },
    }));
    person.walk?.destroy();
    person.held = false;
    person.waited = 0;
    person.walk = this.tweens.chain({
      targets: sprite, tweens,
      onComplete: () => {
        person.moving = false;
        this.stance(person);
        done(person);
      },
    });
    return person;
  }

  // Gambar hanya punya dua arah (serong bawah dan serong atas); kiri didapat dengan mencerminkan.
  face(person, dx, dy) {
    const up = dy < 0, left = dx < 0;
    if ((!dx && !dy) || (person.up === up && person.sprite.flipX === left)) return;
    person.up = up;
    person.sprite.setFlipX(left);
    this.stance(person);
  }

  // Frame 4 = berdiri diam.
  stance(person) {
    const step = person.moving ? person.step : person.idle ?? 4;
    if (!person.wear) return pose(person.sprite, `${person.frames}${person.up ? 'up_' : ''}${step}`);
    person.sprite.setTexture(person.wear, Number(person.frames.slice(6, -1)) * 10 + (person.up ? 5 : 0) + step);
  }

  // Gerak-gerik berkala milik sebuah sprite; berhenti sendiri saat spritenya dihapus.
  idle(sprite, delay, act) {
    if (still) return;
    const timer = this.time.addEvent({ delay, loop: true, callback: act });
    sprite.idleTimer = timer;
    sprite.once('destroy', () => timer.remove());
  }

  dress(person) {
    const now = mood(ui.state);
    if (!now || Math.random() > now.share) return;
    person.wear = `wear_${now.key}`;
    this.stance(person);
    person.sprite.setOrigin(0.5, 94 / 100);
  }

  // Etika jalan tiap frame: menunggu kendaraan sebelum menyeberang, menahan langkah di belakang orang searah, menggeser gambar supaya tidak menumpuk.
  queueUp(delta) {
    // Posisi yang terlihat = posisi jalur + geseran.
    const spots = this.people.filter(p => p.sprite.active)
      .map(p => ({ p, id: p.id, x: p.sprite.x + p.ox, y: p.sprite.y + p.oy, hx: p.hx, hy: p.hy, moving: p.moving }));
    spots.forEach(me => {
      const p = me.p;
      if (p.moving && p.walk) {
        p.pass = Math.max(0, p.pass - delta);
        const wait = this.trafficAhead?.(p.sprite.x, p.sprite.y, p.hx, p.hy / 2, p.pace, 0, p.lane) ?? false; // peta pasar induk tanpa kendaraan
        const stop = !wait && !p.pass && !this.onRoad?.(p.sprite.x, p.sprite.y) && // di aspal tidak berhenti di belakang orang
          blocked(me, spots);
        p.waited = stop ? p.waited + delta : 0;
        if (p.waited > PATIENCE_MS) p.pass = PASS_MS;
        const hold = wait || (stop && !p.pass);
        if (hold !== p.held) {
          p.held = hold;
          p.walk[hold ? 'pause' : 'resume']();
          if (hold) { p.moving = false; this.stance(p); p.moving = true; }
        }
      }
      // Yang sudah sampai kembali ke titik berdirinya; geseran dibuat halus, tidak meloncat.
      const [tx, ty] = p.moving ? nudge(me, spots) : [0, 0], k = Math.min(1, delta / 140);
      p.ox += (tx - p.ox) * k;
      p.oy += (ty - p.oy) * k;
      const { sprite, origin: [ax, ay] } = p;
      sprite.setDisplayOrigin(ax - p.ox / sprite.scaleX, ay - p.oy / sprite.scaleY).setDepth(sprite.y + p.oy);
    });
  }

  leave(person) {
    const at = this.people.indexOf(person);
    if (at < 0) return;
    this.people.splice(at, 1);
    this.tweens.killTweensOf(person.sprite);
    person.sprite.destroy();
  }

  animatePeople(time) {
    this.queueUp(this.game.loop.delta);
    const step = Math.floor(time / 130) % 4;
    this.people.forEach(p => {
      if (!p.moving || p.held || p.step === step) return;
      p.step = step;
      this.stance(p);
    });
  }

  // Tulisan yang akan tertutup HUD diturunkan ke bawahnya; sumber yang jauh di luar layar dibiarkan.
  popY(y, scale = 1) {
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')), side = $('side').getBoundingClientRect();
    // Di HP tumpukan kiri selebar layar, jadi ikut menutupi.
    const hud = Math.min(side.width > this.scale.width / 2 ? Math.max(top, side.bottom) : top, this.scale.height * 0.4);
    const cam = this.cameras.main, min = cam.getWorldPoint(0, hud).y + 34 + 10 * scale; // naik 34 + setengah tinggi huruf
    return y < min && y > cam.worldView.y - 100 ? min : y;
  }

  pop(x, y, value, color) {
    // Di HP peta diperkecil; tanpa pembesaran hurufnya tinggal sekitar 6 px.
    const scale = Math.max(1, 0.85 / this.cameras.main.zoom);
    y = this.popY(y, scale);
    const text = this.label(x, y, value, color, undefined, 14).setBackgroundColor(null).setStroke('#0e1030', 4).setScale(scale);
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
    this.input.on('pointerdown', p => { drag = { x: p.x, y: p.y, moved: 0, held: this.grab?.(p.worldX, p.worldY) }; });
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
      if (drag.held) return this.dragTo(p.worldX, p.worldY, drag.held); // menggeser bangunan, bukan peta
      cam.scrollX -= dx / cam.zoom;
      cam.scrollY -= dy / cam.zoom;
      drag.x = p.x;
      drag.y = p.y;
    });
    this.input.on('pointerup', p => {
      if (drag && !drag.held && drag.moved < 10) this.tap(p.worldX, p.worldY);
      drag = null;
      pinch = 0;
    });
    this.input.on('wheel', (p, objects, dx, dy) => this.zoom(dy > 0 ? 0.9 : 1.1));
    this.input.keyboard.on('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      if (this.nudgePlacing?.(e.key)) return e.preventDefault();
      const move = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key];
      if (move) { cam.scrollX += move[0]; cam.scrollY += move[1]; }
    });
  }
}
