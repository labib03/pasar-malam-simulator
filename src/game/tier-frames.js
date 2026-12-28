// Ukuran sprite tahapan bangunan; dipakai perender (art/clay/tiers.js) dan peta.
// [lebar, tinggi, jangkarX, jangkarY] untuk petak bersisi n.
export const tierFrame = n => {
  const w = n * 50 + 40, h = n * 24 + 190;
  return [w, h, w / 2, h - n * 12 - 14];
};

// Mobil dan atap parkir.
export const CAR_FRAME = [180, 170, 90, 120];
// Ikon Dunia ukuran besar.
export const LANDMARK_FRAME = [320, 390, 160, 325];
export const BALAI_FRAME = [220, 250, 110, 200];

// Level 1–3 polos, 4–6 tahap 2, 7–9 tahap 3, 10 tahap 4.
export const tierOf = level => (level >= 10 ? 4 : level >= 7 ? 3 : level >= 4 ? 2 : 1);

// Bangunan pemasukan, seukuran fasilitas.
export const INCOME_FRAME = [144, 170, 72, 140];
export const VEHICLE_FRAME = [120, 144, 60, 106];
