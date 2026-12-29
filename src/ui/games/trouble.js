// Menangani masalah sendiri: Cari Anak Hilang, Kejar Copet, Sambung Kabel, Periksa Uang Palsu, Padamkan Api.
import { sfx } from '../../audio.js';
import { CABLE_COLS, CABLE_ROWS, flow, ladderExit, makeCables } from '../../rules/minigames.js';
import { COLORS, H, W, arrows, bar, board, booth, clamp, disc, loop, pic, pick, press, rand, shuffle, text, wait } from './kit.js';

const grid = (g, className, label) => {
  const box = Object.assign(document.createElement('div'), { className });
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  g.stage.append(box);
  return box;
};

const SHIRTS = { merah: '#d8453b', kuning: '#ffbd3e', hijau: '#3f9d5c', biru: '#3d7cc9' };
const HATS = { 'topi merah': '#d8453b', 'topi biru': '#3d7cc9', 'tanpa topi': '' };
const THINGS = ['balon', 'permen', 'tangan kosong'];

const kid = ({ shirt, hat, thing }, skin) => `<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M17 48v9M31 48v9" stroke="#3b2320" stroke-width="5" stroke-linecap="round"/>
<rect x="11" y="28" width="26" height="24" rx="8" fill="${SHIRTS[shirt]}" stroke="#3b2320" stroke-width="2"/><circle cx="24" cy="18" r="12" fill="${skin}" stroke="#3b2320" stroke-width="2"/>
<circle cx="20" cy="19" r="1.6"/><circle cx="28" cy="19" r="1.6"/><path d="M21 24q3 2 6 0" stroke="#3b2320" fill="none" stroke-width="1.5"/>
${HATS[hat] ? `<path d="M11 14a13 12 0 0 1 26 0h6v3H11z" fill="${HATS[hat]}" stroke="#3b2320" stroke-width="2"/>` : '<path d="M12 14a12 12 0 0 1 24 0q-12-6-24 0z" fill="#3b2320"/>'}
${thing === 'balon' ? '<path d="M40 40V16" stroke="#3b2320"/><circle cx="41" cy="9" r="6.5" fill="#8a4fb0" stroke="#3b2320" stroke-width="1.5"/>' : thing === 'permen' ? '<path d="M41 44V32" stroke="#fff" stroke-width="2.5"/><circle cx="41" cy="29" r="5.5" fill="#ff9cc4" stroke="#3b2320" stroke-width="1.5"/>' : ''}</svg>`;

function anak(g) {
  const every = Object.keys(SHIRTS).flatMap(shirt => Object.keys(HATS).flatMap(hat => THINGS.map(thing => ({ shirt, hat, thing }))));
  const wanted = pick(every), same = (a, b) => ['shirt', 'hat', 'thing'].filter(k => a[k] === b[k]).length;
  // Paling banyak yang mirip: dua dari tiga cirinya sama.
  const alike = shuffle(every.filter(k => same(k, wanted) === 2)), others = shuffle(every.filter(k => same(k, wanted) < 2));
  const crowd = shuffle([wanted, ...alike, ...alike, ...others].slice(0, 24 + (g.level > 0.5 ? 6 : 0)));
  const words = k => `baju ${k.shirt}, ${k.hat}, ${k.thing === 'tangan kosong' ? k.thing : `membawa ${k.thing}`}`;
  const box = grid(g, 'game-crowd', 'Anak-anak di keramaian');
  let tries = 2, over = false;
  const clue = () => g.hint(`Dicari: ${words(wanted)}. Kesempatan: ${tries}.`);
  crowd.forEach(k => {
    const b = document.createElement('button');
    b.innerHTML = kid(k, pick(['#f0c49a', '#d9a273', '#b97f55']));
    b.style.setProperty('--sway', `${rand(-5, 5)}px`);
    b.style.animationDelay = `${rand(-3, 0)}s`;
    b.setAttribute('aria-label', words(k));
    b.onclick = () => {
      if (over) return;
      if (k === wanted) { over = true; b.classList.add('right'); sfx('coin'); g.hint('Ketemu!'); return g.finish(1); }
      b.disabled = true;
      sfx('no');
      if (--tries) return clue();
      over = true;
      box.children[crowd.indexOf(wanted)].classList.add('right');
      g.hint('Bukan dia. Yang ditandai anak yang dicari.');
      g.finish(0);
    };
    box.append(b);
  });
  clue();
}

