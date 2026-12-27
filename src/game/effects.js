// Cuaca, acara, kejadian, dan kembang api.
import { pose } from './base.js';
import * as Phaser from 'phaser';
import { iso, still } from './iso.js';
import { RIVER, ROAD } from './layout.js';
import { GOODS, OPEN } from '../rules/constants.js';
import { eventOn } from '../rules/events.js';
import { ui } from '../ui/core.js';

export const effectsMethods = {
  // Letusan kembang api selama Festival Akbar.
  firework() {
    const s = ui.state;
    if (!s.festival || s.time < OPEN || ui.speed === 0) return;
    const view = this.cameras.main.worldView;
    const x = view.x + Math.random() * view.width, y = view.y + Math.random() * view.height * 0.5;
    const color = Phaser.Utils.Array.GetRandom([0xffd35c, 0xff6a5a, 0x6ad8ff, 0xb9ff8a, 0xff9ee0]);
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
    for (let c = 2; c < this.edge; c += 5) {
      [ROAD[0] - 1, ROAD[1] + 2].forEach(r => {
        const p = iso(c, r);
        add(this.art(p.x, p.y - 52, 'bendera', 1.3).setAngle(26.5).setDepth(p.y + 40));
      });
    }
    const gate = iso(16.5, 12.6);
    add(this.label(gate.x, gate.y - 118, event.name, '#ffffff', '#c4402f', 15));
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
    if (this.incidentType === 'copet' && !still) this.tweens.add({
      targets: who, x: p.x + 120, y: p.y + 60, duration: 1100, yoyo: true, repeat: -1,
      onYoyo: () => pose(who, 'walker2_up_4').setFlipX(true), onRepeat: () => pose(who, 'walker2_4').setFlipX(false),
    });
    this.incidentMarks = [who, mark];
  },
};
