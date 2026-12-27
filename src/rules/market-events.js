// Event pasar: mengubah harga bahan, daya beli, atau keramaian selama 1–3 hari.
// Ditentukan dari nomor hari (tanpa acak, tanpa disimpan), jadi bisa diumumkan sehari sebelumnya.
export const MARKET_EVENTS = [
  { id: 'panen', name: 'Panen raya', days: 3, cost: 0.7, tip: 'Bahan 30% lebih murah.' },
  { id: 'gajian', name: 'Musim gajian', days: 2, willing: 1.25, tip: 'Pembeli rela membayar 25% lebih mahal.' },
  { id: 'obral', name: 'Obral grosir', days: 1, cost: 0.6, tip: 'Bahan 40% lebih murah, hari ini saja. Borong!' },
  { id: 'jajan', name: 'Pekan jajan', days: 2, willing: 1.15, crowd: 1.2, tip: 'Lebih ramai dan daya beli naik.' },
  { id: 'wisata', name: 'Rombongan wisata', days: 1, crowd: 1.4, willing: 1.1, tip: 'Bus wisata datang: siapkan stok.' },
  { id: 'langka', name: 'Bahan langka', days: 2, cost: 1.3, tip: 'Bahan 30% lebih mahal.' },
  { id: 'paceklik', name: 'Tanggal seret', days: 2, willing: 0.85, tip: 'Pembeli menahan belanja. Turunkan harga.' },
  { id: 'pemadaman', name: 'Pemadaman bergilir', days: 1, crowd: 0.8, tip: 'Sebagian warga enggan keluar.' },
];

const hash = day => (Math.imul(day, 2654435761) >>> 0) % 997;

const starts = day => (day >= 4 && hash(day) % 6 === 0 ? MARKET_EVENTS[hash(day * 31) % MARKET_EVENTS.length] : null);

// Event yang berlaku pada hari itu; yang mulai paling akhir menang.
export function marketEventOn(day) {
  for (let back = 0; back < 3; back++) {
    const event = starts(day - back);
    if (event && back < event.days) return event;
  }
  return null;
}

export const marketFactor = (day, key) => marketEventOn(day)?.[key] ?? 1;