function copet(g) {
  const { ctx } = board(g, 'Lima lorong yang dihubungkan jembatan; copet mulai dari atas');
  const lanes = 5, count = 9 + Math.round(g.level * 5), x = n => 50 + n * 60, top = 66, end = 226;
  let rungs, start, guess = null, runner, round = 0;
  const y = n => top + ((n + 0.7) / (count + 0.4)) * (end - top);
  const fresh = () => {
    rungs = [];
    while (rungs.length < count) { const next = pick([0, 1, 2, 3]); if (next !== rungs.at(-1)) rungs.push(next); }
    start = pick([0, 1, 2, 3, 4]);
    guess = null;
    runner = null;
    g.hint(`Copet ${round + 1} dari 2. Di pintu mana ia keluar?`);
  };
  const run = n => {
    if (guess !== null) return;
    guess = n;
    // Jalur sungguhan: turun, menyeberang di tiap jembatan yang disentuh.
    const path = [{ x: x(start), y: top }];
    let lane = start;
    rungs.forEach((left, row) => {
      const next = ladderExit([left], lane);
      if (next !== lane) path.push({ x: x(lane), y: y(row) }, { x: x(next), y: y(row) });
      lane = next;
    });
    path.push({ x: x(lane), y: end });
    runner = { path, at: 0, x: path[0].x, y: path[0].y, exit: lane };
  };
  for (let n = 0; n < lanes; n++) {
    const door = press(g, `${n + 1}`, () => run(n));
    door.className = '';
    door.setAttribute('aria-label', `Pintu ${n + 1}`);
  }
  fresh();
  loop(g, dt => {
    if (runner && runner.at < runner.path.length - 1) {
      let step = 230 * dt;
      while (step > 0 && runner.at < runner.path.length - 1) {
        const to = runner.path[runner.at + 1], gap = Math.hypot(to.x - runner.x, to.y - runner.y), k = gap ? Math.min(1, step / gap) : 1;
        runner.x += (to.x - runner.x) * k;
        runner.y += (to.y - runner.y) * k;
        step -= gap;
        if (k === 1) runner.at++;
      }
      if (runner.at === runner.path.length - 1) {
        const ok = runner.exit === guess;
        sfx(ok ? 'coin' : 'no');
        g.hint(ok ? 'Tercegat!' : `Lolos lewat pintu ${runner.exit + 1}.`);
        if (!ok || ++round === 2) g.finish(ok ? 1 : 0);
        else wait(g, 1000).then(fresh);
      }
    }
    booth(ctx, 30);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e6c27d';
    ctx.lineWidth = 11;
    for (let n = 0; n < lanes; n++) { ctx.beginPath(); ctx.moveTo(x(n), top); ctx.lineTo(x(n), end); ctx.stroke(); }
    rungs.forEach((left, row) => { ctx.beginPath(); ctx.moveTo(x(left), y(row)); ctx.lineTo(x(left + 1), y(row)); ctx.stroke(); });
    for (let n = 0; n < lanes; n++) {
      bar(ctx, x(n) - 15, end, 30, 24, guess === n ? COLORS.gold : COLORS.cream);
      text(ctx, n + 1, x(n), end + 18, 16, COLORS.ink);
    }
    if (guess !== null) pic(ctx, 'cast_satpam_4', x(guess), H, 56);
    pic(ctx, 'cast_maling_4', runner?.x ?? x(start), (runner?.y ?? top) + 8, 50);
  });
}

