// Not lagu latar tiap suasana: akor panjang, denting, dan petikan. 0 = diam.
// Murni data supaya bisa dites tanpa Web Audio.
const rest = [0, 0, 0, 0, 0, 0, 0, 0];
// melody: frasa 16 langkah; pads: satu akor per frasa; bass per frasa; pluck: petikan bergantian dari akor.
export const MOODS = {
  day: {
    step: 650, melody: [[523, 0, 0, 0, 0, 0, 0, 0, 392, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 440, 0, 0, 0, 0, 0, 0, 0, 330, 0, 0, 0], [587, 0, 0, 0, 0, 0, 523, 0, ...rest]],
    pads: [[262, 330, 494], [220, 262, 392], [175, 262, 330], [196, 294, 330]],
  },
  // Pasar buka: hangat, ada petikan seperti keroncong pelan dan bas lembut.
  night: {
    step: 400, pluck: 2,
    melody: [[659, 0, 0, 587, 523, 0, 0, 0, 440, 0, 523, 0, 392, 0, 0, 0], [440, 0, 0, 523, 587, 0, 0, 0, 659, 0, 587, 0, 523, 0, 0, 0], [784, 0, 0, 0, 659, 0, 587, 0, 523, 0, 440, 0, 0, 0, 0, 0]],
    pads: [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]], bass: [131, 110, 87, 98],
  },
  // Kejadian yang mendatangkan rezeki atau keramaian: cerah dan lebih cepat.
  ramai: {
    step: 260, pluck: 1,
    melody: [[523, 0, 659, 0, 784, 0, 659, 0, 880, 0, 784, 0, 659, 0, 0, 0], [587, 0, 698, 0, 880, 0, 698, 0, 784, 0, 659, 0, 523, 0, 0, 0]],
    pads: [[262, 330, 392], [175, 220, 262], [196, 247, 294], [262, 330, 392]], bass: [131, 87, 98, 131],
  },
  // Ancaman (copet, api, preman): minor rendah dengan denyut bas.
  bahaya: {
    step: 280, pulse: 4,
    melody: [[440, 0, 0, 0, 466, 0, 0, 0, 440, 0, 0, 0, 415, 0, 0, 0], [0, 0, 523, 0, 494, 0, 0, 0, 466, 0, 0, 0, 440, 0, 0, 0]],
    pads: [[220, 262, 330], [233, 277, 330]], bass: [55, 58],
  },
  // Ada yang perlu ditolong: pelan, minor, denting tinggi yang jarang.
  cemas: {
    step: 520,
    melody: [[659, 0, 0, 0, 0, 0, 622, 0, ...rest], [0, 0, 0, 0, 587, 0, 0, 0, 523, 0, 0, 0, 0, 0, 0, 0]],
    pads: [[220, 262, 330], [175, 208, 262]], bass: [110, 87],
  },
  // Cuaca dan gangguan kota: dengung berat seperti angin, nada turun sesekali.
  cuaca: {
    step: 600,
    melody: [[0, 0, 0, 0, 392, 0, 0, 0, 370, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 294, 0, 0, 0, 277, 0, 0, 0]],
    pads: [[147, 175, 208], [131, 156, 185]], bass: [73, 65],
  },
};

const BAHAYA = new Set(['copet', 'preman', 'kebakaran', 'korsleting', 'razia', 'warga', 'macet']);
const CEMAS = new Set(['pingsan', 'anak', 'palsu', 'air']);
// Suasana musik sebuah kejadian; chance = peluang (lihat incidents.js).
export const moodOf = (type, chance) => (chance || type === 'antrean' ? 'ramai' : BAHAYA.has(type) ? 'bahaya' : CEMAS.has(type) ? 'cemas' : 'cuaca');

export const stepsOf = mood => MOODS[mood].pads.length * MOODS[mood].melody.length * 16;

export function noteAt(step, mood) {
  const { melody, pads, bass, pluck, pulse } = MOODS[mood];
  const at = step % stepsOf(mood), beat = at % 16, phrase = Math.floor(at / 16), chord = pads[phrase % pads.length];
  return {
    melody: melody[phrase % melody.length][beat],
    pad: beat ? [] : chord,
    bass: bass && (pulse ? beat % pulse === 0 : !beat) ? bass[phrase % bass.length] : 0,
    pluck: pluck && beat % pluck === 0 ? chord[(beat / pluck) % chord.length] : 0,
  };
}
