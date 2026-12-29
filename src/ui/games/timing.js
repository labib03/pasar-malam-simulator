// Ketepatan waktu dan tangan: Pancing Ikan, Balik Martabak, Kipas Sate, Putar Gulali, Pukul Lonceng, Rem Bianglala.
import { sfx } from '../../audio.js';
import { COLORS, H, W, arrows, bar, board, booth, clamp, disc, gauge, loop, pic, press, rand, shuffle, text } from './kit.js';

function pancing(g) {
  const { el, ctx } = board(g, 'Kolam dengan pelampung; bayangan ikan mendekat bergantian');
  const zone = [0.35 + g.level * 0.02, 0.69 - g.level * 0.02], real = 0.75 - g.level * 0.25;
  const visits = shuffle([1, 1, 2, 3]);
  let bait = 2, fish = null, tension = 0.5, slack = false, reel = 0, holding = false, t = 0, over = false;
  const names = ['', 'kecil', 'sedang', 'besar'];
  // Tiap ikan: beberapa goyangan palsu, lalu satu tarikan asli.
  const next = () => {
    if (!bait || !visits.length) { over = true; g.hint(bait ? 'Semua ikan sudah lewat.' : 'Umpannya habis.'); return g.finish(0); }
    const size = visits.pop();
    fish = { size, state: 'near', t: 0, dips: [...Array(Math.floor(rand(0, 3))).fill(false), true], gap: rand(1, 1.8) };
    g.hint(`Umpan: ${bait}. Bayangan ikan ${names[size]} mendekat.`);
  };
  const lose = why => { bait--; sfx('no'); fish = null; holding = false; g.hint(why); setTimeout(() => { if (!g.signal.aborted) next(); }, 1100); };
  press(g, 'Tarik', () => {
    holding = true;
    if (!fish || over || fish.state === 'reel') return;
    if (fish.state === 'dip' && fish.dips[0]) {
      fish.state = 'reel'; tension = 0.5; reel = 0; slack = false; sfx('coin');
      g.hint('Kena! Tahan dan lepas, jaga tegangan di zona hijau.');
    } else lose('Terlalu cepat, umpannya lepas.');
  }, () => { holding = false; }, el);
  next();
  loop(g, dt => {
    t += dt;
    let sink = Math.sin(t * 2) * 1.5;
    if (fish && !over) {
      fish.t += dt;
      if (fish.state === 'near' && fish.t > fish.gap) { fish.state = 'dip'; fish.t = 0; }
      else if (fish.state === 'dip') {
        const wasReal = fish.dips[0];
        sink = wasReal ? 22 : Math.sin(fish.t * 26) * 4 + 4;
        if (fish.t > (wasReal ? real : 0.5)) {
          fish.dips.shift();
          fish.state = 'near'; fish.t = 0; fish.gap = rand(0.7, 1.7);
          if (wasReal) next();
        }
      } else if (fish.state === 'reel') {
        const tug = Math.sin(t * (2 + fish.size * 0.7)) * 0.2 * fish.size + Math.sin(t * 5.3) * 0.12;
        tension += ((holding ? 0.62 : -0.62) + tug) * dt;
        const inside = tension >= zone[0] && tension <= zone[1];
        if (!inside && fish.t > 1) slack = true;
        reel += (inside ? 0.2 : -0.08) * dt;
        reel = Math.max(0, reel);
        if (tension >= 1) lose('Talinya putus!');
        else if (tension <= 0) lose('Talinya kendur, ikannya lepas.');
        else if (reel >= 1) {
          over = true;
          g.hint(`Dapat ikan ${names[fish.size]}!`);
          g.finish(fish.size === 3 ? (slack ? 0.9 : 1) : fish.size === 2 ? 0.75 : 0.45);
        }
      }
    }
    booth(ctx, 90);
    ctx.fillStyle = '#2f7fa3';
    ctx.fillRect(0, 104, W, H - 104);
    ctx.fillStyle = 'rgb(255 255 255 / .12)';
    for (let n = 0; n < 7; n++) ctx.fillRect((n * 61 + t * 12) % (W + 40) - 40, 120 + n * 21, 34, 3);
    const x = W / 2 - 20;
    if (fish) {
      const near = fish.state === 'reel' ? 0 : fish.state === 'near' ? Math.max(0, 40 - fish.t * 40) : 0, s = 12 + fish.size * 8;
      const sway = fish.state === 'reel' ? Math.sin(t * 5) * 24 * (1 - reel) : 0;
      ctx.fillStyle = 'rgb(16 40 60 / .55)';
      ctx.beginPath(); ctx.ellipse(x + 14 + near + sway, 196 - reel * 40, s, s * 0.42, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 10 + near + sway + s, 196 - reel * 40); ctx.lineTo(x + 26 + near + sway + s, 186 - reel * 40); ctx.lineTo(x + 26 + near + sway + s, 206 - reel * 40); ctx.fill();
    }
    pic(ctx, 'walker3_0', 54, 108, 74);
    ctx.beginPath(); ctx.moveTo(66, 74); ctx.lineTo(118, 30); ctx.strokeStyle = COLORS.wood; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(118, 30); ctx.lineTo(x, 146 + sink); ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 1; ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, 158); ctx.clip(); // yang di bawah air tidak terlihat
    disc(ctx, x, 150 + sink, 10, COLORS.red);
    bar(ctx, x - 10, 136 + sink, 20, 11, '#fff');
    ctx.restore();
    if (fish?.state === 'dip' && fish.dips[0]) text(ctx, '!', x, 126, 30, COLORS.gold);
    if (fish?.state === 'reel') {
      gauge(ctx, W - 40, 116, 18, 130, zone, tension);
      bar(ctx, 24, H - 20, 220, 10, '#40294a');
      if (reel > 0.03) bar(ctx, 24, H - 20, 220 * clamp(reel), 10, COLORS.gold);
    }
  });
}

