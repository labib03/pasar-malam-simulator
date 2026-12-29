// Adegan dengan pelaku: penjual datang saat pasar dibuka, kejadian malam, dan petugas yang menanggapinya.
// Hanya tampilan; hasil dan uangnya tetap dihitung di src/rules/.
import { KHAS } from '../rules/khas.js';
import { iso, still } from './iso.js';
import { BH, ROAD } from './layout.js';
import { routesFor } from './routes.js';
import { GOODS, isRide } from '../rules/constants.js';
import { INCIDENTS } from '../rules/incidents.js';
import { ui } from '../ui/core.js';

// Urutan baris di src/assets/cast.png (lihat CAST di art/clay/scene.js).
export const CAST = ['jual0', 'jual1', 'jual2', 'jual3', 'pengamen', 'kreator', 'turis', 'hajatan', 'medis', 'teknisi', 'damkar', 'maling', 'satpam', 'bersih', 'manajer', 'badut', 'minum'];
export const CAST_FRAME = [64, 100, 32, 94];

// Di lorong depan blok pertama, tidak tertutup gapura; dan jalur masuknya dari trotoar.
export const SPOT = [9, BH - 0.5], ENTRY = [[14, ROAD[0] - 0.4], [11, ROAD[0] - 0.4], [11, BH - 0.5]];
const at = ([c, r]) => iso(c, r);
const shift = (p, dx, dy) => ({ x: p.x + dx, y: p.y + dy });

// Petugas yang datang untuk tiap pilihan.
const RESPONDER = {
  posko: 'medis', ojek: 'medis', damkar: 'damkar', apar: 'satpam', satpam: 'satpam', sewa: 'satpam', lapor: 'satpam',
  genset: 'teknisi', teknisi: 'teknisi', tangki: 'teknisi', alat: 'satpam',
};

const LABELS = {
  rombongan: '★  Rombongan wisata', kreator: '★  Pembuat video', pengamen: '♪  Pengamen', borongan: '★  Pesanan borongan',
  anak: '?  Anak terpisah', copet: '!  Copet', preman: '!  Preman', razia: '!  Razia izin', warga: '!  Warga protes',
  pingsan: '!  Ada yang pingsan', air: '!  Air mati', macet: '!  Wahana macet', palsu: '!  Uang palsu',
  kebakaran: '!  Kebakaran', korsleting: '⚡ Kabel panas', antrean: '!  Antrean mengular',
};
const GOOD = ['rombongan', 'kreator', 'pengamen', 'borongan'];
const CHANCES = Object.values(KHAS).map(city => city.chance[0]);
for (const { chance, trouble } of Object.values(KHAS)) {
  LABELS[chance[0]] = `★  ${chance[1]}`;
  LABELS[trouble[0]] = `!  ${trouble[1]}`;
  GOOD.push(chance[0]);
}
// Wajah di atas label, supaya pelakunya tetap dikenali walau tertutup wahana.
const FACES = {
  rombongan: 'cast_turis_4', kreator: 'cast_kreator_4', pengamen: 'cast_pengamen_4', borongan: 'cast_hajatan_4', copet: 'cast_maling_4',
  preman: 'npc_preman', razia: 'npc_satpol', warga: 'npc_warga', anak: 'walker3_4', pingsan: 'walker4_4', palsu: 'walker7_4',
};