function kabel(g) {
  const puzzle = makeCables(Math.random, Math.round(6 - g.level * 4)), box = grid(g, 'game-cables', 'Papan kabel 5 kali 4');
  let turns = puzzle.turns, over = false;
  box.style.setProperty('--cols', CABLE_COLS);
  const mark = (name, row, side) => { const m = Object.assign(document.createElement('span'), { className: `end ${name}`, textContent: side }); m.style.gridRow = row + 1; m.style.gridColumn = name === 'plug' ? 1 : CABLE_COLS + 2; box.append(m); return m; };
  mark('plug', puzzle.from, '⚡');
  const lamp = mark('lamp', puzzle.to, '💡');
  const cells = puzzle.tiles.map((tile, n) => {
    const b = document.createElement('button');
    b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${tile.bend ? 'M20 0Q20 20 40 20' : 'M20 0V40'}"/></svg>`;
    b.style.gridColumn = (n % CABLE_COLS) + 2;
    b.style.gridRow = Math.floor(n / CABLE_COLS) + 1;
    b.turn = tile.rot;
    b.onclick = () => {
      if (over) return;
      tile.rot = (tile.rot + 1) % 4;
      b.turn++; // terus naik supaya putarannya tidak berbalik arah
      turns--;
      sfx('tap');
      draw();
    };
    box.append(b);
    return b;
  });
  const sides = ['atas', 'kanan', 'bawah', 'kiri'];
  const draw = () => {
    const { lit, done } = flow(puzzle);
    cells.forEach((b, n) => {
      const { bend, rot } = puzzle.tiles[n], open = bend ? [rot, (rot + 1) % 4] : [rot % 2, (rot % 2) + 2];
      b.firstElementChild.style.transform = `rotate(${b.turn * 90}deg)`;
      b.classList.toggle('lit', lit.includes(n));
      b.setAttribute('aria-label', `Baris ${Math.floor(n / CABLE_COLS) + 1} kolom ${(n % CABLE_COLS) + 1}: ${open.map(d => sides[d]).join(' ke ')}${lit.includes(n) ? ', beraliran' : ''}`);
    });
    g.hint(done ? 'Lampu menyala!' : `Sisa putaran: ${turns}.`);
    if (!done && turns) return;
    over = true;
    lamp.classList.toggle('on', done);
    sfx(done ? 'fanfare' : 'no');
    g.finish(done ? 1 : 0);
  };
  draw();
}

// Uang khayalan "Bank Lentera", bukan tiruan uang sungguhan.
const bill = ({ stars, side, moon, code }) => `<svg viewBox="0 0 100 56" aria-hidden="true"><rect x="1" y="1" width="98" height="54" rx="5" fill="#cfe6c9" stroke="#3b2320" stroke-width="2"/>
<rect x="${side === 'kiri' ? 12 : 82}" y="2" width="5" height="52" fill="#c98511"/><circle cx="50" cy="26" r="13" fill="#8fbf8a" stroke="#3b2320"/>
<path d="M${moon === 'kanan' ? '47 17a9 9 0 1 0 0 18a11 11 0 0 1 0-18' : '53 17a9 9 0 1 1 0 18a11 11 0 0 0 0-18'}" fill="#fff6e2"/>
<text x="24" y="14" font-size="8" text-anchor="start" fill="#3b2320">${'★'.repeat(stars)}</text><text x="50" y="50" font-size="8" text-anchor="middle" fill="#3b2320">${code}</text></svg>`;

function palsu(g) {
  const real = { stars: pick([3, 4]), side: pick(['kiri', 'kanan']), moon: pick(['kiri', 'kanan']) };
  const other = v => (v === 'kiri' ? 'kanan' : 'kiri');
  const flaws = shuffle([{ stars: real.stars + pick([-1, 1]) }, { side: other(real.side) }, { moon: other(real.moon) }, { swap: true }]).slice(0, 2);
  const notes = shuffle([...flaws.map(f => ({ ...real, ...f, fake: true })), ...Array.from({ length: 10 }, () => ({ ...real }))]);
  // Nomor seri asli selalu diawali LM; yang palsu bisa terbalik.
  notes.forEach(n => { n.code = `${n.swap ? 'ML' : 'LM'} ${Math.floor(rand(1000, 9999))}`; });
  const box = grid(g, 'game-bills', 'Dua belas lembar uang');
  let left = 2, misses = 0, over = false;
  const say = () => g.hint(`Lembar palsu tersisa: ${left}. ${misses ? 'Tidak boleh salah lagi.' : 'Boleh salah sekali.'}`);
  notes.forEach((n, i) => {
    const b = document.createElement('button');
    b.innerHTML = bill(n);
    b.setAttribute('aria-label', `Lembar ${i + 1}: ${n.stars} bintang, pita ${n.side}, bulan ${n.moon}, seri ${n.code}`);
    b.onclick = () => {
      if (over || b.disabled) return;
      b.disabled = true;
      b.classList.add(n.fake ? 'right' : 'wrong');
      sfx(n.fake ? 'coin' : 'no');
      if (n.fake) left--; else misses++;
      say();
      if (left && misses < 2) return;
      over = true;
      if (left) [...box.children].forEach((c, k) => notes[k].fake && c.classList.add('right'));
      g.hint(left ? 'Terlalu banyak salah. Yang ditandai lembar palsunya.' : 'Kedua lembar palsu ketemu!');
      g.finish(left ? 0 : 1);
    };
    box.append(b);
  });
  say();
}