function martabak(g) {
  const { el, ctx, at } = board(g, 'Tiga wajan martabak dengan jarum kematangan');
  const near = 0.055 - g.level * 0.02;
  const pans = shuffle([0.17, 0.23, 0.31]).map((rate, n) => ({ x: 62 + n * 108, rate: rate * (1 + g.level * 0.4), v: 0, phase: rand(0, 6), done: null }));
  let t = 0;
  const lift = n => {
    const p = pans[n];
    if (p.done !== null) return;
    const miss = Math.abs(p.v - 1);
    p.done = p.v > 1.5 ? 0 : miss <= near ? 1 : miss <= near * 3 ? 0.65 : miss <= near * 5 ? 0.3 : 0;
    sfx(p.done === 1 ? 'coin' : p.done ? 'tap' : 'no');
    g.hint(`Wajan ${n + 1}: ${p.done === 1 ? 'keemasan!' : p.v < 1 ? 'terlalu cepat' : 'terlalu lama'}${p.done === 0.65 ? ', tapi masih enak' : ''}.`);
    if (pans.every(q => q.done !== null)) g.finish(pans.reduce((sum, q) => sum + q.done, 0) / 3);
  };
  el.addEventListener('pointerdown', e => { const { x } = at(e); lift(clamp(Math.floor(x / (W / 3)), 0, 2)); }, { signal: g.signal });
  pans.forEach((_, n) => press(g, `Angkat ${n + 1}`, () => lift(n)));
  g.hint('Apinya tidak rata: kecepatan matangnya naik turun.');
  loop(g, dt => {
    t += dt;
    booth(ctx);
    pans.forEach((p, n) => {
      if (p.done === null) { p.v += p.rate * (1 + 0.45 * Math.sin(t * 1.7 + p.phase)) * dt; if (p.v > 1.5) lift(n); }
      const k = clamp(p.v), burn = clamp((p.v - 1) * 2), y = p.done === null ? 176 : 168;
      disc(ctx, p.x, 180, 47, '#2a2230');
      disc(ctx, p.x, y, 36, `rgb(${250 - burn * 190} ${235 - k * 65 - burn * 130} ${200 - k * 135 - burn * 40})`);
      for (let b = 0; b < 7; b++) disc(ctx, p.x + Math.cos(b * 2.4) * (8 + b * 3), y + Math.sin(b * 2.4) * (8 + b * 3), 1 + k * 2.4, 'rgb(90 50 20 / .35)', null);
      // Busur kematangan: garis emas = pas.
      const a = v => Math.PI * (1 + v / 1.5);
      ctx.lineWidth = 8; ctx.strokeStyle = '#40294a'; ctx.beginPath(); ctx.arc(p.x, 108, 34, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = COLORS.gold; ctx.beginPath(); ctx.arc(p.x, 108, 34, a(1 - near), a(1 + near)); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = COLORS.cream; ctx.beginPath(); ctx.moveTo(p.x, 108); ctx.lineTo(p.x + Math.cos(a(p.v)) * 38, 108 + Math.sin(a(p.v)) * 38); ctx.stroke();
      text(ctx, p.done === null ? n + 1 : p.done === 1 ? '★' : p.done ? '✓' : '✕', p.x, 252, 18);
    });
  });
}

function sate(g) {
  const { el, ctx } = board(g, 'Panggangan sate dengan meteran panas');
  const half = 0.17 - g.level * 0.02, need = 11;
  let heat = 0.12, speed = 0, t = 0, inside = 0, outside = 0, begun = false, fan = 0, over = false;
  press(g, 'Kipas', () => { speed = 0.44; fan = 1; }, undefined, el);
  g.hint('Kipas sampai bara masuk zona hijau. Penilaian dimulai saat itu.');
  loop(g, dt => {
    t += dt;
    const mid = 0.55 + Math.sin(t * 0.75) * 0.17, zone = [mid - half, mid + half];
    if (!over) {
      speed -= 1.25 * dt;
      heat += speed * dt;
      if (heat <= 0) { heat = 0; speed = 0; }
      if (heat >= 1) { heat = 1; speed = Math.min(0, speed); }
      const ok = heat >= zone[0] && heat <= zone[1];
      if (ok && !begun) { begun = true; g.hint('Pertahankan sampai satenya matang.'); }
      if (begun) ok ? inside += dt : outside += dt;
      if (inside >= need || outside >= need) { over = true; g.finish(outside ? Math.min(0.95, inside / (inside + outside)) : 1); }
    }
    fan = Math.max(0, fan - dt * 5);
    booth(ctx);
    bar(ctx, 34, 176, 220, 44, '#3a3038');
    for (let n = 0; n < 11; n++) disc(ctx, 48 + n * 19, 190 + (n % 2) * 8, 9, `rgb(${90 + heat * 165} ${40 + heat * 90} 30)`, null);
    const cook = inside / need;
    for (let n = 0; n < 5; n++) {
      bar(ctx, 58 + n * 40, 118, 4, 74, '#d9b27a', null);
      for (let m = 0; m < 3; m++) bar(ctx, 50 + n * 40, 122 + m * 17, 20, 14, `rgb(${235 - cook * 115} ${170 - cook * 105} ${150 - cook * 110})`);
    }
    ctx.save(); ctx.translate(268, 214); ctx.rotate(-0.5 + fan * 0.6); bar(ctx, -5, -14, 10, 34, COLORS.wood); disc(ctx, 0, -32, 24, '#e6c27d'); ctx.restore();
    gauge(ctx, W - 32, 50, 16, 160, zone, heat);
    bar(ctx, 34, H - 20, 220, 10, '#40294a');
    if (cook > 0.03) bar(ctx, 34, H - 20, 220 * clamp(cook), 10, COLORS.gold);
  });
}

function gulali(g) {
  const { el, ctx, at } = board(g, 'Mesin gulali dengan meteran kecepatan putar');
  const cx = 150, cy = 146, target = 1.1, band = 0.3 - g.level * 0.1, need = 9;
  let last = null, moved = 0, queued = 0, speed = 0, angle = 0, inside = 0, outside = 0, begun = false, over = false, key = -1;
  const turn = (p, first) => {
    const a = Math.atan2(p.y - cy, p.x - cx);
    if (!first && last !== null) moved += Math.atan2(Math.sin(a - last), Math.cos(a - last));
    last = a;
  };
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); turn(at(e), true); }, { signal: g.signal });
  el.addEventListener('pointermove', e => { if (last !== null) turn(at(e)); }, { signal: g.signal });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => { last = null; }, { signal: g.signal });
  arrows(g, (dx, dy, repeat) => {
    const now = dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3;
    if (repeat || now === key) return;
    if (key < 0 || now === (key + 1) % 4) queued += Math.PI / 2;
    key = now;
  });
  g.hint('Putar sampai jarum masuk zona hijau. Penilaian dimulai saat itu.');
  loop(g, dt => {
    if (dt && !over) {
      const step = Math.min(queued, queued * dt * 5);
      queued -= step;
      const delta = Math.abs(moved + step);
      angle += moved + step;
      moved = 0;
      speed += (delta / dt / (Math.PI * 2) - speed) * Math.min(1, dt * 3.5);
      const ok = Math.abs(speed - target) <= band;
      if (ok && !begun) { begun = true; g.hint('Pas! Pertahankan kecepatannya.'); }
      if (begun) ok ? inside += dt : outside += dt;
      const share = inside / (inside + outside || 1);
      if (inside >= need || outside >= need) { over = true; g.finish(share >= 0.96 ? 1 : share); }
    }
    booth(ctx);
    disc(ctx, cx, cy, 88, '#b9c4cf');
    disc(ctx, cx, cy, 72, '#7d8894');
    const size = 12 + clamp(inside / need) * 44, wobble = 2 + (outside / need) * 14;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle);
    for (let n = 0; n < 9; n++) disc(ctx, Math.cos(n * 0.7) * size * 0.5, Math.sin(n * 0.7) * size * 0.5, size * 0.55 + Math.sin(n * 2.1) * wobble, n % 2 ? '#ffb3d1' : '#ff9cc4', null);
    bar(ctx, -3, -4, 6, 92, '#d9b27a');
    ctx.restore();
    gauge(ctx, W - 48, 50, 18, 170, [(target - band) / 2.2, (target + band) / 2.2], speed / 2.2);
  });
}

