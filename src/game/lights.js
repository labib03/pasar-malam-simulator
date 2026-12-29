// Cahaya malam. Dua bagian:
// 1. Peta cahaya: warna langit + kolam cahaya, dikalikan ke seluruh peta. Yang kena lampu kembali ke warna aslinya.
// 2. Inti dan pendar lampu yang ditumpuk di atasnya.
import { ambientAt } from './ambient.js';
import { iso, still, tileAt } from './iso.js';
import { RIVER, ROAD } from './layout.js';

// Peta cahaya cukup 1/8 ukuran dunia: cahaya lembut, tidak butuh detail.
const STEP = 8;
// Kamera yang diperkecil di layar HP bisa melihat melewati batas peta; cahaya ikut menutupinya.
const MARGIN = 700;
const area = ([x, y, w, h]) => [x - MARGIN, y - MARGIN, w + 2 * MARGIN, h + 2 * MARGIN];
const WET = 'genangan';
// Satu kenop untuk terang semua lampu.
const BRIGHT = 0.82;

export const lightMethods = {
  setupLights() {
    if (!this.textures.exists('glow')) {
      const glow = this.textures.createCanvas('glow', 64, 64), g = glow.getContext();
      const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      fill.addColorStop(0, 'rgba(255,255,255,1)');
      fill.addColorStop(0.35, 'rgba(255,255,255,0.45)');
      fill.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = fill;
      g.fillRect(0, 0, 64, 64);
      glow.refresh();
    }
    const [x, y, w, h] = area(this.bounds);
    if (this.textures.exists('lightmap')) this.textures.remove('lightmap');
    this.lightmap = this.textures.createCanvas('lightmap', Math.ceil(w / STEP), Math.ceil(h / STEP));
    this.lightSheet = this.add.image(x, y, 'lightmap').setOrigin(0).setScale(STEP).setDepth(9000).setBlendMode('MULTIPLY');
    this.overlay.setVisible(false);
    this.fixedLights = []; // lampu yang tidak berubah: lampion, rumah, gapura
    this.halos = [];
  },

  // Kolam cahaya di peta cahaya. rx/ry = jari-jari di dunia; a = terang 0..1.
  pool(list, x, y, rx, ry, color, a) {
    list.push({ x, y, rx, ry, color, a });
  },

  // Pendar di atas lampu. add dipakai kalau pendarnya ikut dibangun ulang.
  halo(x, y, size, color, a, add, when) {
    const image = this.add.image(x, y, 'glow').setDisplaySize(size, size).setTint(color).setBlendMode('ADD').setDepth(9001).setVisible(false);
    image.base = a;
    image.when = when; // 'hujan' = hanya saat jalan basah
    image.phase = (x * 7 + y * 13) % 6.28;
    this.halos.push(image);
    add?.(image);
    return image;
  },

  // Lampion: kolam di tanah, pendar, dan inti terang.
  lamp(x, y) {
    this.pool(this.fixedLights, x, y + 34, 92, 56, 0xffb45a, 0.62);
    this.halo(x, y, 54, 0xff8a2a, 0.5);
    this.halo(x, y, 18, 0xffe2a8, 0.85);
    // Jalan basah memantulkan lampu yang dekat dengannya.
    if (Math.abs(tileAt(x, y + 34).r - (ROAD[0] + 1)) < 4) this.halo(x, y + 58, 18, 0xffa347, 0.55, null, WET).setDisplaySize(16, 70);
  },

  // Pantulan lampu di sungai.
  riverLights(c0, c1) {
    for (let c = c0, n = 0; c < c1; c += 3, n++) {
      const p = iso(c + (n % 3) * 0.6, RIVER + 1.6 + (n % 2) * 0.8), color = [0xffa347, 0xffd98a, 0xff7a5a][n % 3];
      this.halo(p.x, p.y + 20, 20, color, 0.5).setDisplaySize(12, 74);
      this.halo(p.x, p.y, 16, color, 0.45);
    }
  },

  // Dipanggil dari sync: gambar ulang peta cahaya hanya kalau ada yang berubah.
  light(s, blackout, raining) {
    const { rgb, lit } = blackout ? { rgb: [20, 24, 46], lit: 0 } : ambientAt(s.time);
    this.lit = lit;
    this.wet = raining;
    const level = (Math.round(lit * 20) / 20) * BRIGHT;
    const key = `${rgb.map(v => v >> 2)}|${level}|${this.signature}`;
    if (key === this.lightKey) return;
    this.lightKey = key;
    const g = this.lightmap.getContext(), [left, top] = area(this.bounds);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgb(${rgb})`;
    g.fillRect(0, 0, this.lightmap.width, this.lightmap.height);
    if (level) {
      g.globalCompositeOperation = 'lighter';
      [...this.fixedLights, ...this.stallLights].forEach(({ x, y, rx, ry, color, a }) => {
        const c = `${(color >> 16) & 255},${(color >> 8) & 255},${color & 255}`;
        g.save();
        g.translate((x - left) / STEP, (y - top) / STEP);
        g.scale(rx / STEP, ry / STEP);
        const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        fill.addColorStop(0, `rgba(${c},${a * level})`);
        fill.addColorStop(0.5, `rgba(${c},${a * level * 0.55})`);
        fill.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = fill;
        g.fillRect(-1, -1, 2, 2);
        g.restore();
      });
    }
    this.lightmap.refresh();
  },

  // Tiap frame: lampu menyala mengikuti langit dan berdenyut sangat halus (hanya kepekatan).
  glow(time) {
    const lit = this.lit ?? 0;
    this.halos.forEach(h => {
      const on = lit > 0.02 && (h.when !== WET || this.wet);
      h.setVisible(on);
      if (on) h.setAlpha(h.base * lit * BRIGHT * (still ? 1 : 1 + 0.07 * Math.sin(time / 900 + h.phase)));
    });
  },

  // Lampu depan kendaraan, ikut bergerak.
  headlight(bike) {
    (this.vehicles ??= new Map()).set(bike, {});
    const lamp = this.add.image(bike.x, bike.y, 'glow').setDisplaySize(70, 40).setTint(0xfff0c0).setBlendMode('ADD').setDepth(9001);
    const follow = () => lamp.setPosition(bike.x + (bike.flipX ? -26 : 26), bike.y - 14).setAlpha(0.6 * (this.lit ?? 0)).setVisible(bike.visible);
    this.events.on('postupdate', follow);
    bike.once('destroy', () => { this.vehicles.delete(bike); this.events.off('postupdate', follow); lamp.destroy(); });
    follow();
  },
};
