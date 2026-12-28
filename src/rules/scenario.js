// Skenario kota: tiga tujuan dengan batas malam. Mulai otomatis saat tiba; malam tutup tidak dihitung.
export const SCENARIO_REST = 3;

export const SCENARIOS = {
  1: {
    name: 'Pesta Laut', nights: 20, coins: 80, decor: 'perahu',
    story: 'Nelayan Teluk Biru menggelar pesta laut. Buktikan pasarmu pantas jadi tuan rumah.',
    goals: [
      { text: 'Jual 300 porsi ikan bakar', now: p => p.fish, need: 300 },
      { text: 'Capai reputasi 4,5 bintang', now: p => p.rep, need: 4.5 },
      { text: 'Layani 150 pembeli dalam satu malam', now: p => p.best, need: 150 },
    ],
  },
};

export const newScenario = city => (SCENARIOS[city] ? { city, left: SCENARIOS[city].nights, fish: 0, rep: 0, best: 0, done: false, rest: 0 } : null);

// Skenario yang sedang berlaku di kota ini.
export const scenarioOf = s => (s.skenario?.city === s.city ? SCENARIOS[s.city] : null);
export const scenarioRunning = s => !!scenarioOf(s) && !s.skenario.done;

// Dipanggil sekali tiap tutup; mengembalikan kabar untuk laporan.
export function tickScenario(s, night) {
  const plan = scenarioOf(s), p = s.skenario;
  if (!plan || p.done) return null;
  if (p.rest > 0) {
    if (--p.rest > 0) return null;
    s.skenario = newScenario(s.city);
    return `${plan.name} bisa dicoba lagi mulai malam berikutnya.`;
  }
  if (!night.visitors) return null;
  p.fish += Object.values(night.stalls).reduce((sum, row) => sum + (row.type === 'ikanbakar' ? row.sold : 0), 0);
  p.best = Math.max(p.best, night.sold);
  p.rep = Math.max(p.rep, s.rep);
  p.left--;
  if (plan.goals.every(g => g.now(p) >= g.need)) {
    p.done = true;
    s.coins += plan.coins;
    if (plan.decor && !s.decor.includes(plan.decor)) s.decor.push(plan.decor);
    return `${plan.name} berhasil! Hadiah ${plan.coins} Koin Lentera dan perahu lampion.`;
  }
  if (p.left > 0) return null;
  p.rest = SCENARIO_REST;
  return `${plan.name} belum berhasil. Bisa dicoba lagi ${SCENARIO_REST} malam lagi.`;
}