function lonceng(g) {
  const { el, ctx } = board(g, 'Menara lonceng dengan meteran tenaga yang naik turun');
  const near = 0.07 - g.level * 0.03;
  let t = 0, hits = [], puck = null, rest = 0;
  const power = () => { const k = (t * (0.62 + hits.length * 0.22)) % 1; return 1 - Math.abs(k * 2 - 1); };
  press(g, 'Pukul!', () => {
    if (puck || hits.length === 3) return;
    puck = { to: power(), t: 0 };
    sfx('tap');
  }, undefined, el);
  g.hint('Pukulan 1 dari 3.');
  loop(g, dt => {
    if (!puck) t += dt;
    else if ((puck.t += dt * 1.6) >= 1 && !rest) {
      rest = 1;
      const v = puck.to;
      hits.push(v >= 1 - near ? 1 : v >= 0.82 ? 0.7 : v >= 0.6 ? 0.4 : 0);
      sfx(hits.at(-1) === 1 ? 'fanfare' : 'tap');
      if (hits.length === 3) g.finish(hits.reduce((a, b) => a + b) / 3);
      else g.hint(`${hits.at(-1) === 1 ? 'Teng! ' : ''}Pukulan ${hits.length + 1} dari 3.`);
    } else if (puck.t > 1.5 && hits.length < 3) { puck = null; rest = 0; t = 0; }
    booth(ctx);
    bar(ctx, 146, 48, 34, 176, COLORS.cream);
    for (let n = 1; n < 8; n++) bar(ctx, 146, 48 + n * 22, 34, 2, COLORS.dark, null);
    disc(ctx, 163, 40, 19, hits.at(-1) === 1 && puck ? '#ffe58a' : COLORS.gold);
    const k = puck ? Math.sin(Math.min(1, puck.t) * Math.PI / 2) : 0;
    bar(ctx, 142, 214 - k * (puck?.to ?? 0) * 160, 42, 12, COLORS.red);
    pic(ctx, 'cast_badut_4', 74, H - 14, 104);
    gauge(ctx, 262, 50, 26, 176, [1 - near, 1], puck ? puck.to : power());
    hits.forEach((h, n) => text(ctx, h === 1 ? '★' : h ? '✓' : '✕', 222, 100 + n * 34, 24));
  });
}

