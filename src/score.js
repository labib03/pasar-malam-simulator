// Not lagu latar. 0 = diam. Murni data supaya bisa dites tanpa Web Audio.
const NIGHT = [
  [392, 0, 523, 587, 659, 0, 587, 523, 440, 0, 523, 440, 392, 0, 330, 0],
  [392, 0, 523, 587, 659, 0, 784, 659, 587, 0, 523, 587, 523, 0, 0, 0],
  [659, 659, 0, 587, 523, 0, 440, 523, 587, 0, 659, 587, 440, 0, 392, 0],
];
const DAY = [
  [262, 0, 0, 330, 0, 0, 392, 0, 440, 0, 392, 0, 330, 0, 0, 0],
  [294, 0, 0, 330, 0, 0, 440, 0, 392, 0, 330, 0, 262, 0, 0, 0],
  [392, 0, 440, 0, 523, 0, 0, 440, 392, 0, 0, 330, 294, 0, 0, 0],
];
const ORDER = [0, 1, 0, 2, 1, 0, 2, 2];
const BASS = [131, 110, 147, 98]; // satu nada tiap setengah frasa, hanya saat pasar buka

export const STEPS = ORDER.length * 16;
export const tempo = night => (night ? 280 : 420);

export function noteAt(step, night) {
  const at = step % STEPS, beat = at % 16;
  return {
    melody: (night ? NIGHT : DAY)[ORDER[Math.floor(at / 16)]][beat],
    bass: night && beat % 8 === 0 ? BASS[(at / 8) % BASS.length] : 0,
  };
}
