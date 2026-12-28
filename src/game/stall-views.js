// Gambar lapak, wahana, fasilitas, dan proyek.
import { pose } from './base.js';
import * as Phaser from 'phaser';
import { center, iso, still } from './iso.js';
import { plotRect } from './layout.js';
import { DELUXE_LEVEL, GOODS } from '../rules/constants.js';
import { INCOME_FRAME, tierFrame, tierOf } from './tier-frames.js';
import { ui } from '../ui/core.js';
import { stallName } from '../rules/stalls.js';
import { FRAMES } from '../assets/frames.js';

// Tempat penjual tampak punggung (arah 2; arah 3 cerminnya). Kolam pancing lebar, jadi lebih jauh.
const BACK_SELLER = { pancing: [56, 11] };

export const stallViewsMethods = {
  // Lantai, tiang, dan atap tambahan sesuai level, di belakang dan di depan lapak.
  tier(st, i, p, add) {
    const stage = tierOf(st.level), g = GOODS[st.type], n = g.size;
    if (stage === 1) return;
    const kind = g.facility ? 'fac' : g.size === 4 ? 'ride' : g.food ? 'food' : 'fun';
    const size = kind === 'ride' ? 4 : Math.min(3, Math.max(2, g.size));
    add(this.plate(p.x, p.y, `tier${stage}_${kind}${size}`, tierFrame(size)).setDepth(p.y - 1));
    add(this.plate(p.x, p.y, `tier${stage}_${kind}${size}_front`, tierFrame(size)).setDepth(p.y + 6));
  },

  // Bangunan pemasukan punya gambar sendiri di luar lembar aset.
  building(x, y, type, dir) {
    if (dir) return this.plate(x, y, `${type}_d${dir}`, FRAMES[type]?.slice(2, 6) ?? INCOME_FRAME);
    return GOODS[type].income || GOODS[type].plate ? this.plate(x, y, type, INCOME_FRAME) : this.art(x, y, type);
  },

  stallView(s, st, i, p, open, add) {
    if (st.work) return this.siteView(st, i, p, add);
    this.tier(st, i, p, add);
    if (GOODS[st.type].facility) return this.facilityView(st, i, p, open, add);
    const type = st.type, ride = GOODS[type].size === 4, stocked = !!s.stock[GOODS[type].item], sealed = ride && st.kondisi <= 0;
    const view = { i, type, p, open: open && stocked && !sealed, parts: [] };
    this.stallViews.push(view);
    if (view.open) this.stallLight(type, p, add);
    const busy = () => !!this.queues.get(i)?.some(e => e.arrived);
    const seller = (x, y, depth) => {
      if (!open) return;
      view.seller = add(this.seller(x, y, i % 4, busy).setDepth(depth));
      if (!still) this.tweens.add({ targets: view.seller, y: y - 2, duration: 500 + (i % 4) * 90, yoyo: true, repeat: -1 });
      this.join(i, view.seller);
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
      add(this.building(p.x, p.y, type, st.dir).setDepth(p.y));
      if (st.dir > 1) {
        // Muka menjauhi kamera: penjual utuh, tampak punggung, di sisi dekat gerobak.
        const [dx, dy] = BACK_SELLER[type] ?? [37, 2];
        if (open) this.join(i, add(this.art(p.x + (st.dir === 2 ? -dx : dx), p.y + dy, `cast_jual${i % 4}_up_4`).setFlipX(st.dir === 3).setDepth(p.y + 3)));
      } else {
        seller(p.x, p.y - 31, p.y + 1);
        if (st.dir) {
          view.seller?.setFlipX(true);
          add(this.plate(p.x, p.y, `${type}_d1_front`, FRAMES[type].slice(2, 6)).setDepth(p.y + 2));
        } else add(this.art(p.x, p.y, `${type}_front`).setDepth(p.y + 2));
      }
      const flip = st.dir % 2 ? -1 : 1;
      if (type === 'mainan') this.sway(add(this.art(p.x + 54 * flip, p.y - 16, 'balloons').setDepth(p.y + 3)), 5, 1500);
      if (view.open && !still && ['cilok', 'nasgor'].includes(type)) {
        [0, 1, 2].forEach(n => {
          // Uap mengikuti pancinya di tiap arah muka.
          const puff = add(this.add.circle(p.x + [-20, 20, 16, -16][st.dir ?? 0] - n * 4, p.y - 48, 5, 0xffffff, 0.7).setDepth(p.y + 3));
          this.tweens.add({ targets: puff, y: p.y - 92, x: puff.x + 8, scale: 2.2, alpha: 0, duration: 1600, delay: n * 520, repeat: -1 });
        });
      }
    }
    this.spin(view, 0);
    if (st.level >= 2 && tierOf(st.level) === 1) {
      const reach = GOODS[type].size * 24;
      [-1, 1].forEach(side => {
        this.sway(add(this.art(p.x + side * reach, p.y - 62, `lantern${side > 0 ? 1 : 0}`, 1.3).setDepth(p.y + 4)), 8, 1400 + side * 150);
        add(this.add.rectangle(p.x + side * reach, p.y - 64, 3, 66, 0x8a5a3c).setOrigin(0.5, 0).setDepth(p.y - 1));
      });
    }
    if (st.level >= DELUXE_LEVEL) {
      if (open && !ride) this.join(i, add(this.seller(p.x + GOODS[type].size * (st.dir % 2 ? -17 : 17), p.y - 4, (i + 2) % 4, busy).setDepth(p.y + 4)));
      add(this.label(p.x, p.y + GOODS[type].size * 13 + 8, stallName(st), '#3a2a10', '#ffd35c', 12));
    }
    const top = { bianglala: 252, komidi: 176, korakora: 190, hantu: 188 }[type] ?? (GOODS[type].size === 3 ? 134 : 122);
    const trouble = sealed ? 'disegel' : !stocked ? 'stok habis' : GOODS[type].food && st.kondisi < 45 ? 'kotor' : ride && st.kondisi < 40 ? 'perlu servis' : '';
    const tag = add(this.label(p.x + 9, p.y - top, trouble || (st.level > 3 ? `Lv ${st.level}` : '★'.repeat(st.level)), trouble ? '#ffffff' : '#8a4b00', trouble ? '#c4402f' : '#fff1d0'));
    add(this.art(tag.x - tag.width / 2 - 8, tag.y, `icon_${GOODS[type].item}`, 0.62).setDepth(9501));
  },

  // Lapak yang buka paling terang; wahana berlampu warna-warni.
  stallLight(type, p, add) {
    const n = GOODS[type].size;
    this.pool(this.stallLights, p.x, p.y - 26, n * 46 + 40, n * 30 + 36, 0xffdca0, 0.85);
    this.halo(p.x, p.y - 46, n * 30 + 40, 0xffb050, 0.07, add);
    if (n < 4) return;
    [[-95, -60, 0xff5a7a], [95, -60, 0x5ac8ff], [-55, -170, 0xffd35c], [55, -170, 0x8dff9a]]
      .forEach(([dx, dy, color]) => this.halo(p.x + dx, p.y + dy, 46, color, 0.32, add));
  },

  // Lokasi proyek: bangunan naik sedikit demi sedikit, ada perancah, tukang, dan debu.
  siteView(st, i, p, add) {
    const n = GOODS[st.type].size, half = n * 24, top = 70 + n * 14;
    const image = add(this.building(p.x, p.y, st.type, st.dir).setDepth(p.y));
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
        onYoyo: () => worker.active && pose(worker, `worker${(hit ^= 1)}`),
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
  },

  progress({ image, bar, text }, st) {
    if (!st?.work) return;
    const p = Phaser.Math.Clamp(1 - st.work / st.total, 0, 1);
    const { realWidth: w, realHeight: h } = image.frame, shown = 0.18 + 0.82 * p;
    image.setCrop(0, h * (1 - shown), w, h * shown);
    bar.width = 86 * p;
    text.setText(`${st.next ? 'Meningkatkan' : st.pindah ? 'Memindahkan' : 'Membangun'} ${st.work} mnt`);
  },

  // Serpihan warna-warni saat pekerjaan selesai.
  celebrate(plot, message) {
    const st = ui.state.stalls[plot];
    if (!st) return;
    const p = center(plotRect(plot, st));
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
  },

  facilityView({ type, dir = 0 }, i, p, open, add) {
    this.stallViews.push({ i, type, p, open: false, parts: [] });
    add(this.building(p.x, p.y, type, dir).setDepth(p.y));
    if (open) this.pool(this.stallLights, p.x, p.y - 24, GOODS[type].size * 40 + 40, GOODS[type].size * 26 + 32, 0xfff0d0, 0.75);
    if (type !== 'panggung' || !open) return;
    // Penyanyi dan penonton bergoyang di depan panggung. Kalau muka menjauh, penyanyi ada di balik tirai.
    const away = dir > 1, mirrored = dir === 1 || dir === 2;
    [-30, 0, 30].forEach((dx, n) => {
      const singer = add(this.art(p.x + dx, p.y + 6 + Math.abs(dx) / 4, `walker${(i + n * 3) % 8}_4`, 0.95).setDepth(away ? p.y - 0.5 : p.y + 2));
      let beat = n;
      this.idle(singer, 260 + n * 30, () => pose(singer, `walker${(i + n * 3) % 8}_${[1, 4, 3, 4][beat++ % 4]}`).setFlipX(beat % 8 < 4 && n !== 1));
      if (!still) this.tweens.add({ targets: singer, y: singer.y - 7, angle: n % 2 ? 7 : -7, duration: 300 + n * 40, yoyo: true, repeat: -1 });
    });
    const { c, r, w } = plotRect(i, ui.state.stalls[i]);
    [0, 1, 2, 3, 4].forEach(n => {
      const along = 0.5 + n * 0.55, out = 0.05 + (n % 2) * 0.4;
      const spot = iso(...[[c + along, r + w + out], [c + w + out, r + along], [c + along, r - out], [c - out, r + along]][dir]);
      const fan = add(this.art(spot.x, spot.y, `walker${(i + n * 5) % 8}_${away ? '' : 'up_'}4`, 0.9).setDepth(spot.y).setFlipX(mirrored));
      if (!still) this.tweens.add({ targets: fan, y: spot.y - 4, duration: 380 + n * 45, yoyo: true, repeat: -1 });
      this.idle(fan, 1500 + n * 370, () => fan.setFlipX(mirrored !== Math.random() < 0.3));
    });
    if (!still) ['♪', '♫'].forEach((note, n) => {
      const float = add(this.label(p.x - 40 + n * 80, p.y - 110, note, '#fff1d0', undefined, 22).setBackgroundColor(null));
      this.tweens.add({ targets: float, y: float.y - 34, alpha: 0, duration: 1400, delay: n * 600, repeat: -1 });
    });
  },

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
  },
};