function bianglala(g) {
  const { el, ctx } = board(g, 'Bianglala berputar; kabin emas harus berhenti di pintu bawah');
  const cx = W / 2, cy = 126, R = 84, N = 8, slow = 0.9, door = Math.PI / 2;
  let angle = rand(0, 6), w = 0, target = 0, braking = false, wait = 0, scores = [];
  const start = () => {
    w = rand(0.85, 1.15) * (1 + g.level * 0.5) + scores.length * 0.15;
    target = (target + 3) % N;
    braking = false;
    g.hint(`Kabin ${scores.length + 1} dari 3. Rem sebelum kabin emas sampai di pintu.`);
  };
  press(g, 'Rem', () => { if (!wait && scores.length < 3) { if (!braking) sfx('tap'); braking = true; } }, undefined, el);
  start();
  loop(g, dt => {
    if (wait) { if ((wait -= dt) <= 0) { wait = 0; if (scores.length < 3) start(); } }
    else if (scores.length < 3) {
      if (braking) w = Math.max(0, w - slow * dt);
      angle += w * dt;
      if (braking && !w) {
        const a = angle + (target / N) * Math.PI * 2 - door, off = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI;
        scores.push(off <= 5 - g.level * 1.5 ? 1 : off <= 13 ? 0.7 : off <= 24 ? 0.4 : 0);
        sfx(scores.at(-1) === 1 ? 'coin' : scores.at(-1) ? 'tap' : 'no');
        g.hint(`${scores.at(-1) === 1 ? 'Pas di pintu!' : `Meleset ${Math.round(off)} derajat.`}`);
        wait = 1.2;
        if (scores.length === 3) g.finish(scores.reduce((x, y) => x + y) / 3);
      }
    }
    booth(ctx);
    ctx.strokeStyle = COLORS.cream; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx - 46, H - 34); ctx.lineTo(cx, cy); ctx.lineTo(cx + 46, H - 34); ctx.stroke();
    disc(ctx, cx, cy, R, null, COLORS.red, 5);
    for (let n = 0; n < N; n++) {
      const a = angle + (n / N) * Math.PI * 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.strokeStyle = 'rgb(255 241 208 / .5)'; ctx.lineWidth = 2; ctx.stroke();
    }
    for (let n = 0; n < N; n++) {
      const a = angle + (n / N) * Math.PI * 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      bar(ctx, x - 11, y - 9, 22, 20, n === target ? COLORS.gold : COLORS.blue, n === target ? '#fff' : COLORS.ink);
      if (n === target) text(ctx, '★', x, y + 7, 14, COLORS.ink);
    }
    disc(ctx, cx, cy, 9, COLORS.gold);
    ctx.strokeStyle = COLORS.green; ctx.lineWidth = 4; ctx.strokeRect(cx - 16, cy + R - 14, 32, 30);
    text(ctx, 'PINTU', cx, H - 12, 13);
    scores.forEach((s, n) => text(ctx, s === 1 ? '★' : s ? '✓' : '✕', 30, 80 + n * 30, 22));
  });
}

export const timing = { pancing, martabak, sate, gulali, lonceng, bianglala };
