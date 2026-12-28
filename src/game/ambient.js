// Warna langit sepanjang hari untuk peta cahaya. Tanpa Phaser supaya bisa dites.
// [menit, merah, hijau, biru, seberapa kuat lampu]
const SKY = [
  [0, 58, 70, 138, 1], [300, 72, 82, 146, 1], [360, 255, 226, 196, 0], [450, 255, 240, 222, 0], [720, 255, 255, 255, 0],
  [930, 255, 240, 220, 0], [1035, 250, 190, 150, 0.15], [1095, 148, 122, 186, 0.6], [1170, 72, 86, 156, 1], [1440, 58, 70, 138, 1],
];

export function ambientAt(t) {
  const n = Math.max(1, SKY.findIndex(k => k[0] >= t));
  const a = SKY[n - 1], b = SKY[n], p = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  const [r, g, blue, lit] = [1, 2, 3, 4].map(i => a[i] + (b[i] - a[i]) * p);
  return { rgb: [r, g, blue].map(Math.round), lit };
}
