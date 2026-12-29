// Bidik dan lempar: Lempar Kaleng, Lempar Gelang, Balon Panah.
import { sfx } from '../../audio.js';
import { topple } from '../../rules/minigames.js';
import { COLORS, H, W, arrows, bar, board, booth, clamp, disc, loop, pic, press, rand, text } from './kit.js';

function kaleng(g) {
  const { el, ctx } = board(g, 'Piramida sepuluh kaleng dan bidikan yang berayun');
  const cans = [4, 3, 2, 1].flatMap((n, row) => Array.from({ length: n }, (_, col) => ({ row, col, up: true, x: W / 2 + (col - (n - 1) / 2) * 36, y: 206 - row * 38, drop: 0, spin: rand(-3, 3) })));
  const speed = 1.5 + g.level * 0.9;
  let t = rand(0, 6), balls = 3, ball = null;
  const aimAt = () => ({ x: W / 2 + Math.sin(t * speed) * 118, y: 152 + Math.sin(t * speed * 0.63 + 1) * 72 });
  const down = () => cans.filter(c => !c.up).length;
  const say = () => g.hint(`Bola: ${balls}. Kaleng roboh: ${down()} dari 10.`);
  press(g, 'Lempar', () => {
    if (ball || !balls || down() === 10) return;
    ball = { ...aimAt(), t: 0 };
    balls--;
    sfx('tap');
  }, undefined, el);
  say();
  const land = () => {
    cans.forEach(c => { if (c.up && Math.hypot(c.x - ball.x, c.y - ball.y) < 27) c.up = false; });
    topple(cans);
    ball = null;
    say();
    const fell = down();
    if (fell === 10) g.finish(balls ? 1 : 0.95);
    else if (!balls) g.finish(fell / 10);
  };
  loop(g, dt => {
    if (ball) { if ((ball.t += dt * 4) >= 1) land(); } else t += dt;
    booth(ctx);
    bar(ctx, 70, 225, 200, 12, COLORS.dark);
    for (const c of cans) {
      if (!c.up) c.drop += dt;
      ctx.save();
      ctx.translate(c.x + c.spin * c.drop * 30, c.y + c.drop ** 2 * 420);
      ctx.rotate(c.spin * c.drop);
      bar(ctx, -15, -18, 30, 36, c.row % 2 ? '#c9d3dc' : COLORS.gold);
      bar(ctx, -15, -7, 30, 13, COLORS.red, null);
      ctx.restore();
    }
    if (ball) disc(ctx, W / 2 + (ball.x - W / 2) * ball.t, H + (ball.y - H) * ball.t, 20 - ball.t * 9, '#d6e94c');
    else if (balls && down() < 10) {
      const a = aimAt();
      disc(ctx, a.x, a.y, 14, null, COLORS.cream, 3);
      disc(ctx, a.x, a.y, 3, COLORS.red, null);
    }
  });
}

function gelang(g) {
  const { el, ctx, at } = board(g, 'Sembilan botol dalam tiga baris. Baris terjauh bernilai tiga.');
  const from = { x: W / 2, y: H - 22 };
  const bottles = [[196, 14, 1], [132, 12, 2], [78, 9, 3]].flatMap(([y, near, worth]) => [-1, 0, 1].map(n => ({ x: W / 2 + n * (worth === 3 ? 74 : 92), y, near, worth, ring: false })));
  const gust = 14 + g.level * 12, marks = [];
  let rings = 3, points = 0, pull = { x: 0, y: 0 }, grab = null, ring = null, wind = 0;
  const blow = () => {
    wind = Math.round(rand(-gust, gust));
    g.hint(`Gelang: ${rings}. Angin ${wind ? `${Math.abs(wind)} ke ${wind > 0 ? 'kanan' : 'kiri'}` : 'tenang'}.`);
  };
  const toss = () => {
    if (ring || !rings || Math.hypot(pull.x, pull.y) < 12) return;
    ring = { x: from.x - pull.x * 2 + wind, y: from.y - pull.y * 2, t: 0 };
    rings--;
    sfx('tap');
  };
  el.addEventListener('pointerdown', e => { if (!ring) { grab = at(e); pull = { x: 0, y: 0 }; el.setPointerCapture(e.pointerId); } }, { signal: g.signal });
  el.addEventListener('pointermove', e => { if (grab) { const p = at(e); pull = { x: p.x - grab.x, y: p.y - grab.y }; } }, { signal: g.signal });
  el.addEventListener('pointerup', () => { if (grab) { grab = null; toss(); } }, { signal: g.signal });
  arrows(g, (dx, dy) => { pull = { x: pull.x - dx * 2, y: clamp(pull.y - dy * 2, 0, 125) }; });
  press(g, 'Lempar', toss);
  blow();
  const land = () => {
    const hit = bottles.find(b => !b.ring && Math.hypot(b.x - ring.x, b.y - ring.y) < b.near);
    if (hit) { hit.ring = true; points += hit.worth; sfx('coin'); } else { marks.push(ring); sfx('no'); }
    ring = null;
    if (rings) blow();
    else { g.hint(`Nilai ${points} dari 9.`); g.finish(points / 9); }
  };
  loop(g, dt => {
    booth(ctx, 52);
    marks.forEach(m => disc(ctx, m.x, m.y, 7, null, 'rgb(255 241 208 / .35)'));
    for (const b of bottles) {
      const size = 1.25 - b.worth * 0.2;
      disc(ctx, b.x, b.y, 15 * size, 'rgb(0 0 0 / .25)', null);
      bar(ctx, b.x - 9 * size, b.y - 34 * size, 18 * size, 38 * size, ['', '#4f9a6a', '#3d7cc9', COLORS.gold][b.worth]);
      bar(ctx, b.x - 4 * size, b.y - 48 * size, 8 * size, 16 * size, ['', '#4f9a6a', '#3d7cc9', COLORS.gold][b.worth]);
      text(ctx, b.worth, b.x, b.y - 10 * size, 13 * size, '#fff');
      if (b.ring) { ctx.beginPath(); ctx.ellipse(b.x, b.y, 17 * size, 7 * size, 0, 0, 7); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 4; ctx.stroke(); }
    }
    if (!ring && rings) {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(from.x - pull.x * 0.6, from.y - pull.y * 0.6);
      ctx.strokeStyle = COLORS.cream;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, from.x, from.y, 16, null, COLORS.red, 6);
    }
    if (ring) {
      ring.t += dt * 1.8;
      const k = Math.min(1, ring.t);
      disc(ctx, from.x + (ring.x - from.x) * k, from.y + (ring.y - from.y) * k - Math.sin(k * Math.PI) * 46, 16 - k * 4, null, COLORS.red, 5);
      if (k === 1) land();
    }
  });
}

