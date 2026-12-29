// Cuaca, acara, dan kembang api. Adegan kejadian ada di scenes.js.
import * as Phaser from 'phaser';
import { center, iso, still } from './iso.js';
import { FIELD, GATE, RIVER } from './layout.js';
import { OPEN } from '../rules/constants.js';
import { eventOn } from '../rules/events.js';
import { SHOW } from '../rules/lapangan.js';
import { ui } from '../ui/core.js';

export const effectsMethods = {
  // Letusan kembang api selama Festival Akbar dan sesudah hitung mundur Malam Tahun Baru.
  firework() {
    const s = ui.state;
    const newYear = eventOn(s.day)?.id === 'tahunbaru' && s.time >= SHOW.end; // di atas Lapangan Acara
    if (!(s.festival && s.time >= OPEN) && !newYear || ui.speed === 0) return;
    const view = this.cameras.main.worldView, field = center(FIELD);
    const x = newYear ? field.x + (Math.random() - 0.5) * 700 : view.x + Math.random() * view.width;
    const y = newYear ? field.y - 330 - Math.random() * 220 : view.y + Math.random() * view.height * 0.5;
    const color = Phaser.Utils.Array.GetRandom([0xffd35c, 0xff6a5a, 0x6ad8ff, 0xb9ff8a, 0xff9ee0]);
    // Tanah di bawah letusan ikut terang sesaat.
    const flash = this.add.image(x, y + 90, 'glow').setDisplaySize(300, 170).setTint(color).setBlendMode('ADD').setDepth(9001).setAlpha(0.35);
    this.tweens.add({ targets: flash, alpha: 0, duration: 700, ease: 'Cubic.easeOut', onComplete: () => flash.destroy() });
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2, spark = this.add.circle(x, y, 4, color).setDepth(9490).setBlendMode('ADD');
      this.tweens.add({ targets: spark, x: x + Math.cos(a) * 70, y: y + Math.sin(a) * 70 + 20, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => spark.destroy() });
    }
  },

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
    // Bendera segitiga tergantung di kawat pagar: menyatu dengan tiang yang ada, tidak melintang di jalan.
    const flags = add(this.add.graphics().setDepth(-3.9));
    const colors = event.id === 'agustus' ? [0xe4483f, 0xfff6e6] : [0xe4483f, 0xffbd3e, 0x1e8a72, 0x5a8fe0];
    let n = 0;
    this.wires.forEach(curve => [0.18, 0.39, 0.61, 0.82].forEach(t => {
      const { x, y } = curve.getPoint(t);
      flags.fillStyle(colors[n++ % colors.length]).fillTriangle(x - 4.5, y, x + 4.5, y + 1, x, y + 11);
    }));
    const gate = iso(GATE.c, GATE.r);
    add(this.label(gate.x, gate.y - 178, event.name, '#ffffff', '#c4402f', 15));
  },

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
  },
};