function api(g) {
  const { el, ctx, at } = board(g, 'Lapak terbakar di beberapa titik; semprotan mengikuti jari');
  const cols = 7, rows = 4, cx = n => 38 + (n % cols) * 44, cy = n => 84 + Math.floor(n / cols) * 44;
  const fire = Array(cols * rows).fill(0);
  shuffle(fire.map((_, n) => n)).slice(0, 5).forEach(n => { fire[n] = rand(0.5, 0.8); });
  let foam = 1, on = false, aim = { x: W / 2, y: 150 }, t = 0, over = false;
  const move = e => { aim = at(e); };
  el.addEventListener('pointerdown', move, { signal: g.signal });
  el.addEventListener('pointermove', e => { if (on) move(e); }, { signal: g.signal });
  arrows(g, (dx, dy) => { aim = { x: clamp(aim.x + dx * 14, 10, W - 10), y: clamp(aim.y + dy * 14, 40, H - 10) }; });
  press(g, 'Semprot', () => { on = true; }, () => { on = false; }, el);
  g.hint('Isi tabung terbatas. Semprot hanya saat mengarah ke api.');
  const spread = 0.05 + g.level * 0.05;
  loop(g, dt => {
    t += dt;
    if (!over) {
      if (on && foam > 0) {
        foam = Math.max(0, foam - dt * 0.105);
        fire.forEach((v, n) => { if (v && Math.hypot(cx(n) - aim.x, cy(n) - aim.y) < 34) fire[n] = Math.max(0, v - dt * 1.25); });
      }
      fire.forEach((v, n) => {
        if (!v) return;
        fire[n] = Math.min(1, v + dt * 0.07);
        if (v > 0.75 && Math.random() < spread * dt * 4) {
          const beside = [n % cols ? n - 1 : -1, n % cols < cols - 1 ? n + 1 : -1, n - cols, n + cols].filter(k => k >= 0 && k < fire.length && !fire[k]);
          if (beside.length) fire[pick(beside)] = 0.2;
        }
      });
      const out = fire.every(v => !v);
      if (out || !foam) { over = true; g.hint(out ? 'Api padam!' : 'Tabungnya kosong, api masih menyala.'); sfx(out ? 'fanfare' : 'no'); g.finish(out ? 1 : 0); }
    }
    booth(ctx, 40);
    bar(ctx, 14, 56, W - 28, H - 70, '#a8693f');
    fire.forEach((v, n) => {
      if (!v) return;
      const size = 9 + v * 17, sway = Math.sin(t * 9 + n) * 3;
      disc(ctx, cx(n), cy(n) + 5, size, 'rgb(255 120 40 / .3)', null);
      for (const [k, color] of [[1, '#e8542a'], [0.6, COLORS.gold]]) {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(cx(n) + sway * k, cy(n) - size * 1.2 * k + 4);
        ctx.quadraticCurveTo(cx(n) + size * k, cy(n), cx(n) + size * 0.6 * k, cy(n) + 13); ctx.lineTo(cx(n) - size * 0.6 * k, cy(n) + 13);
        ctx.quadraticCurveTo(cx(n) - size * k, cy(n), cx(n) + sway * k, cy(n) - size * 1.2 * k + 4); ctx.fill();
      }
    });
    if (on && foam) for (let n = 0; n < 9; n++) disc(ctx, aim.x + rand(-24, 24), aim.y + rand(-24, 24), rand(5, 12), 'rgb(255 255 255 / .75)', null);
    disc(ctx, aim.x, aim.y, 34, null, 'rgb(255 255 255 / .6)');
    bar(ctx, 70, 30, 200, 12, '#40294a');
    if (foam > 0.03) bar(ctx, 70, 30, 200 * foam, 12, foam < 0.25 ? COLORS.red : '#9fd8ee');
  });
}

export const trouble = { anak, copet, kabel, palsu, api };
