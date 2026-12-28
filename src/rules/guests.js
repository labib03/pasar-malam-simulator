// Tamu istimewa: hadiah dari pasar yang dikelola baik. Tidak selalu datang.
import { GOODS } from './constants.js';

// qty = porsi yang dibeli, bayar = pengali harga, ramai = menit ia menarik pembeli lain. Tiap tamu paling banyak sekali semalam.
export const GUESTS = {
  keluarga: { name: 'Keluarga besar', syarat: 'Reputasi 4, kebersihan 85+, lapaknya bersih (80+)', efek: 'memborong 4 porsi', qty: 4, bayar: 1,
    when: (s, st) => s.rep >= 4 && s.bersih >= 85 && st.kondisi >= 80 },
  juragan: { name: 'Pak Lurah dan rombongan', syarat: 'Hubungan warga 85+ dan reputasi 4', efek: 'membayar dua kali lipat', qty: 1, bayar: 2,
    when: s => s.warga >= 85 && s.rep >= 4 },
  selebgram: { name: 'Selebgram kuliner', syarat: 'Reputasi 4,5, kabar pasar sedang baik, lapak makanan Lv3+', efek: 'ramai 1 jam setelah mampir', qty: 1, bayar: 1, ramai: 60,
    when: (s, st) => s.rep >= 4.5 && s.buzz > 0 && GOODS[st.type].food && st.level >= 3 },
};

export const GUEST_CHANCE = 0.03, LURE_CROWD = 1.25;

export function arrivingGuest(s, st, random) {
  const ids = Object.keys(GUESTS).filter(id => !s.night.guests.includes(id) && GUESTS[id].when(s, st));
  // Acak hanya dipanggil bila ada yang memenuhi syarat.
  return ids.length && random() < GUEST_CHANCE * ids.length ? ids[Math.floor(random() * ids.length)] : null;
}
