// Kejadian mendadak.
import { IZIN_DAYS, overload, permitCost, permitDays } from './conditions.js';
import { CLOSE, GOODS, clamp } from './constants.js';
import { pay } from './economy.js';
import { has, isStall, stallCount } from './stalls.js';

// ---------- kejadian mendadak ----------
export const INCIDENT_MINUTES = 60;

export const INCIDENTS = {
  anak: { title: 'Seorang anak terpisah dari keluarganya', options: s => [
    ...(has(s, 'info') ? [{ id: 'umumkan', label: 'Umumkan lewat pos informasi', cost: 0, rep: 0.5, text: 'Orang tuanya langsung datang. Anak itu pulang dengan selamat.' }] : []),
    { id: 'cari', label: 'Cari keluarganya keliling pasar', cost: 0, rep: 0, text: 'Setelah berkeliling, keluarganya ketemu. Anak itu selamat.' },
    { id: 'tunggu', label: 'Minta penjual terdekat menjaganya', cost: 0, rep: -0.5, text: 'Keluarganya lama datang, tapi anak itu aman.', last: true },
  ] },
  copet: { title: 'Ada copet di keramaian', options: s => [
    ...(has(s, 'keamanan') ? [{ id: 'satpam', label: 'Kerahkan petugas pos keamanan', cost: 0, rep: 0.5, text: 'Copet tertangkap, dompet kembali.' }] : []),
    { id: 'sewa', label: 'Sewa satpam tambahan', cost: 40000, rep: 0, text: 'Copetnya kabur, pasar kembali tenang.' },
    { id: 'biar', label: 'Biarkan saja', cost: 0, rep: -0.5, text: 'Pengunjung kecewa merasa tidak aman.', last: true },
  ] },
  listrik: { title: 'Listrik padam', options: () => [
    { id: 'genset', label: 'Nyalakan genset cadangan', cost: 60000, rep: 0, text: 'Lampu menyala lagi, pasar tetap ramai.' },
    { id: 'tunggu', label: 'Tunggu PLN', cost: 0, rep: -0.5, slow: 0.4, text: 'Sejam gelap, banyak yang pulang.', last: true },
  ] },
  kebakaran: { title: 'Api menyambar kompor lapak!', when: s => stallCount(s) >= 4 && s.stalls.some(st => isStall(st) && GOODS[st.type].fire), options: s => [
    ...(has(s, 'damkar') ? [{ id: 'apar', label: 'Padamkan dengan APAR', cost: 0, rep: 0.5, text: 'Api padam dalam hitungan detik.' }] : []),
    { id: 'damkar', label: 'Panggil damkar kota', cost: 80000, rep: -0.5, text: 'Api padam, tapi pengunjung sempat panik.' },
    { id: 'seadanya', label: 'Siram seadanya', cost: 0, rep: -1, slow: 0.5, warga: -10, text: 'Api merembet sebelum padam. Banyak yang pulang.', last: true },
  ] },
  korsleting: { title: 'Kabel panas, listrik hampir korsleting', when: s => overload(s), options: () => [
    { id: 'teknisi', label: 'Panggil teknisi', cost: 75000, rep: 0, text: 'Sambungan dirapikan, aman untuk malam ini.' },
    { id: 'padamkan', label: 'Padamkan sebagian lampu', cost: 0, rep: 0, slow: 0.7, text: 'Pasar remang-remang, tapi aman.' },
    { id: 'biar', label: 'Biarkan', cost: 0, rep: -1, slow: 0.4, warga: -12, text: 'Kabel meletup dan seorang anak nyaris tersengat. Warga marah.', last: true },
  ] },
  preman: { title: 'Preman meminta "uang keamanan"', when: s => s.day > 3, options: s => [
    ...(has(s, 'keamanan') && permitDays(s) > 0 ? [{ id: 'lapor', label: 'Tunjukkan izin, panggil petugas', cost: 0, rep: 0.5, warga: 5, text: 'Pedagang lain lega: pungli ditolak bersama petugas.' }] : []),
    { id: 'bayar', label: 'Bayar saja', cost: 30000, rep: 0, warga: -4, text: 'Mereka pergi, dan pasti akan kembali.' },
    { id: 'tolak', label: 'Tolak mentah-mentah', cost: 0, rep: -0.5, slow: 0.6, text: 'Terjadi keributan, sebagian pengunjung pergi.', last: true },
  ] },
  warga: { title: 'Warga sekitar mengeluh bising dan macet', when: s => s.warga < 45, options: s => [
    { id: 'sembako', label: 'Bagikan sembako', cost: 100000 * (s.city + 1), rep: 0, warga: 25, text: 'Warga tersenyum lagi.' },
    { id: 'kecilkan', label: 'Kecilkan suara dan minta maaf', cost: 0, rep: 0, slow: 0.7, warga: 12, text: 'Suasana mereda walau pasar agak sepi.' },
    { id: 'abaikan', label: 'Abaikan', cost: 0, rep: -0.5, warga: -12, text: 'Keluhan warga sampai ke kelurahan.', last: true },
  ] },
  antrean: { title: 'Antrean mengular, pembeli mulai mengeluh', when: s => s.night.queued >= 6, options: s => [
    { id: 'bantuan', label: 'Panggil tenaga dadakan', cost: 50000 * (s.city + 1), rep: 0, help: { speed: 0.6 }, text: 'Bantuan datang, layanan jauh lebih cepat selama sejam.' },
    { id: 'nomor', label: 'Bagikan nomor antrean', cost: 0, rep: 0, help: { patience: 15 }, text: 'Pembeli mau menunggu lebih lama selama sejam.' },
    { id: 'biar', label: 'Biarkan', cost: 0, rep: -0.5, text: 'Pembeli menggerutu lalu pergi.', last: true },
  ] },
  razia: { title: 'Satpol PP: izin keramaian sudah habis', when: () => false, options: s => [
    { id: 'urus', label: 'Urus izin di tempat (denda dua kali lipat)', cost: permitCost(s) * 2, rep: 0, izin: true, text: 'Izin terbit, pasar lanjut.' },
    { id: 'tutup', label: 'Tutup lebih awal', cost: 0, rep: -0.5, slow: 0, until: CLOSE, warga: -5, text: 'Pasar dibubarkan lebih awal.', last: true },
  ] },
  hujan: { title: 'Hujan deras turun', options: () => [
    { id: 'terpal', label: 'Pasang terpal tambahan', cost: 45000, rep: 0.5, text: 'Pengunjung berteduh dan tetap belanja.' },
    { id: 'tunggu', label: 'Tunggu reda', cost: 0, rep: 0, slow: 0.4, text: 'Sejam sepi sampai hujan reda.', last: true },
  ] },
};

export function resolve(s, id) {
  if (!s.incident) return null;
  const options = INCIDENTS[s.incident.type].options(s);
  const choice = options.find(o => o.id === id);
  if (!choice || !(choice.cost === 0 || pay(s, choice.cost, 'bills'))) return null;
  s.rep = Math.min(5, Math.max(1, s.rep + choice.rep));
  if (choice.slow !== undefined) s.slow = { until: choice.until ?? s.time + 60, factor: choice.slow };
  s.warga = clamp(s.warga + (choice.warga ?? 0));
  if (choice.help) s.help = { until: s.time + 60, ...choice.help };
  if (choice.izin) s.izin = s.day - 1 + IZIN_DAYS;
  s.night.incident = { type: s.incident.type, text: choice.text };
  s.incident = null;
  return choice;
}
