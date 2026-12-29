// Lapangan Acara: panggung yang dibangun bertahap, tukang, penonton, dan arus bubaran ke pasar.
// Hanya tampilan; jadwal, tahap, dan jumlah penontonnya dari src/rules/lapangan.js.
import * as Phaser from 'phaser';
import { corners, iso, still } from './iso.js';
import { BH, BLOCK_AT, FIELD, ROAD } from './layout.js';
import { CAR_FRAME, INCOME_FRAME, LANDMARK_FRAME } from './tier-frames.js';
import { OPEN } from '../rules/constants.js';
import { SHOW, audience, inWork, supportOf, venue, venueStage } from '../rules/lapangan.js';
import { gatesAt } from '../rules/places.js';
import { ui } from '../ui/core.js';

const at = (x, y) => iso(FIELD.c + x, FIELD.r + y);
const STAGE = [4.6, 4.6], WALK = ROAD[1] + 1.5;
const EXIT = FIELD.c + 11, CROSS = -14.5; // pintu lapangan, dan kolom tempat menyeberang ke sisi utara
const NEAR = 30; // komplek yang lebih jauh dari ini didatangi dari trotoar terdekat, supaya jalannya tidak terlalu lama
const LIVE = ['dangdut', 'agustus', 'tahunbaru']; // acara dengan pemain musik di panggung

// Jalur dari lapangan sampai trotoar sisi lane, tepat sebelum pintu komplek di kolom gate.
export function fromField(gate, lane) {
  if (gate - EXIT > NEAR) return null;
  return [[EXIT, FIELD.r + 2], [EXIT, WALK], ...(lane < ROAD[0] ? [[CROSS, WALK], [CROSS, lane]] : [])].map(([c, r]) => iso(c, r));
}

// Tempat berdiri penonton ke-k: berbaris melengkung menghadap panggung.
function standing(k) {
  const row = Math.floor(k / 7), across = ((k % 7) - 3) * 0.95 + (row % 2) * 0.45, away = 4 + row * 0.95 + Math.abs(across) * -0.08;
  return at(STAGE[0] + (away + across) * Math.SQRT1_2, STAGE[1] + (away - across) * Math.SQRT1_2);
}

