// Cuaca, acara, kejadian, dan kembang api.
import * as Phaser from 'phaser';
import { iso, still } from './iso.js';
import { GATE, RIVER, ROAD } from './layout.js';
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

  incidentFx(incident) {
    if ((incident?.type ?? null) === (this.incidentType ?? null)) return;
    this.incidentType = incident?.type ?? null;
    this.incidentMarks?.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); });
    this.incidentMarks = [];
    this.dismissActor();
    const SCENES = {
      kebakaran: [null, '!  Kebakaran'], korsleting: [null, '⚡ Kabel panas'], antrean: [null, '!  Antrean mengular'],
      anak: ['walker3_', '?  Anak terpisah'], copet: ['walker2_', '!  Copet'],
      rombongan: ['walker5_', '★  Rombongan wisata'], kreator: ['walker1_', '★  Pembuat video'],
      pengamen: ['walker4_', '♪  Pengamen'], borongan: ['walker6_', '★  Pesanan borongan'],
      pingsan: ['walker0_', '!  Ada yang pingsan'], air: [null, '!  Air mati'], macet: [null, '!  Wahana macet'], palsu: ['walker7_', '!  Uang palsu'],
      preman: ['npc_preman', '!  Preman'], razia: ['npc_satpol', '!  Razia izin'], warga: ['npc_warga', '!  Warga protes'],
    };
    if (!SCENES[this.incidentType]) return;
    const [who, text] = SCENES[this.incidentType];
    const stall = this.stallViews.find(v => GOODS[v.type].fire);
    const fire = this.incidentType === 'kebakaran' && stall;
    const at = fire ? { x: stall.p.x, y: stall.p.y - 40 } : iso(9, 10.5); // di lorong depan blok pertama, tidak tertutup gapura
    const mark = this.label(at.x, at.y - 76, text, '#ffffff', text.startsWith('!') || text.startsWith('⚡') || text.startsWith('?') ? '#c4402f' : '#2f7d4a', 15);
    this.incidentMarks = [mark];
    if (!still) this.tweens.add({ targets: mark, y: mark.y - 6, duration: 360, yoyo: true, repeat: -1 });
    if (fire) {
      const flame = this.art(at.x, at.y, 'api', 1.3).setDepth(9450);
      this.incidentMarks.push(flame);
      if (!still) this.tweens.add({ targets: flame, scaleX: 0.55, scaleY: 0.78, duration: 140, yoyo: true, repeat: -1 });
    }
    if (who) this.actor = this.stage(who, at);
  },

  // Pelaku kejadian datang dari trotoar. walker* punya empat arah; npc_* hanya bisa dicerminkan.
  stage(who, at) {
    // lewat pintu keluar blok pertama (kolom 11)
    const from = iso(14, ROAD[0] - 0.4), corner = iso(11, ROAD[0] - 0.4), door = iso(11, 10.5);
    if (who.startsWith('npc_')) {
      const sprite = this.art(from.x, from.y, who).setDepth(from.y);
      this.tweens.chain({ targets: sprite, tweens: [corner, door, at].map(p => ({ x: p.x, y: p.y, duration: 800, onUpdate: () => sprite.setFlipX(true).setDepth(sprite.y) })) });
      this.idle(sprite, 900, () => sprite.setFlipX(!sprite.flipX));
      return { sprite };
    }
    const person = this.walk(who, still ? [at, at] : [from, corner, door, at], 1.2, p => {
      if (who === 'walker2_') return this.dash(p, at); // copet mondar-mandir
      let turn = 0;
      this.idle(p.sprite, 650, () => { // anak celingukan mencari orang tuanya
        turn++;
        this.face(p, turn % 2 ? -1 : 1, turn % 4 < 2 ? 1 : -1);
      });
    });
    person.sprite.setScale(who === 'walker3_' ? 0.4 : 0.475);
    person.courier = true; // tidak ikut dibersihkan bersama pembeli
    return { person, sprite: person.sprite };
  },

  dash(person, at) {
    if (still || !person.sprite.active) return;
    const to = person.sprite.x > at.x + 50 ? at : { x: at.x + 120, y: at.y + 60 };
    this.move(person, [{ x: person.sprite.x, y: person.sprite.y }, to], 2.4, p => this.dash(p, at));
  },

  // Kejadian selesai: pelakunya berjalan pergi, bukan menghilang.
  dismissActor() {
    const actor = this.actor;
    this.actor = null;
    if (!actor?.sprite.active) return;
    const { sprite, person } = actor, way = [iso(11, 10.5), iso(11, ROAD[0] - 0.4), iso(18, ROAD[0] - 0.4)];
    this.tweens.killTweensOf(sprite);
    if (person) {
      sprite.idleTimer?.remove(); // jangan menoleh-noleh sambil berjalan pergi
      this.move(person, [{ x: sprite.x, y: sprite.y }, ...way], 1.4, p => this.leave(p));
    } else this.tweens.chain({ targets: sprite.setFlipX(false), tweens: way.map(p => ({ x: p.x, y: p.y, duration: 700, onUpdate: () => sprite.setDepth(sprite.y) })), onComplete: () => sprite.destroy() });
  },
};
