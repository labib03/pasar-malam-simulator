// Kejadian mendadak.
import { KHAS } from './khas.js';
import { IZIN_DAYS, overload, permitCost, permitDays } from './conditions.js';
import { CLOSE, GOODS, clamp, isRide } from './constants.js';
import { pay, wholesale } from './economy.js';
import { CHALLENGE_ODDS, GAMES, PRIZES, gameOf, gradeOf } from './minigames.js';
import { tally } from './night.js';
import { facilityLevel, has, isStall, stallCount } from './stalls.js';

// ---------- kejadian mendadak ----------
export const INCIDENT_MINUTES = 60;
// Jam mulai jendela kejadian (18.15, 19.45, 21.15), supaya tidak saling menimpa.
const SLOTS = [1095, 1185, 1275], ORDER_DISCOUNT = 0.95;

const foodStalls = s => s.stalls.map((st, plot) => ({ st, plot })).filter(({ st }) => isStall(st) && !st.work && GOODS[st.type].food);
// Lapak makanan andalan: level tertinggi, lalu yang paling depan.
const star = s => foodStalls(s).sort((a, b) => b.st.level - a.st.level)[0];
const bulk = s => foodStalls(s).find(({ st }) => s.stock[GOODS[st.type].item] >= 15);
const stuck = s => s.stalls.findIndex(st => st && !st.work && isRide(st.type) && st.kondisi < 60);

// Jadwal malam ini: 1 sampai 3 kejadian; kalau dua atau lebih, salah satunya pasti peluang.
export function planNight(random) {
  const count = 1 + Math.floor(random() * 3);
  const slots = [...SLOTS];
  while (slots.length > count) slots.splice(Math.floor(random() * slots.length), 1);
  const lucky = count > 1 ? Math.floor(random() * count) : random() < 0.5 ? 0 : -1;
  return slots.map((at, n) => ({ at: at + Math.floor(random() * 30), chance: n === lucky }));
}

// Kejadian untuk satu jadwal: sesuai jenisnya, tidak mengulang yang sudah terjadi malam ini.
export function pickIncident(s, chance, random) {
  if (chance && !s.night.seen.includes('tantangan') && random() < CHALLENGE_ODDS) return 'tantangan';
  const open = Object.keys(INCIDENTS).filter(k => !s.night.seen.includes(k) && (INCIDENTS[k].when?.(s) ?? true));
  const wanted = open.filter(k => !!INCIDENTS[k].chance === chance);
  const pool = wanted.length ? wanted : open;
  return pool[Math.floor(random() * pool.length)] ?? null;
}

