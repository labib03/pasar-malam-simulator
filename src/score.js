// Not lagu latar bergaya ambient: akor panjang dan denting pentatonik yang jarang. 0 = diam.
// Murni data supaya bisa dites tanpa Web Audio.
const NIGHT = [
  [659, 0, 0, 0, 0, 0, 587, 0, 0, 0, 523, 0, 0, 0, 0, 0],
  [0, 0, 440, 0, 0, 0, 0, 0, 523, 0, 0, 0, 392, 0, 0, 0],
  [784, 0, 0, 0, 659, 0, 0, 0, 0, 0, 587, 0, 0, 0, 0, 0],
];
const DAY = [
  [523, 0, 0, 0, 0, 0, 0, 0, 392, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 440, 0, 0, 0, 0, 0, 0, 0, 330, 0, 0, 0],
  [587, 0, 0, 0, 0, 0, 523, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];
const ORDER = [0, 1, 0, 2, 1, 0, 2, 2];
// Cmaj7, Am7, Fmaj7, G6: satu akor sepanjang frasa.
const PADS = [[262, 330, 494], [220, 262, 392], [175, 262, 330], [196, 294, 330]];
const BASS = [131, 110, 87, 98]; // hanya saat pasar buka

export const STEPS = ORDER.length * 16;
export const tempo = night => (night ? 520 : 650);

export function noteAt(step, night) {
  const at = step % STEPS, beat = at % 16, phrase = Math.floor(at / 16);
  return {
    melody: (night ? NIGHT : DAY)[ORDER[phrase]][beat],
    pad: beat ? [] : PADS[phrase % PADS.length],
    bass: night && !beat ? BASS[phrase % BASS.length] : 0,
  };
}
