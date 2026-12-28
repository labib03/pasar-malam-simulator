// Gerak penjual dan karyawan di lapak supaya tidak berdiri kaku. Hanya tampilan.
import { still } from './iso.js';
import { pose } from './base.js';

// Kolom di src/assets/penjual.png (lihat POSES di art/clay/scene.js).
export const SELLER_FRAME = [64, 66, 32, 62];
const DIAM = 0, LAMBAI = 1, KERJA = [2, 3], SODOR = 4;
const TICK = 240;

export const crewMethods = {
  // Penjual di balik lapak. busy() = ada pembeli yang sedang dilayani.
  seller(x, y, look, busy = () => false) {
    const sprite = this.art(x, y, `penjual${look}_${DIAM}`);
    const me = { sprite, look, home: x, mode: 'diam', left: 2 + Math.floor(Math.random() * 6), beat: 0, hold: 0 };
    sprite.crew = me;
    this.idle(sprite, TICK, () => this.work(me, busy()));
    return sprite;
  },

  work(me, busy) {
    const { sprite } = me;
    if (!sprite.active || !sprite.visible) return;
    const show = frame => pose(sprite, `penjual${me.look}_${frame}`);
    me.beat++;
    if (me.hold > 0) return void me.hold--; // sedang menyodorkan pesanan
    if (busy) return void show(KERJA[me.beat % 2]);
    if (--me.left <= 0) {
      // Tidak ada antrean: ganti kegiatan sesekali.
      me.mode = ['diam', 'toleh', 'geser', 'panggil', 'siapkan'][Math.floor(Math.random() * 5)];
      me.left = 5 + Math.floor(Math.random() * 8);
      if (me.mode === 'toleh') sprite.setFlipX(!sprite.flipX);
      if (me.mode === 'geser') {
        this.tweens.add({ targets: sprite, x: me.home + (sprite.x > me.home ? -9 : 9), duration: 420, ease: 'Sine.easeInOut' });
      }
    }
    if (me.mode === 'panggil') show(me.beat % 2 ? LAMBAI : DIAM);
    else if (me.mode === 'siapkan') show(KERJA[Math.floor(me.beat / 2) % 2]);
    else show(DIAM);
  },

  // Pesanan selesai: pelayan menyodorkannya sebentar.
  handOver(sprite) {
    const me = sprite.crew;
    if (!me || !sprite.active || still) return;
    pose(sprite, `penjual${me.look}_${SODOR}`);
    me.hold = 2;
    this.tweens.add({ targets: sprite, scaleY: 0.47, duration: 70, yoyo: true });
  },

  // Karyawan di samping lapak: mondar-mandir pendek, menoleh, lalu berhenti lagi. tag = label namanya.
  stroll(sprite, look, tag, seed = 0) {
    const home = { x: sprite.x, y: sprite.y }, gap = tag ? sprite.y - tag.y : 0;
    this.idle(sprite, 1700 + (seed % 5) * 230, () => {
      if (!sprite.active || !sprite.visible) return;
      if (Math.random() < 0.35) return void sprite.setFlipX(!sprite.flipX);
      const away = sprite.x === home.x, to = away ? { x: home.x + (Math.random() < 0.5 ? -22 : 22), y: home.y + 10 } : home;
      let step = 0;
      sprite.setFlipX(to.x < sprite.x);
      this.tweens.add({
        targets: sprite, x: to.x, y: to.y, duration: 620,
        onUpdate: tween => {
          const next = Math.floor(tween.progress * 4) % 4;
          if (next !== step) pose(sprite, `${look}${(step = next)}`);
          sprite.setDepth(sprite.y + 40);
          tag?.setPosition(sprite.x, sprite.y - gap);
        },
        onComplete: () => sprite.active && pose(sprite, `${look}4`),
      });
    });
  },
};