export const fieldMethods = {
  // Bagian tanda tangan peta: isi lapangan digambar ulang hanya kalau salah satunya berubah.
  fieldKey(s) {
    const v = venue(s.day, s.time);
    return v && [v.event.id, v.phase, venueStage(v), inWork(s.time), s.time >= SHOW.start && s.time < SHOW.end, supportOf(s)];
  },

  drawField(s, add) {
    const v = venue(s.day, s.time), floor = add(this.add.graphics().setDepth(-80000));
    floor.fillStyle(0xe6d3a3).fillPoints(corners(FIELD), true).lineStyle(4, 0xfff1d6).strokePoints(corners(FIELD), true);
    const rnd = new Phaser.Math.RandomDataGenerator(['lapangan']);
    for (let n = 0; n < 130; n++) { // rumput yang terinjak
      const p = at(rnd.realInRange(0.6, FIELD.w - 0.6), rnd.realInRange(0.6, FIELD.h - 0.6)), w = rnd.between(16, 54);
      floor.fillStyle(rnd.pick([this.look.grass[0], 0xd2b983, 0xf2e3bb]), 0.35).fillEllipse(p.x, p.y, w, w * 0.5);
    }
    const lamp = (x, y) => {
      const p = at(x, y);
      add(this.art(p.x, p.y, 'post').setDepth(p.y), this.art(p.x, p.y - 32, 'lantern1').setDepth(p.y + 1));
      this.pool(this.stallLights, p.x, p.y, 70, 42, 0xffb45a, 0.5);
      this.halo(p.x, p.y - 30, 34, 0xffb050, 0.3, add);
    };
    for (let x = 0; x <= FIELD.w; x += 3.5) { if (x !== 10.5) lamp(x, 0); lamp(x, FIELD.h); }
    for (let y = 3.25; y < FIELD.h; y += 3.25) { lamp(0, y); lamp(FIELD.w, y); }
    const sign = at(FIELD.w / 2, FIELD.h), text = !v ? '' : v.phase === 'acara' ? `\n${v.event.name}` : v.phase === 'bongkar' ? '\nSedang dibongkar' : `\n${v.event.name}, ${v.ahead} hari lagi`;
    add(this.label(sign.x, sign.y + 16, `Lapangan Acara${text}`, '#3a2a10', '#ffd35c', 13));
    if (!v) return;

    const stage = venueStage(v), p = at(...STAGE), ready = stage === 3, working = v.phase !== 'acara' && inWork(s.time);
    if (stage) add(this.plate(p.x, p.y, `acara_${ready ? v.event.id : `rangka${stage}`}`, LANDMARK_FRAME).setDepth(p.y));
    const put = (x, y, name, frame) => { const q = at(x, y); return add(this.plate(q.x, q.y, name, frame).setDepth(q.y)); };
    if (!ready) put(9.6, 2.6, 'acara_bahan', INCOME_FRAME);
    if (!ready && working && stage < 2) put(12, 5.4, 'acara_truk', CAR_FRAME);
    if (stage >= 2) put(2.4, 11, 'acara_tenda', INCOME_FRAME);
    if (working) this.fieldCrew(add);
    if (v.phase === 'bongkar') for (let n = 0; n < 9; n++) {
      const q = at(rnd.realInRange(4, 12), rnd.realInRange(5, 12));
      this.stain(floor, rnd, q.x, q.y, 16);
    }
    const helped = supportOf(s);
    if (helped === 'sponsor' && stage >= 2) add(this.label(p.x, p.y + 12, 'Disponsori Juragan', '#8a1f1a', '#ffe9a8', 12));
    if (helped === 'spanduk') for (let c = CROSS; c < 1; c += 3) {
      const q = iso(c, ROAD[1] + 2.3);
      this.sway(add(this.art(q.x, q.y, 'umbul').setDepth(q.y)), 4, 1500);
    }
    if (v.phase === 'acara') this.fieldShow(v, p, add, s.time >= SHOW.start && s.time < SHOW.end);
  },

  // Tukang panggung: memaku sambil berdebu.
  fieldCrew(add) {
    [[8, 4.6], [6.4, 7.4], [3.4, 8.2]].forEach(([x, y], n) => {
      const p = at(x, y), sprite = add(this.art(p.x, p.y, 'cast_teknisi_up_4', 0.95).setDepth(p.y).setFlipX(n === 0));
      this.idle(sprite, 620 + n * 170, () => {
        this.tweens.add({ targets: sprite, angle: sprite.flipX ? -9 : 9, duration: 110, yoyo: true });
        if (Math.random() < 0.4) this.dust({ sprite }, this.time.now);
      });
    });
  },

  // Malam acara: panggung terang, lampu sorot menyapu, dan musik selama acara utama.
  fieldShow(v, p, add, playing) {
    this.pool(this.stallLights, p.x, p.y - 60, 260, 170, 0xffd9a0, 0.9);
    this.pool(this.stallLights, p.x, p.y + 90, 240, 120, 0xffb45a, 0.7);
    [[-90, 0xff8fd0], [90, 0x6fd8ff]].forEach(([dx, color], n) => {
      const beam = this.halo(p.x + dx, p.y + 40, 190, color, playing ? 0.32 : 0.16, add);
      if (playing && !still) this.tweens.add({ targets: beam, x: p.x - dx, duration: 1900 + n * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    if (!playing) return;
    const props = [];
    this.notes({ x: p.x, y: p.y - 60 }, { props });
    add(...props);
    if (LIVE.includes(v.event.id)) [-42, 38].forEach((dx, n) => {
      const singer = add(this.art(p.x + dx, p.y - 16, 'cast_pengamen_4', 0.95).setDepth(p.y + 1));
      if (!still) this.tweens.add({ targets: singer, angle: n ? 5 : -5, duration: 340 + n * 50, yoyo: true, repeat: -1 });
    });
  },

  // Penonton datang satu per satu, menonton, lalu bubar ke pasar. Dipanggil tiap sync.
  syncAudience(s) {
    const want = Math.round(audience(s.day, s.time) * (this.scale.width <= 900 ? 14 : 27)), first = !this.crowd;
    this.crowd ??= [];
    if (s.time < OPEN || (!want && venue(s.day)?.phase !== 'acara')) return this.clearAudience();
    // Peta baru dimuat di tengah acara (atau gerak dikurangi): penonton langsung di tempatnya.
    const instant = first || still;
    while (instant && this.crowd.length < want) this.joinCrowd(true);
    if (this.crowd.length < want) this.joinCrowd(false);
    else if (this.crowd.length > want) this.leaveCrowd();
  },

  joinCrowd(instant) {
    const used = new Set(this.crowd.map(m => m.k));
    let k = 0;
    while (used.has(k)) k++;
    const to = standing(k), member = { k, here: instant }, west = Math.random() < 0.5;
    const path = instant ? [to, to] : [iso(west ? FIELD.c - 3 : CROSS + 2, WALK), iso(EXIT, WALK), iso(EXIT, FIELD.r + 2), to];
    this.crowd.push(member);
    member.person = this.walker(path, instant ? 1 : 1.3 * Math.sqrt(ui.speed || 1), person => {
      // Yang menonton tidak ikut hitungan pejalan: tidak perlu saling menghindar.
      this.people.splice(this.people.indexOf(person), 1);
      const { sprite, origin } = person;
      sprite.setDisplayOrigin(...origin);
      member.here = true;
      this.face(person, k % 2 ? 1 : -1, -1);
      this.idle(sprite, 700 + (k % 6) * 130, () => {
        const v = venue(ui.state.day, ui.state.time);
        if (v?.phase === 'acara' && ui.state.time >= SHOW.start) this.tweens.add({ targets: sprite, y: to.y - 6, duration: 130, yoyo: true, ease: 'Quad.easeOut' });
      });
    });
    member.person.courier = true; // tidak ikut dibersihkan bersama pembeli
  },

  leaveCrowd() {
    const n = this.crowd.findIndex(m => m.here && !m.person.moving);
    if (n < 0) return;
    const [{ person, k }] = this.crowd.splice(n, 1), { sprite } = person;
    sprite.idleTimer?.remove();
    this.tweens.killTweensOf(sprite);
    const spot = standing(k);
    sprite.setPosition(spot.x, spot.y);
    if (still) return void sprite.destroy();
    this.people.push(person);
    // Dua dari tiga mampir ke komplek pertama, sisanya pulang ke barat.
    const gate = BLOCK_AT[0].c + gatesAt(0).in, lane = ROAD[0] - 0.5;
    const path = k % 3 ? [...fromField(gate, lane), iso(gate, lane), iso(gate, BH - 1.5)] : [iso(EXIT, FIELD.r + 2), iso(EXIT, WALK), iso(FIELD.c - 3, WALK)];
    this.move(person, [spot, ...path], 1.2 * Math.sqrt(ui.speed || 1), p => this.leave(p));
  },

  clearAudience() {
    this.crowd.splice(0).forEach(({ person }) => {
      const n = this.people.indexOf(person);
      if (n >= 0) this.people.splice(n, 1);
      this.tweens.killTweensOf(person.sprite);
      person.sprite.destroy();
    });
  },
};
