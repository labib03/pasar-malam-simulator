// Petugas keliling: kebersihan (Pos Kebersihan) dan satpam (Pos Keamanan).
import { GOODS } from './constants.js';
import { resolve } from './incidents.js';
import { BH, BW, blockOf } from './places.js';
import { isStall } from './stalls.js';

export const CLEAN_BELOW = 70, CLEAN_MINUTES = 15, TRAVEL_MIN = 2, TRAVEL_MAX = 40, BLOCK_PENALTY = 10, LEVEL_CUT = 0.07;

export const paceOf = level => 1 - LEVEL_CUT * (level - 1);
export const workMinutes = level => Math.round(CLEAN_MINUTES * paceOf(level));

// Menit jalan antara dua tempat { block, c, r }.
export function travelMinutes(a, b, level) {
  const tiles = Math.abs(a.c - b.c) + Math.abs(a.r - b.r) + (a.block === b.block ? 0 : BLOCK_PENALTY);
  return Math.max(1, Math.round(Math.min(TRAVEL_MAX, Math.max(TRAVEL_MIN, tiles)) * paceOf(level)));
}

// Tempat adegan kejadian: di depan komplek pertama.
export const INCIDENT_AT = { block: 0, c: Math.floor(BW / 2), r: BH };

const at = (plot, st) => ({ block: blockOf(plot), c: st.c, r: st.r });

// Pos yang sedang ditingkatkan tetap bekerja di level lamanya; yang baru dibangun belum.
export const activePosts = (s, type) => s.stalls.flatMap((st, plot) => (st?.type === type && (!st.work || st.next) ? [{ st, plot }] : []));

function dispatch(s, st, plot) {
  const taken = new Set(activePosts(s, 'sampah').map(p => p.st.job?.plot));
  let target = -1;
  s.stalls.forEach((o, i) => {
    if (isStall(o) && GOODS[o.type].food && o.kondisi < CLEAN_BELOW && !taken.has(i) && (target < 0 || o.kondisi < s.stalls[target].kondisi)) target = i;
  });
  if (target < 0) return;
  const trip = travelMinutes(at(plot, st), at(target, s.stalls[target]), st.level);
  st.job = { plot: target, type: s.stalls[target].type, trip, walk: trip, work: workMinutes(st.level) };
}

// Dipanggil sekali tiap menit game.
export function officersTick(s, events) {
  for (const { st, plot } of activePosts(s, 'sampah')) {
    const job = st.job;
    if (!job) { dispatch(s, st, plot); continue; }
    const target = s.stalls[job.plot];
    if (!isStall(target) || target.type !== job.type || target.kondisi >= 100) { delete st.job; continue; }
    if (job.walk > 0) job.walk--;
    else if (--job.work <= 0) {
      target.kondisi = 100;
      delete st.job;
      events.push({ kind: 'cleaned', plot: job.plot });
    }
  }
  const guard = s.incident?.guard;
  if (guard && s.time >= guard.at) {
    const done = resolve(s, 'satpam');
    if (done) events.push({ kind: 'guard', text: done.text });
    else delete s.incident.guard; // posnya sudah dibongkar
  }
}

// Satpam dari pos terdekat berangkat sendiri kalau ada copet.
export function sendGuard(s) {
  if (s.incident?.type !== 'copet') return;
  const best = activePosts(s, 'keamanan')
    .map(({ st, plot }) => ({ plot, trip: travelMinutes(at(plot, st), INCIDENT_AT, st.level) }))
    .sort((a, b) => a.trip - b.trip)[0];
  if (best) s.incident.guard = { ...best, at: s.time + best.trip };
}