export const INCIDENTS = {
  // Undiannya sendiri di pickIncident; permainannya di incident.game (minigames.js).
  tantangan: { chance: true, title: 'Badut pasar menantang juragan', when: () => false, options: s => (s.incident?.played
    ? [{ id: 'hibur', label: 'Ambil hadiah hiburan', cost: 0, rep: 0, ...PRIZES[0], last: true }]
    : [
      { id: 'main', label: `Main ${GAMES[gameOf(s)]?.name ?? 'mini game'}`, cost: 0, rep: 0, play: true },
      { id: 'lewat', label: 'Lewati, sedang sibuk', cost: 0, rep: 0, text: 'Badutnya menghibur pengunjung lain.', last: true },
    ]) },
  // ---------- peluang ----------
  rombongan: { chance: true, title: 'Rombongan bus wisata mampir', options: s => [
    { id: 'sewa', label: 'Sewa tenaga tambahan', cost: 40000 * (s.city + 1), rep: 0, slow: 1.6, help: { speed: 0.7 }, text: 'Rombongan terlayani cepat dan pasar penuh sejam.' },
    { id: 'terima', label: 'Layani seadanya', cost: 0, rep: 0, slow: 1.4, text: 'Pasar penuh sejam; antrean ikut memanjang.' },
    { id: 'lewat', label: 'Arahkan ke tempat lain', cost: 0, rep: 0, text: 'Rombongan lanjut jalan.', last: true },
  ] },
  kreator: { chance: true, title: 'Pembuat video ingin meliput satu lapak', when: s => !!star(s), options: s => [
    { id: 'traktir', label: `Traktir di lapak ${GOODS[star(s)?.st.type]?.name ?? 'makanan'}`, cost: 15000 * (s.city + 1), rep: 0.5, hot: star(s)?.plot, odds: 0.7,
      text: 'Videonya ramai ditonton: lapak itu diserbu sampai tutup.', failText: 'Videonya sepi penonton. Setidaknya ia kenyang.' },
    { id: 'tolak', label: 'Tolak dengan sopan', cost: 0, rep: 0, text: 'Ia mencari liputan di tempat lain.', last: true },
  ] },
  pengamen: { chance: true, title: 'Grup pengamen minta tampil', options: s => [
    { id: 'besar', label: 'Beri panggung dan pengeras suara', cost: 30000 * (s.city + 1), rep: 0, slow: 1.3, warga: -4, text: 'Pengunjung berdatangan; sebagian warga mengeluh bising.' },
    { id: 'kecil', label: 'Tampil tanpa pengeras suara', cost: 15000 * (s.city + 1), rep: 0, slow: 1.12, warga: 2, text: 'Suasana jadi hangat dan warga ikut senang.' },
    { id: 'tolak', label: 'Belum bisa malam ini', cost: 0, rep: 0, text: 'Mereka pamit.', last: true },
  ] },
  borongan: { chance: true, title: 'Ada pesanan borongan untuk hajatan', when: s => !!bulk(s), options: s => {
    const found = bulk(s), name = GOODS[found?.st.type]?.name;
    return [
      ...(found ? [15, 8].map(qty => ({ id: `porsi${qty}`, label: `Terima ${qty} porsi ${name} (harga potong 5%)`, cost: 0, rep: qty > 8 ? 0.5 : 0, order: { plot: found.plot, qty }, text: `${qty} porsi ${name} terjual sekaligus.` })) : []),
      { id: 'tolak', label: 'Tolak, stok untuk pengunjung', cost: 0, rep: 0, text: 'Stok aman untuk pengunjung.', last: true },
    ];
  } },
  // ---------- masalah ----------
  pingsan: { title: 'Seorang pengunjung pingsan', options: s => [
    ...(facilityLevel(s, 'posko') ? [{ id: 'posko', label: 'Bawa ke Posko Medis', cost: 0, rep: 0.5, text: 'Ditangani cepat dan pulang dengan selamat.' }] : []),
    { id: 'ojek', label: 'Antar ke klinik', cost: 35000 * (s.city + 1), rep: 0, text: 'Sampai di klinik, keluarganya berterima kasih.' },
    { id: 'kipas', label: 'Kipasi di pinggir lapak', cost: 0, rep: -0.5, slow: 0.8, text: 'Lama siumannya; pengunjung cemas.', last: true },
  ] },
  air: { title: 'Air bersih mati', when: s => has(s, 'toilet') || has(s, 'wastafel'), options: s => [
    { id: 'tangki', label: 'Pesan mobil tangki', cost: 40000 * (s.city + 1), rep: 0, text: 'Air mengalir lagi.' },
    { id: 'tutup', label: 'Tutup toilet sementara', cost: 0, rep: 0, slow: 0.75, text: 'Sebagian pengunjung pulang lebih cepat.', last: true },
  ] },
  macet: { title: 'Wahana berhenti di tengah putaran', when: s => stuck(s) >= 0, options: s => [
    { id: 'teknisi', label: 'Panggil teknisi', cost: 60000 * (s.city + 1), rep: 0, fix: stuck(s), text: 'Penumpang turun dengan aman dan wahana diperbaiki.' },
    { id: 'manual', label: 'Putar manual pelan-pelan', cost: 0, rep: -0.5, slow: 0.8, text: 'Penumpang turun, tapi penonton ragu mencoba.' },
    { id: 'tunggu', label: 'Tunggu mesin dingin', cost: 0, rep: -1, warga: -8, text: 'Penumpang terjebak lama. Keluhan menyebar.', last: true },
  ] },
  palsu: { title: 'Uang palsu beredar', when: s => s.day > 3 && !s.policy.qris, options: s => [
    { id: 'alat', label: 'Beli alat periksa uang', cost: 25000 * (s.city + 1), rep: 0, text: 'Uang palsu ketahuan sebelum merugikan.' },
    { id: 'biar', label: 'Terima saja', cost: 0, rep: 0, lose: 30000 * (s.city + 1), text: 'Beberapa lembar ternyata palsu. Kebijakan QRIS mencegah ini.', last: true },
  ] },
  anak: { title: 'Seorang anak terpisah dari keluarganya', options: s => [
    ...(has(s, 'info') ? [{ id: 'umumkan', label: 'Umumkan lewat pos informasi', cost: 0, rep: 0.5, text: 'Orang tuanya langsung datang. Anak itu pulang dengan selamat.' }] : []),
    { id: 'cari', label: 'Cari keluarganya keliling pasar', cost: 0, rep: 0, text: 'Setelah berkeliling, keluarganya ketemu. Anak itu selamat.' },
    { id: 'tunggu', label: 'Minta penjual terdekat menjaganya', cost: 0, rep: -0.5, text: 'Keluarganya lama datang, tapi anak itu aman.', last: true },
  ] },
  copet: { title: 'Ada copet di keramaian', options: s => [
    ...(facilityLevel(s, 'keamanan') ? [{ id: 'satpam', label: 'Kerahkan petugas pos keamanan', cost: 0, rep: 0.5, text: 'Copet tertangkap, dompet kembali.' }] : []),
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

// Pesanan borongan dicatat seperti penjualan biasa.
function sellBulk(s, { plot, qty }) {
  const st = s.stalls[plot], item = GOODS[st.type].item, paid = Math.round(st.price * ORDER_DISCOUNT) * qty;
  if (s.stock[item] < qty) return false;
  const row = (s.night.stalls[plot] ??= { type: st.type, ...tally() });
  s.stock[item] -= qty;
  s.money += paid;
  for (const [key, amount] of [['visitors', qty], ['sold', qty], ['revenue', paid], ['cost', wholesale(s, item) * qty]]) {
    s.night[key] += amount;
    row[key] += amount;
  }
  return true;
}

export function resolve(s, id, random = Math.random) {
  if (!s.incident) return null;
  const options = INCIDENTS[s.incident.type].options(s);
  let choice = options.find(o => o.id === id);
  if (!choice || choice.play || (choice.order && !sellBulk(s, choice.order)) || !(choice.cost === 0 || pay(s, choice.cost, 'bills'))) return null;
  if (choice.odds && random() >= choice.odds) choice = { ...choice, rep: 0, hot: undefined, text: choice.failText };
  return settle(s, choice);
}

function settle(s, choice) {
  if (choice.hot !== undefined) s.night.hot = choice.hot;
  if (choice.fix !== undefined) s.stalls[choice.fix].kondisi = 80;
  if (choice.stock) s.stock[choice.stock.item] += choice.stock.qty;
  if (choice.lose) pay(s, Math.min(s.money, choice.lose), 'bills');
  s.rep = Math.min(5, Math.max(1, s.rep + choice.rep));
  if (choice.slow !== undefined) s.slow = { until: choice.until ?? s.time + 60, factor: choice.slow };
  s.warga = clamp(s.warga + (choice.warga ?? 0));
  s.coins += choice.coins ?? 0;
  if (choice.help) s.help = { until: s.time + 60, ...choice.help };
  if (choice.izin) s.izin = s.day - 1 + IZIN_DAYS;
  s.night.log = [...s.night.log, choice.text].slice(-6);
  s.incident = null;
  return choice;
}

// Hasil mini game. Kejadian masalah hanya selesai kalau berhasil; kalau gagal, pilihan biasanya masih ada.
export function finishGame(s, points) {
  const game = GAMES[gameOf(s)];
  if (!game || !s.incident.played) return null;
  if (!game.incident) return settle(s, { id: 'main', rep: 0, ...PRIZES[gradeOf(points)] });
  return points >= 1 ? settle(s, { id: 'mandiri', rep: 0, text: game.win }) : null;
}

for (const { incident, own } of Object.values(GAMES)) {
  if (!incident) continue;
  const usual = INCIDENTS[incident].options;
  INCIDENTS[incident].options = s => [...(s.incident?.played ? [] : [{ id: 'mandiri', label: own, cost: 0, rep: 0, play: true }]), ...usual(s)];
}

// Dua kejadian khas tiap kota (khas.js): peluang memborong bahan makanan berat, dan gangguan cuaca atau keramaian.
for (const [city, { stalls, chance, trouble }] of Object.entries(KHAS)) {
  const [dish, , , item] = stalls[3], at = Number(city);
  const [chanceId, chanceTitle, buy] = chance, [troubleId, troubleTitle, pay_, wait] = trouble;
  INCIDENTS[chanceId] = { chance: true, title: chanceTitle, when: s => s.city === at && s.stalls.some(st => isStall(st) && st.type === dish), options: s => [
    { id: 'borong', label: buy, cost: 10 * wholesale(s, item), rep: 0, stock: { item, qty: 20 }, text: '20 bahan segar masuk gudang.' },
    { id: 'lewat', label: 'Lewatkan', cost: 0, rep: 0, text: 'Penjualnya pergi ke pasar lain.', last: true },
  ] };
  INCIDENTS[troubleId] = { title: troubleTitle, when: s => s.city === at, options: s => [
    { id: 'atasi', label: pay_, cost: 50000 * (s.city + 1), rep: 0.5, text: 'Teratasi, pengunjung tetap betah.' },
    { id: 'tunggu', label: wait, cost: 0, rep: 0, slow: 0.6, text: 'Pasar sepi sejam.', last: true },
  ] };
}
