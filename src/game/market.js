// Pasar induk: tempat belanja bahan.
import * as Phaser from 'phaser';
import { Base, pose } from './base.js';
import { crewMethods } from './crew.js';
import { center, iso, still } from './iso.js';
import { lightAt } from './layout.js';
import { VENDORS } from '../rules/constants.js';
import { ui } from '../ui/core.js';

// ---------- pasar induk: tempat belanja bahan ----------
export const KIOSK_AT = [{ c: 2, r: 2 }, { c: 8, r: 2 }, { c: 14, r: 2 }, { c: 2, r: 9 }, { c: 9, r: 9 }];

export class Market extends Base {
  constructor() {
    super('pasar');
  }

  create() {
    this.setup();
    this.paintGround('paving', [-640, -60, 1400, 660], [0, 20, 0, 16], (c, r, odd) => [0xf6dcc0, 0xfae6d0, 0xf2d4b6][(c * 5 + r * 7) % 3]);
    for (let n = 0; n < 11; n++) {
      [iso(n * 2 - 1, -1.5), iso(-1.5, n * 1.6)].forEach(p => this.art(p.x, p.y, n % 4 ? 'tree' + (n % 2) : 'house' + (n % 3)).setDepth(p.y));
    }
    this.kiosks = KIOSK_AT.map((k, n) => {
      const p = center({ ...k, w: 3, h: 3 });
      this.art(p.x, p.y, `vendor${n}`).setDepth(p.y);
      const seller = this.seller(p.x, p.y - 31, (n + 1) % 4).setDepth(p.y + 1);
      this.art(p.x, p.y, `vendor${n}_front`).setDepth(p.y + 2);
      this.label(p.x, p.y - 138, VENDORS[n]);
      if (!still) this.tweens.add({ targets: seller, y: seller.y - 2, duration: 520 + n * 80, yoyo: true, repeat: -1 });
      return { p, seller, n };
    });
    const start = iso(14, 13);
    this.player = this.art(start.x, start.y, 'rider', 0.9).setDepth(start.y);
    this.youLabel = this.label(start.x, start.y - 100, 'Kamu', '#3a2a10', '#ffd35c');
    this.cameras.main.setZoom(Phaser.Math.Clamp(Math.min(this.scale.width / 1000, this.scale.height / 620), 0.45, 1.3));
    this.cameras.main.centerOn(40, 250);
    this.time.addEvent({ delay: 900, loop: true, callback: () => this.shopper() });
    ui.market = this;
    ui.sync();
  }

  shopper() {
    if (still || this.people.length > 14) return;
    const k = KIOSK_AT[Phaser.Math.Between(0, KIOSK_AT.length - 1)], front = iso(k.c + Math.random() * 3, k.r + 3.6);
    this.walker([iso(19, k.r + 5), iso(k.c + 4, k.r + 4.2), front], 1, person => {
      this.time.delayedCall(1200, () => this.walker([front, iso(-1, k.r + 5)], 1, p => this.leave(p)) && this.leave(person));
    });
  }

  tap(x, y) {
    const kiosk = this.kiosks.find(k => Math.abs(x - k.p.x) < 80 && y > k.p.y - 140 && y < k.p.y + 50);
    if (!kiosk) return ui.select(null);
    const to = { x: kiosk.p.x + 40, y: kiosk.p.y + 66 };
    this.tweens.killTweensOf(this.player);
    pose(this.player, to.y < this.player.y ? 'rider_up' : 'rider').setFlipX(to.x < this.player.x);
    this.tweens.add({
      targets: this.player, x: to.x, y: to.y, duration: still ? 0 : Phaser.Math.Distance.Between(this.player.x, this.player.y, to.x, to.y) * 2.4,
      onUpdate: () => { this.player.setDepth(this.player.y); this.youLabel.setPosition(this.player.x, this.player.y - 100); },
      onComplete: () => ui.select({ kind: 'vendor', id: kiosk.n }),
    });
  }

  sync(s) {
    const light = lightAt(s.time);
    this.overlay.setFillStyle(light.color, light.alpha);
  }

  update(time) {
    this.animatePeople(time);
  }
}

Object.assign(Market.prototype, crewMethods);
