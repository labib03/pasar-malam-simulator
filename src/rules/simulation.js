// Jalannya waktu dan kunjungan pembeli. Waktu dihitung dalam menit sejak 00.00.
import { TWIN } from './khas.js';
import { POST, featured } from './ponsel.js';
import { rivalWilling } from './pasar.js';
import { CROWD_WINDOW, PROMO, RAZIA_AT, crowded, factors, patience, permitDays, pull } from './conditions.js';
import { CLOSE, DELUXE_LEVEL, GOODS, OPEN, clamp } from './constants.js';
import { SHOW, venue, venueShare } from './lapangan.js';
import { marketFactor, tasteEffect } from './market-events.js';
import { marketPerk, perk } from './perks.js';
import { tenantBonus } from './tenants.js';
import { parkingCrowd } from './parking.js';
import { promoBoost } from './officers.js';
import { decorBonus, rankBonus } from './progress.js';
import { buyChance, clockOf, deliver, wholesale } from './economy.js';
import { pickGame } from './minigames.js';
import { INCIDENTS, INCIDENT_MINUTES, pickIncident, planNight, resolve } from './incidents.js';
import { GUESTS, LURE_CROWD, arrivingGuest } from './guests.js';
import { closeNight, tally } from './night.js';
import { restock } from './offline.js';
import { HOUR_WEIGHT, WEATHER, blockOf, cityOf } from './places.js';
import { officersTick, sendGuard } from './officers.js';
import { careFactor, serveMinutes, skillAt, staffCrowd } from './staff.js';
import { advanceWork, fairPrice, has, isOpen, servers, stallCount } from './stalls.js';

// Seberapa dicari tiap lapak yang buka; dipakai pembeli dan ramalan.
export function stallWeights(s, open, known = false) {
  const weather = WEATHER[s.weather], posted = featured(s);
  return open.map(i => {
    const o = s.stalls[i], queue = Math.min(...(s.lines[i] ?? [0])) - s.time;
    return (1 + 0.3 * (o.level - 1)) * (1 + perk(o, 'laris')) * (1 + promoBoost(s, i)) * (weather.demand[TWIN[o.type] ?? o.type] ?? 1) * (cityOf(s).demand[TWIN[o.type] ?? o.type] ?? 1) * pull(s, i) *
      (queue > 0 && queue <= patience(s) ? 1.1 : 1) * // antrean pendek terlihat laris
      (1 + 0.1 * skillAt(s, i, 'ramah')) * (crowded(s, blockOf(i)) ? 0.6 : 1) * // orang menghindari blok sesak
      tasteEffect(s.day, o.type, known).weight *
      (GOODS[o.type].food && o.kondisi < 45 ? 0.6 : 1) * (s.night.hot === i ? 1.6 : 1) * (posted === i ? POST.weight : 1);
  });
}

// Rata-rata pembeli yang datang dalam satu jam (0 = 17.00).
export function crowdPerHour(s, hour) {
  const levels = s.stalls.reduce((sum, st) => sum + (st && !st.work ? Math.max(0, st.level - DELUXE_LEVEL) : 0), 0);
  const nightly = (10 + stallCount(s) * 7) * WEATHER[s.weather].crowd * (0.7 + 0.1 * s.rep) * (1 + parkingCrowd(s)) *
    (1 + 0.08 * Math.min(4, s.stalls.filter(st => st?.level >= DELUXE_LEVEL).length)) * (1 + 0.03 * levels) *
    (1 + marketPerk(s, 'ramai') + decorBonus(s) + rankBonus(s) + tenantBonus(s) + staffCrowd(s)) * marketFactor(s.day, 'crowd');
  const factor = factors(s, hour).reduce((total, f) => total * f.value, 1);
  return (nightly * factor * HOUR_WEIGHT[hour]) / 8;
}