function balon(g) {
  const { el, ctx, at } = board(g, 'Balon warna dan balon hitam yang bergerak mendatar');
  const from = { x: W / 2, y: H - 14 }, hues = [COLORS.red, COLORS.gold, COLORS.green, COLORS.blue, COLORS.purple];
  const rows = [48, 78, 108, 138, 168, 198];
  const spawn = (row, bad, x = Math.random() < 0.5 ? -20 : W + 20) => ({ y: rows[row], row, bad, x, v: rand(42, 78) * (1 + g.level * 0.6) * (x > W / 2 ? -1 : 1), color: hues[row % 5], pop: 0 });
  const balloons = rows.map((_, row) => spawn(row, row === 1 || row === 4, rand(40, W - 40)));
  let left = 8, hits = 0, bad = 0, dart = null, aim = { x: W / 2, y: 120 }, keys = false;
  const say = () => g.hint(`Panah: ${left}. Kena: ${hits}.`);
  const shoot = p => {
    if (dart || !left) return;
    left--;
    dart = { ...p, t: 0, time: Math.hypot(p.x - from.x, p.y - from.y) / 330 };
    sfx('tap');
  };
  el.addEventListener('pointerdown', e => { keys = false; shoot(at(e)); }, { signal: g.signal });
  arrows(g, (dx, dy) => { keys = true; aim = { x: clamp(aim.x + dx * 9, 10, W - 10), y: clamp(aim.y + dy * 9, 30, 215) }; });
  press(g, 'Lepas panah', () => { keys = true; shoot(aim); });
  say();
  loop(g, dt => {
    booth(ctx);
    balloons.forEach((b, n) => {
      if (b.pop) { if ((b.pop += dt) > 0.5) balloons[n] = spawn(b.row, b.bad); return; }
      b.x += b.v * dt;
      if (b.x < -24 || b.x > W + 24) balloons[n] = spawn(b.row, b.bad);
    });
    for (const b of balloons) {
      if (b.pop) { disc(ctx, b.x, b.y, 14 + b.pop * 30, null, b.bad ? '#000' : b.color, 3); continue; }
      ctx.beginPath(); ctx.moveTo(b.x, b.y + 15); ctx.lineTo(b.x - b.v * 0.06, b.y + 27); ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 1; ctx.stroke();
      disc(ctx, b.x, b.y, 15, b.bad ? '#17131f' : b.color, b.bad ? '#fff' : COLORS.ink);
      if (b.bad) text(ctx, '✕', b.x, b.y + 5, 14, '#fff');
      else disc(ctx, b.x - 5, b.y - 5, 3, 'rgb(255 255 255 / .7)', null);
    }
    if (keys && !dart) disc(ctx, aim.x, aim.y, 11, null, COLORS.cream, 3);
    pic(ctx, 'cast_badut_4', 28, H - 4, 62);
    if (!dart) return;
    dart.t += dt / dart.time;
    const k = Math.min(1, dart.t), x = from.x + (dart.x - from.x) * k, y = from.y + (dart.y - from.y) * k;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (dart.x - from.x) * 0.08, y - (dart.y - from.y) * 0.08 + 6); ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 4; ctx.stroke();
    if (k < 1) return;
    const hit = balloons.find(b => !b.pop && Math.hypot(b.x - x, b.y - y) < 17);
    if (hit) { hit.pop = 0.01; if (hit.bad) bad++; else hits++; }
    sfx(hit && !hit.bad ? 'coin' : 'no');
    dart = null;
    say();
    if (!left) g.finish(clamp((hits - bad * 2) / 8));
  });
}

export const aim = { kaleng, gelang, balon };