export const sceneMethods = {
  // Pelaku adegan: tidak ikut dibersihkan bersama pembeli.
  actor(frames, path, speed = 1.8, done = () => {}) {
    const person = this.walk(frames, still ? [path.at(-1), path.at(-1)] : path, speed, done);
    person.courier = true;
    return person;
  },

  // ---------- penjual datang ----------
  // Semua yang berada di lapak didaftarkan; disembunyikan selama penjualnya masih di jalan.
  join(plot, ...objects) {
    if (!this.stallCrew.has(plot)) this.stallCrew.set(plot, []);
    this.stallCrew.get(plot).push(...objects);
    if (this.arriving.has(plot)) objects.forEach(o => o.setVisible(false));
  },

  callSellers(s) {
    s.stalls.forEach((st, i) => {
      if (!st || st.work || GOODS[st.type].facility || this.arriving.has(i)) return;
      this.arriving.add(i);
      const route = routesFor(s, i, 1), [gate, lane] = route.enter[0];
      const path = [iso(gate - 5 - (i % 3), lane), ...route.enter.map(at)];
      this.time.delayedCall(220 * (this.arriving.size - 1), () => this.actor(`cast_jual${i % 4}_`, path, 1.7, person => {
        this.leave(person);
        this.arriving.delete(i);
        // Lapak terisi setelah penjualnya sampai: penjual, pembantu, dan karyawan muncul bersamaan.
        this.stallCrew.get(i)?.filter(o => o.active).forEach(o => this.tweens.add({ targets: o.setVisible(true), alpha: { from: 0, to: 1 }, duration: 220 }));
      }));
    });
  },

  // ---------- kejadian ----------
  // Tempat di depan lapak (lewat jalur pengunjung), atau lorong depan blok pertama.
  way(plot, slot = 0) {
    if (plot === undefined || plot < 0 || !ui.state.stalls[plot]) return ENTRY.concat([SPOT]).map(at);
    return routesFor(ui.state, plot, slot).enter.map(at);
  },

  incidentFx(incident) {
    if ((incident?.type ?? null) === (this.incidentType ?? null)) return;
    this.dismissScene();
    this.incidentType = incident?.type ?? null;
    const type = this.incidentType, label = LABELS[type];
    if (!label) return;
    const s = ui.state, scene = this.cast = { people: [], props: [] };
    const find = test => s.stalls.findIndex(st => st && !st.work && test(st));
    const choice = INCIDENTS[type].options(s)[0];
    const plot = { kreator: choice.hot, borongan: choice.order?.plot, macet: choice.fix, air: find(st => ['toilet', 'wastafel'].includes(st.type)),
      kebakaran: find(st => GOODS[st.type].fire), palsu: find(st => GOODS[st.type].food) }[type];
    const path = this.way(plot), end = path.at(-1);
    scene.end = end;
    scene.way = path;
    this.watch(end);
    const add = (frames, dx = 0, dy = 0, speed, done, wait = 0) => {
      const go = () => this.cast === scene && scene.people.push(this.actor(frames, [...path.slice(0, -1), shift(end, dx, dy)], speed, done));
      if (wait && !still) this.time.delayedCall(wait, go);
      else go();
    };
    // Orang yang berdiri sambil menoleh-noleh.
    const look = (every, up) => p => {
      let turn = 0;
      this.idle(p.sprite, every, () => this.face(p, ++turn % 2 ? -1 : 1, up ?? (turn % 4 < 2 ? 1 : -1)));
    };

    const mark = this.label(end.x, end.y - 96, label, '#ffffff', GOOD.includes(type) ? '#2f7d4a' : '#c4402f', 15);
    scene.props.push(mark);
    if (FACES[type]) scene.props.push(this.face_(end.x, end.y - 130, FACES[type], GOOD.includes(type) ? 0x2f7d4a : 0xc4402f));
    if (!still) this.tweens.add({ targets: mark, y: mark.y - 6, duration: 360, yoyo: true, repeat: -1 });

    if (type === 'rombongan') {
      [[0, 0], [-34, 14], [34, -14], [-12, -24], [18, 26]].forEach(([dx, dy], n) => add(n % 2 ? `walker${n}_` : 'cast_turis_', dx, dy, 1.1, look(900 + n * 130), n * 330));
    } else if (type === 'pengamen') {
      [-36, 0, 36].forEach((dx, n) => add('cast_pengamen_', dx, Math.abs(dx) / 3, 1.2, p => {
        this.face(p, 1, 1);
        if (!still) this.tweens.add({ targets: p.sprite, angle: n % 2 ? 6 : -6, duration: 320 + n * 40, yoyo: true, repeat: -1 });
      }, n * 260));
      this.notes(end, scene);
    } else if (type === 'kreator') {
      add('cast_kreator_', 0, 0, 1.3, p => {
        this.face(p, 1, -1);
        const flash = () => {
          const dot = this.add.circle(p.sprite.x + 14, p.sprite.y - 30, 9, 0xffffff, 0.95).setDepth(9460).setBlendMode('ADD');
          this.tweens.add({ targets: dot, alpha: 0, scale: 3, duration: 260, onComplete: () => dot.destroy() });
        };
        this.idle(p.sprite, 1100, flash);
      });
    } else if (type === 'borongan' || CHANCES.includes(type)) add('cast_hajatan_', 0, 0, 1.3, p => this.face(p, 1, -1));
    else if (type === 'pingsan') {
      add('walker4_', 0, 0, 3, p => p.sprite.setAngle(90).setPosition(p.sprite.x, p.sprite.y - 12));
      add('walker1_', -40, 8, 1.4, look(700), 400);
      add('walker6_', 40, -6, 1.4, look(850), 700);
    } else if (type === 'anak') {
      add('walker3_', 0, 0, 1.2, p => { p.sprite.setScale(0.4); look(650)(p); });
    } else if (type === 'copet') add('cast_maling_', 0, 0, 1.6, p => this.dash(p, end));
    else if (type === 'preman' || type === 'razia' || type === 'warga') {
      const who = { preman: 'npc_preman', razia: 'npc_satpol', warga: 'npc_warga' }[type];
      const sprite = this.art(path[0].x, path[0].y, who).setDepth(path[0].y);
      scene.props.push(sprite);
      this.tweens.chain({ targets: sprite, tweens: path.map(p => ({ x: p.x, y: p.y, duration: still ? 0 : 750, onUpdate: () => sprite.setFlipX(true).setDepth(sprite.y) })) });
      this.idle(sprite, 900, () => sprite.setFlipX(!sprite.flipX));
    } else if (type === 'kebakaran') {
      if (plot >= 0) {
        const flame = this.art(end.x, end.y - 62, 'api', 1.3).setDepth(9450);
        scene.props.push(flame);
        if (!still) this.tweens.add({ targets: flame, scaleX: 0.55, scaleY: 0.78, duration: 140, yoyo: true, repeat: -1 });
      }
      [-1, 1].forEach(side => add(side > 0 ? 'walker2_' : 'walker5_', side * 46, 14, 2.2, look(300)));
    } else if (type === 'air' || type === 'macet' || type === 'antrean') {
      [-30, 8, 40].forEach((dx, n) => add(`walker${n * 2 + 1}_`, dx, n * 7, 1.3, look(600 + n * 150, -1), n * 250));
    } else if (type === 'palsu') add('walker7_', 0, 0, 1.2, look(450));
  },

  // Potret bulat: lingkaran krem berisi kepala pelaku.
  face_(x, y, frame, ring) {
    const back = this.add.circle(0, 0, 23, 0xfff4da).setStrokeStyle(3, ring);
    const head = this.art(0, 0, frame).setOrigin(0.5, 0.47).setScale(0.56).setCrop(30, 58, 68, 68);
    const portrait = this.add.container(x, y, [back, head]).setDepth(9501);
    if (!still) this.tweens.add({ targets: portrait, scale: { from: 0.9, to: 1 }, alpha: { from: 0, to: 1 }, duration: 220, ease: 'Cubic.easeOut' });
    return portrait;
  },

  // Kamera bergeser ke tempat kejadian. Di layar sempit, kartu pilihan menutupi bagian atas, jadi adegan ditaruh lebih bawah.
  watch({ x, y }) {
    if (ui.placing) return;
    const cam = this.cameras.main, narrow = this.scale.width <= 900, time = still ? 0 : 600;
    let zoom = cam.zoom;
    // Batas peta dilonggarkan ke atas, kalau tidak kamera tertahan dan adegan tetap di balik kartu.
    const [left, top, width, height] = this.bounds;
    if (narrow) cam.setBounds(left, top - 400, width, height + 400);
    if (narrow && zoom < 0.75) { // terlalu jauh untuk digeser; perbesar sementara
      this.zoomBefore ??= zoom;
      zoom = 0.75;
      cam.zoomTo(zoom, time);
    }
    cam.pan(x, y - 40 - (narrow ? (this.scale.height * 0.22) / zoom : 0), time, 'Sine.easeInOut');
  },

  notes(where, scene) {
    if (still) return;
    ['♪', '♫'].forEach((note, n) => {
      const float = this.label(where.x - 30 + n * 60, where.y - 64, note, '#fff1d0', undefined, 22).setBackgroundColor(null).setStroke('#0e1030', 4);
      scene.props.push(float);
      this.tweens.add({ targets: float, y: float.y - 36, alpha: 0, duration: 1300, delay: n * 550, repeat: -1 });
    });
  },

  dash(person, home) {
    if (still || !person.sprite.active) return;
    const to = person.sprite.x > home.x + 50 ? home : { x: home.x + 120, y: home.y + 60 };
    this.move(person, [{ x: person.sprite.x, y: person.sprite.y }, to], 2.4, p => this.dash(p, home));
  },

  // Pemain sudah memilih: petugas datang (kalau pilihannya memanggil orang), lalu semua pergi.
  answer(type, id, arrived = false) {
    const scene = this.cast;
    if (!scene || this.incidentType !== type) return;
    this.cast = null;
    this.incidentType = null;
    // Yang pingsan diangkut medis (patrol.js): hilang dari adegan, bukan berjalan pergi.
    this.patient = arrived && type === 'pingsan';
    if (this.patient) {
      scene.people.forEach(p => this.leave(p));
      scene.people = [];
    }
    // Petugas pos yang sudah di jalan tampil sendiri (patrol.js), jadi tidak dikirim orang kedua.
    const coming = ['satpam', 'posko', 'ojek'].includes(id) && [...(this.patrols?.values() ?? [])].some(o => o.duty);
    const who = coming ? null : RESPONDER[id] ?? (type === 'anak' && id !== 'tunggu' ? 'parent' : type === 'rombongan' && id === 'sewa' ? 'parent' : null);
    // Hiburan yang diterima tetap tampil sebentar.
    if (type === 'pengamen' && id !== 'tolak') return void this.time.delayedCall(7000, () => this.clearScene(scene));
    if (!who || still) return this.clearScene(scene);
    const path = scene.way.slice(0, -1).concat([shift(scene.end, 30, 14)]);
    const helper = this.actor(who === 'parent' ? 'walker1_' : `cast_${who}_`, path, 1.9, p => this.time.delayedCall(1400, () => {
      scene.people.push(p);
      this.clearScene(scene);
    }));
    this.pop(helper.sprite.x, helper.sprite.y - 60, 'Datang!', '#b9ffb0');
  },

  // Kejadian selesai tanpa jawaban, atau diganti kejadian lain.
  dismissScene() {
    const scene = this.cast;
    this.cast = null;
    if (scene) this.clearScene(scene);
  },

  // Pelaku berjalan pergi, bukan menghilang.
  clearScene({ people, props, way }) {
    if (!this.cast) {
      if (this.zoomBefore) this.cameras.main.zoomTo(this.zoomBefore, still ? 0 : 600);
      this.zoomBefore = undefined;
      this.cameras.main.setBounds(...this.bounds);
    }
    props.forEach(o => {
      this.tweens.killTweensOf(o);
      o.idleTimer?.remove();
      o.destroy();
    });
    props.length = 0;
    if (!people.length) return;
    const exit = way.slice(0, -1).reverse(), edge = iso(8, 0); // pulang lewat jalan datangnya, lalu menyusuri trotoar
    exit.push(shift(exit.at(-1), edge.x, edge.y));
    people.splice(0).forEach(p => {
      if (!p.sprite.active) return;
      this.tweens.killTweensOf(p.sprite);
      p.sprite.idleTimer?.remove(); // jangan menoleh-noleh sambil berjalan pergi
      p.sprite.setAngle(0);
      if (still) return this.leave(p);
      this.move(p, [{ x: p.sprite.x, y: p.sprite.y }, ...exit], 1.7, done => this.leave(done));
    });
  },
};