export function visit(s, random) {
  const open = s.stalls.map((st, i) => (isOpen(st) ? i : -1)).filter(i => i >= 0);
  const weights = stallWeights(s, open, true);
  let pick = random() * weights.reduce((a, b) => a + b, 0), n = 0;
  while (n < open.length - 1 && pick >= weights[n]) pick -= weights[n++];
  const plot = open[n], st = s.stalls[plot], item = GOODS[st.type].item;
  const event = { kind: 'visit', plot, price: 0, reason: '' };
  const row = (s.night.stalls[plot] ??= { type: st.type, ...tally() });
  const count = (key, amount = 1) => { s.night[key] += amount; row[key] += amount; };
  // Antrean: tiap pelayan menyimpan menit kapan ia kosong lagi.
  const line = (s.lines[plot] ??= []);
  while (line.length < servers(st)) line.push(0);
  const willing = marketFactor(s.day, 'willing') * rivalWilling(s.day, st.type) * tasteEffect(s.day, st.type, true).willing;
  const next = line.indexOf(Math.min(...line)), wait = Math.max(0, line[next] - s.time);
  event.wait = wait;
  event.servers = servers(st);
  count('visitors');
  // Promo hanya menambah pengunjung; peluang beli tetap dari harga pasang, supaya untungnya tidak berlipat.
  const price = s.promo ? Math.round(st.price * (1 - PROMO.off)) : st.price;
  const block = blockOf(plot), stuck = crowded(s, block);
  if (stuck) s.night.sesak++;
  s.traffic[block] = [...(s.traffic[block] ?? []).filter(t => t > s.time - CROWD_WINDOW), s.time];
  const hour = Math.min(5, Math.max(0, Math.floor((s.time - 1 - OPEN) / 60)));
  s.night.hours[hour]++;
  // Bagian yang datang dari Lapangan Acara dicicil, tanpa undian: tiap genap satu orang, orang itulah penontonnya.
  const guests = Math.floor(s.night.acara);
  s.night.acara += venueShare(s, hour);
  if (Math.floor(s.night.acara) > guests) event.acara = true;
  if (!s.stock[item]) { count('soldOut'); event.reason = 'habis'; }
  else if (wait > patience(s) - (stuck ? 10 : 0)) { count('queued'); event.reason = 'antre'; }
  else if (random() < buyChance(st.price, fairPrice(st) * willing)) {
    event.serve = serveMinutes(s, plot);
    line[next] = Math.max(s.time, line[next]) + event.serve;
    count('waited', wait);
    s.bersih = clamp(s.bersih - (GOODS[st.type].food ? 0.4 : 0.15) * (1 - perk(st, 'bersih')) * (cityOf(s).kotor ?? 1));
    if (GOODS[st.type].food) st.kondisi = clamp(st.kondisi - 0.25 * (has(s, 'wastafel') ? 0.5 : 1) * (s.policy.latih ? 0.6 : 1) * (s.lelah > 60 ? 1.5 : 1) * careFactor(skillAt(s, plot, 'rapi')) * (1 - perk(st, 'bersih')));
    // Pembeli VIP (pangkat 5) memborong 3 porsi dan memberi tip 20%.
    const vip = s.rank >= 5 && random() < 0.04;
    // Tamu istimewa lain datang hanya ke pasar yang dikelola baik (lihat guests.js).
    const guest = vip ? null : arrivingGuest(s, st, random), special = GUESTS[guest];
    const qty = Math.min(vip ? 3 : special?.qty ?? 1, s.stock[item]);
    const saved = perk(st, 'hemat') > 0 && random() < perk(st, 'hemat');
    if (!saved) s.stock[item] -= qty;
    const paid = Math.round(price * qty * (vip ? 1.2 : special?.bayar ?? 1));
    s.money += paid;
    count('sold', qty);
    count('revenue', paid);
    count('cost', saved ? 0 : wholesale(s, item) * qty);
    if (vip) { count('vip'); event.vip = true; }
    if (special) {
      count('vip');
      s.night.guests.push(guest);
      if (special.ramai) s.night.lure = s.time + special.ramai;
      event.guest = guest;
    }
    event.price = paid;
  } else {
    // Di harga wajar atau lebih murah, batal beli bukan salah harga: cuma lihat-lihat.
    const pricey = st.price > fairPrice(st) * willing;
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
    officersTick(s, events, away);
    if (away && s.time % 30 === 0) events.push(restock(s));
    if (s.time === OPEN) {
      // Dicatat untuk dibandingkan dengan kenyataan di laporan.
      if (!s.libur && s.stalls.some(isOpen)) s.night.forecast = Math.round(HOUR_WEIGHT.reduce((sum, _, hour) => sum + crowdPerHour(s, hour), 0));
      events.push({ kind: 'open' });
    }
    if (s.time > OPEN && s.time <= CLOSE && !s.libur && s.stalls.some(isOpen)) {
      const hour = Math.min(5, Math.floor((s.time - 1 - OPEN) / 60));
      s.queue += (crowdPerHour(s, hour) * (s.slow && s.time < s.slow.until ? s.slow.factor : 1) * (s.time < s.night.lure ? LURE_CROWD : 1)) / 60;
      // Pengunjung datang berombongan 1-3 orang, supaya antrean bisa terbentuk.
      while (s.queue >= s.group) {
        for (let n = 0; n < s.group; n++) events.push(visit(s, random));
        s.queue -= s.group;
        s.group = 1 + Math.floor(random() * 3);
      }
    }
    if (!away && [SHOW.start, SHOW.end].includes(s.time) && venue(s.day)?.phase === 'acara') events.push({ kind: 'lapangan', name: venue(s.day).event.name, mulai: s.time === SHOW.start });
    // 1-3 kejadian per malam; kalau tidak dijawab, pilihan terakhir yang berlaku.
    if (s.time === 18 * 60 && s.day > 2 && !s.libur && stallCount(s) >= 2) s.night.plan = planNight(random);
    const due = !away && !s.incident && s.night.plan.find(p => p.at === s.time);
    const type = due && pickIncident(s, due.chance, random);
    if (type) {
      s.night.seen.push(type);
      s.incident = { type, until: s.time + INCIDENT_MINUTES };
      if (type === 'tantangan') s.incident.game = s.minigame.last = pickGame(s, random);
      sendGuard(s);
      events.push({ kind: 'incident', type });
    }
    if (!away && s.time === RAZIA_AT && permitDays(s) <= 0 && !s.libur && !s.incident && stallCount(s)) {
      s.incident = { type: 'razia', until: s.time + INCIDENT_MINUTES };
      events.push({ kind: 'incident', type: 'razia' });
    }
    if (s.incident && s.time >= s.incident.until) {
      const fallback = INCIDENTS[s.incident.type].options(s).find(o => o.last);
      events.push({ kind: 'expired', text: resolve(s, fallback.id, random).text });
    }
    if (s.time >= CLOSE) { closeNight(s, random, events, away); break; }
  }
  return events;
}
