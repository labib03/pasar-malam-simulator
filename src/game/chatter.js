// Obrolan penjual dan pembeli: balon teks dengan celoteh pendek, serta deru kendaraan yang terlihat di layar.
// Hanya tampilan.
import { still } from './iso.js';
import { engine, voice } from '../audio.js';
import { GOODS } from '../rules/constants.js';
import { ui } from '../ui/core.js';

const LINES = {
  order: ['{n} satu, ya!', 'Bang, {n} dua!', 'Pesan {n}, dong.', 'Masih ada {n}?', 'Antre {n} dulu, ah.'],
  reply: ['Siap, ditunggu ya!', 'Ini dia, masih hangat!', 'Makasih, Kak!', 'Selamat menikmati!', 'Mampir lagi, ya!'],
  happy: ['Enak banget!', 'Wah, mantap!', 'Murah juga, ya.', 'Besok ke sini lagi.'],
  call: ['{n}, {n}! Mari, Kak!', 'Ayo dicoba {n}-nya!', '{n} enak, {n} murah!', 'Masih hangat, silakan!'],
};
// Wahana dan permainan tidak dimakan.
const PLAY = {
  order: ['Mau coba {n}!', 'Tiket {n} satu, ya!', 'Ayo naik {n}!', 'Aku dulu yang main!'],
  reply: ['Silakan, Kak!', 'Pegangan yang erat, ya!', 'Selamat bersenang-senang!', 'Makasih, Kak!'],
  happy: ['Seru banget!', 'Lagi, lagi!', 'Wah, asyik!', 'Besok main lagi.'],
  call: ['{n}! Mari dicoba!', 'Ayo, {n} seru!', 'Tiket {n} masih ada!'],
};
const MAX_BUBBLES = 3, LIFE_MS = 2200, CALL_MS = 3500;
const pick = list => list[Math.floor(Math.random() * list.length)];

export const chatterMethods = {
  // Balon di atas kepala; mengikuti sprite-nya sampai hilang.
  speak(sprite, kind, type, pitch) {
    this.bubbles ??= new Set();
    if (!sprite?.active || !sprite.visible || this.bubbles.size >= MAX_BUBBLES || [...this.bubbles].some(b => b.sprite === sprite)) return;
    const seen = this.cameras.main.worldView.contains(sprite.x, sprite.y);
    if (!seen) return;
    const text = this.add.text(0, 0, pick((GOODS[type]?.food ? LINES : PLAY)[kind]).replaceAll('{n}', GOODS[type]?.name ?? 'ini'), {
      fontFamily: '"Baloo 2", sans-serif', fontSize: '12px', fontStyle: '700', color: '#3a2a10', backgroundColor: '#fffaf0', padding: { x: 7, y: 2 },
    }).setOrigin(0.5, 1).setResolution(2).setDepth(9520);
    const bubble = { sprite, text, left: LIFE_MS, rise: sprite.displayHeight * sprite.originY + 4 };
    this.bubbles.add(bubble);
    text.setPosition(sprite.x, sprite.y - bubble.rise);
    if (!still) this.tweens.add({ targets: text, scale: { from: 0.9, to: 1 }, alpha: { from: 0, to: 1 }, duration: 160, ease: 'Cubic.easeOut' });
    voice(pitch);
  },

  chat(delta) {
    this.bubbles?.forEach(b => {
      b.left -= delta;
      if (b.left > 0 && b.sprite.active) return void b.text.setPosition(b.sprite.x, b.sprite.y - b.rise);
      b.text.destroy();
      this.bubbles.delete(b);
    });
    // Sesekali satu penjual menawarkan dagangannya selagi pasar buka.
    this.callIn = (this.callIn ?? CALL_MS) - delta * (ui.speed ? 1 : 0);
    if (this.callIn > 0) return;
    this.callIn = CALL_MS;
    const sellers = this.stallViews.filter(v => v.open && v.seller?.active);
    if (!sellers.length) return;
    const view = pick(sellers);
    this.speak(view.seller, 'call', view.type, 1 + (view.i % 4) * 0.18);
  },

  // Deru dibunyikan sekali, saat kendaraannya masuk layar.
  hearVehicle(sprite, kind, dir) {
    if (sprite.heard || !this.cameras.main.worldView.contains(sprite.x, sprite.y)) return;
    sprite.heard = true;
    engine(kind, dir);
  },
};
