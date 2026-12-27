// Jalannya waktu dan kunjungan pembeli. Waktu dihitung dalam menit sejak 00.00.
import { CROWD_WINDOW, RAZIA_AT, crowded, factors, patience, permitDays, pull } from './conditions.js';
import { CLOSE, GOODS, MAX_LEVEL, OPEN, clamp } from './constants.js';
import { buyChance, clockOf, deliver, marketPrice } from './economy.js';
import { INCIDENTS, INCIDENT_MINUTES, resolve } from './incidents.js';
import { closeNight, tally } from './night.js';
import { restock } from './offline.js';
import { HOUR_WEIGHT, WEATHER, blockOf, cityOf } from './places.js';
import { serveMinutes, skillAt } from './staff.js';
import { advanceWork, fairPrice, has, isOpen, servers, stallCount } from './stalls.js';

export function visit(s, random) {
  const weather = WEATHER[s.weather];
  const open = s.stalls.map((st, i) => (isOpen(st) ? i : -1)).filter(i => i >= 0);
  const weights = open.map(i => {
    const o = s.stalls[i], queue = Math.min(...(s.lines[i] ?? [0])) - s.time;
    return (1 + 0.3 * (o.level - 1)) * (weather.demand[o.type] ?? 1) * (cityOf(s).demand[o.type] ?? 1) * pull(s, i) *
      (queue > 0 && queue <= patience(s) ? 1.1 : 1) * // antrean pendek terlihat laris
      (1 + 0.1 * skillAt(s, i, 'ramah')) * (crowded(s, blockOf(i)) ? 0.6 : 1) * // orang menghindari blok sesak
      (GOODS[o.type].food && o.kondisi < 45 ? 0.6 : 1);
  });
  let pick = random() * weights.reduce((a, b) => a + b, 0), n = 0;
  while (n < open.length - 1 && pick >= weights[n]) pick -= weights[n++];
  const plot = open[n], st = s.stalls[plot], item = GOODS[st.type].item;
  const event = { kind: 'visit', plot, price: 0, reason: '' };
  const row = (s.night.stalls[plot] ??= { type: st.type, ...tally() });
  const count = (key, amount = 1) => { s.night[key] += amount; row[key] += amount; };
  // Antrean: tiap pelayan menyimpan menit kapan ia kosong lagi.
  const line = (s.lines[plot] ??= []);
  while (line.length < servers(st)) line.push(0);
  const next = line.indexOf(Math.min(...line)), wait = Math.max(0, line[next] - s.time);
  event.wait = wait;
  event.servers = servers(st);
  count('visitors');
  const block = blockOf(plot), stuck = crowded(s, block);
  if (stuck) s.night.sesak++;
  s.traffic[block] = [...(s.traffic[block] ?? []).filter(t => t > s.time - CROWD_WINDOW), s.time];
  s.night.hours[Math.min(5, Math.max(0, Math.floor((s.time - 1 - OPEN) / 60)))]++;
  if (!s.stock[item]) { count('soldOut'); event.reason = 'habis'; }
  else if (wait > patience(s) - (stuck ? 10 : 0)) { count('queued'); event.reason = 'antre'; }
  else if (random() < buyChance(st.price, fairPrice(st))) {
    event.serve = serveMinutes(s, plot);
    line[next] = Math.max(s.time, line[next]) + event.serve;
    count('waited', wait);
    s.bersih = clamp(s.bersih - (GOODS[st.type].food ? 0.4 : 0.15));
    if (GOODS[st.type].food) st.kondisi = clamp(st.kondisi - 0.25 * (has(s, 'wastafel') ? 0.5 : 1) * (s.policy.latih ? 0.6 : 1) * (s.lelah > 60 ? 1.5 : 1) * (1 - 0.2 * skillAt(s, plot, 'rapi')));
    s.stock[item]--;
    s.money += st.price;
    count('sold');
    count('revenue', st.price);
    count('cost', marketPrice(item, s.day));
    event.price = st.price;
  } else {
    // Di harga wajar atau lebih murah, batal beli bukan salah harga: cuma lihat-lihat.
    const pricey = st.price > fairPrice(st);
    count(pricey ? 'pricey' : 'browsing');
    event.reason = pricey ? 'mahal' : 'lihat';
  }
  return event;
}

// Memajukan waktu; mengembalikan kejadian untuk dianimasikan. Berhenti setelah pasar tutup.
export function tick(s, minutes, random = Math.random, away = false) {
  const events = [];
  for (let m = 0; m < minutes; m++) {
    s.time++;
    deliver(s, clockOf(s), events);
    advanceWork(s, 1, events);
    if (away && s.time % 30 === 0) events.push(restock(s));
    if (s.time === OPEN) events.push({ kind: 'open' });
    if (s.time > OPEN && s.time <= CLOSE && !s.libur && s.stalls.some(isOpen)) {
      const nightly = (10 + stallCount(s) * 7) * WEATHER[s.weather].crowd * (0.7 + 0.1 * s.rep) * (s.parking ? 1.25 : 1) *
        (1 + 0.08 * Math.min(4, s.stalls.filter(st => st?.level === MAX_LEVEL).length));
      const hour = Math.min(5, Math.floor((s.time - 1 - OPEN) / 60));
      let factor = factors(s, hour).reduce((total, f) => total * f.value, 1);
      if (s.slow && s.time < s.slow.until) factor *= s.slow.factor;
      s.queue += (nightly * factor * HOUR_WEIGHT[hour]) / 8 / 60;
      // Pengunjung datang berombongan 1-3 orang, supaya antrean bisa terbentuk.
      while (s.queue >= s.group) {
        for (let n = 0; n < s.group; n++) events.push(visit(s, random));
        s.queue -= s.group;
        s.group = 1 + Math.floor(random() * 3);
      }
    }
    // Paling banyak satu kejadian per malam; kalau tidak dijawab, pilihan terakhir yang berlaku.
    if (s.time === 18 * 60 && s.day > 2 && !s.libur && stallCount(s) >= 2 && random() < 0.5) s.night.at = 18 * 60 + 15 + Math.floor(random() * 180);
    if (!away && s.night.at && s.time === s.night.at) {
      const eligible = Object.keys(INCIDENTS).filter(k => INCIDENTS[k].when?.(s) ?? true);
      const type = eligible[Math.floor(random() * eligible.length)];
      s.incident = { type, until: s.time + INCIDENT_MINUTES };
      events.push({ kind: 'incident', type });
    }
    if (!away && s.time === RAZIA_AT && permitDays(s) <= 0 && !s.libur && !s.incident && stallCount(s)) {
      s.incident = { type: 'razia', until: s.time + INCIDENT_MINUTES };
      events.push({ kind: 'incident', type: 'razia' });
    }
    if (s.incident && s.time >= s.incident.until) {
      const fallback = INCIDENTS[s.incident.type].options(s).find(o => o.last);
      events.push({ kind: 'expired', text: resolve(s, fallback.id).text });
    }
    if (s.time >= CLOSE) { closeNight(s, random, events); break; }
  }
  return events;
}
