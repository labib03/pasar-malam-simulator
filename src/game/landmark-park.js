// Komplek Ikon Dunia: satu pelataran khusus untuk bangunan besar kota ini dan semua miniatur.
import { corners, iso } from './iso.js';
import { ICON_PARK } from './layout.js';
import { INCOME_FRAME, LANDMARK_FRAME } from './tier-frames.js';
import { LANDMARKS, LANDMARK_RANK } from '../rules/landmarks.js';

export const landmarkMethods = {
  drawLandmarks(s, add) {
    if (s.rank < LANDMARK_RANK) return;
    const { c, r, w, h } = ICON_PARK;
    const at = (x, y) => iso(c + x, r + y);
    add(this.add.graphics().setDepth(-80000)).fillStyle(0xeee2d0) // di bawah benda ber-y negatif
      .fillPoints(corners(ICON_PARK), true)
      .lineStyle(4, 0xc4302b).strokePoints(corners(ICON_PARK), true);
    // Tiang lampion di keliling pelataran.
    const lamp = (x, y) => {
      const p = at(x, y);
      add(this.art(p.x, p.y, 'post').setDepth(p.y), this.art(p.x, p.y - 32, 'lantern0').setDepth(p.y + 1));
      this.halo(p.x, p.y - 30, 34, 0xffb050, 0.3, add);
    };
    for (let x = 0; x <= w; x += 4.5) { lamp(x, 0); lamp(x, h); }
    for (let y = 4; y < h; y += 4.5) { lamp(0, y); lamp(w, y); }
    const entrance = at(w / 2, h);
    add(this.label(entrance.x, entrance.y + 14, 'Komplek Ikon Dunia', '#3a2a10', '#ffd35c', 13));

    // Bangunan besar di belakang, miniatur berderet di depannya.
    const icon = LANDMARKS[s.city];
    if (s.megah.includes(icon.id)) {
      const p = at(6, 4);
      add(this.plate(p.x, p.y, `ikon_${icon.id}`, LANDMARK_FRAME).setDepth(p.y), this.label(p.x, p.y + 45, icon.name, '#3a2a10', '#ffd35c', 13));
      this.halo(p.x, p.y - 110, 170, 0xffb050, 0.22, add);
    }
    LANDMARKS.filter(m => s.ikon.includes(m.id)).forEach((m, n) => {
      const p = at(1.6 + n * 2.45, h - 2);
      add(this.plate(p.x, p.y, `ikon_${m.id}_mini`, INCOME_FRAME).setDepth(p.y));
      this.halo(p.x, p.y - 25, 45, 0xffb050, 0.25, add);
    });
  },
};
