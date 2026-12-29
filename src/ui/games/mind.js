// Ingatan dan hitungan: Pesanan Beruntun, Gelas Berputar, Irama Pengamen, Uang Kembalian.
import { sfx, tone } from '../../audio.js';
import { NOTES, fewestNotes } from '../../rules/minigames.js';
import { icon, rp } from '../dom.js';
import { choice, pick, shuffle, wait } from './kit.js';

const div = (className, ...nodes) => {
  const box = Object.assign(document.createElement('div'), { className });
  box.append(...nodes);
  return box;
};

const FOODS = [['Es Teh', 'icon_teh'], ['Gulali', 'icon_gula'], ['Cilok', 'icon_cilok'], ['Nasi Goreng', 'icon_beras'], ['Jagung', 'icon_jagung'], ['Bakso', 'icon_daging'], ['Sate', 'icon_ayam'], ['Martabak', 'icon_terigu']];

async function pesanan(g) {
  const show = div('game-slots'), menu = div('game-menu'), lengths = [3, 4, 5, 6].map(n => n + (g.level > 0.6 ? 1 : 0));
  const total = lengths.reduce((a, b) => a + b);
  g.stage.append(show, menu);
  let order = [], at = 0, right = 0, open = false, peeked = false, answered = () => {};
  const card = food => { const b = document.createElement('button'); b.append(icon(food[1], 34), food[0]); return b; };
  const buttons = shuffle(FOODS).map(food => {
    const b = card(food);
    b.onclick = () => {
      if (!open) return;
      const ok = order[at] === food;
      sfx(ok ? 'tap' : 'no');
      if (!ok) { open = false; g.hint(`Keliru, seharusnya ${order[at][0]}.`); return answered(); }
      show.children[at].replaceChildren(icon(food[1], 30));
      right++;
      if (++at === order.length) { open = false; g.hint('Pesanan lengkap!'); sfx('coin'); answered(); }
    };
    return b;
  });
  menu.append(...buttons);
  const enable = on => { open = on; buttons.forEach(b => { b.disabled = !on; }); peek.disabled = !on; };
  const blank = () => show.replaceChildren(...order.map((food, n) => div('slot', ...(n < at ? [icon(food[1], 30)] : ['?']))));
  // Satu per satu, bukan sekaligus.
  const tell = async () => {
    enable(false);
    g.hint('Hafalkan urutannya.');
    show.replaceChildren(...order.map(() => div('slot', '·')));
    for (const [n, food] of order.entries()) {
      show.children[n].replaceChildren(icon(food[1], 30));
      show.setAttribute('aria-label', food[0]);
      await wait(g, 850 - g.level * 300);
      show.children[n].replaceChildren('·');
    }
    blank();
    enable(true);
    g.hint('Sekarang susun pesanannya.');
  };
  show.setAttribute('aria-live', 'assertive');
  show.setAttribute('role', 'img');
  const peek = choice(g, 'Lihat ulang', () => { peeked = true; tell(); });
  for (const n of lengths) {
    order = Array.from({ length: n }, () => pick(FOODS));
    at = 0;
    const reply = new Promise(done => { answered = done; });
    await tell();
    await reply;
    enable(false);
    await wait(g, 1000);
  }
  g.finish(right === total ? (peeked ? 0.9 : 1) : right / total);
}

async function gelas(g) {
  const cups = 3 + (g.level > 0.5 ? 1 : 0), spot = n => `${((n + 0.5) / cups) * 100}%`;
  const row = div('game-cups'), ball = div('ball');
  g.stage.append(row);
  row.append(ball);
  let open = false, answered = () => {};
  const all = Array.from({ length: cups }, (_, n) => {
    const cup = document.createElement('button');
    cup.className = 'cup';
    cup.style.left = spot(n);
    cup.at = n;
    cup.onclick = () => { if (open) answered(cup); };
    row.append(cup);
    return cup;
  });
  const names = () => all.forEach(c => { c.setAttribute('aria-label', `Gelas ${c.at + 1} dari kiri`); c.disabled = !open; });
  const lift = async cup => {
    ball.style.left = spot(cup.at);
    ball.hidden = false;
    await cup.animate([{ transform: 'none' }, { transform: 'translateY(-58px)', offset: 0.3 }, { transform: 'translateY(-58px)', offset: 0.7 }, { transform: 'none' }], { duration: 1300, easing: 'ease-in-out' }).finished;
    ball.hidden = true;
  };
  let right = 0, inside = pick(all);
  for (let round = 0; round < 4; round++) {
    open = false;
    names();
    g.hint(`Ronde ${round + 1} dari 4. Ingat gelasnya.`);
    await lift(inside);
    if (g.signal.aborted) return;
    const time = (400 - round * 65) * (1 - g.level * 0.25);
    for (let n = 0; n < 5 + round * 2; n++) {
      const [a, b] = shuffle(all), width = row.clientWidth / cups, move = (b.at - a.at) * width;
      // Yang satu lewat depan, yang satu lewat belakang.
      a.style.zIndex = 2;
      const swap = (cup, dx, dy) => cup.animate([{ transform: 'none' }, { transform: `translate(${dx / 2}px, ${dy}px)` }, { transform: `translate(${dx}px, 0)` }], { duration: time, easing: 'ease-in-out' }).finished;
      await Promise.all([swap(a, move, 16), swap(b, -move, -16)]);
      if (g.signal.aborted) return;
      [a.at, b.at] = [b.at, a.at];
      a.style.left = spot(a.at);
      b.style.left = spot(b.at);
      a.style.zIndex = '';
    }
    open = true;
    names();
    g.hint('Di mana bolanya?');
    const chosen = await new Promise(done => { answered = done; });
    open = false;
    names();
    const ok = chosen === inside;
    if (ok) right++;
    sfx(ok ? 'coin' : 'no');
    g.hint(ok ? 'Benar!' : 'Bukan yang itu.');
    await lift(inside);
    if (g.signal.aborted) return;
  }
  g.finish(right / 4);
}

const PADS = [['Gendang', 262], ['Gitar', 330], ['Suling', 392], ['Biola', 440], ['Tamborin', 523]];

async function irama(g) {
  const row = div('game-pads');
  g.stage.append(row);
  let open = false, answered = () => {};
  const flash = n => {
    pads[n].animate([{ transform: 'scale(1.08)', filter: 'brightness(1.5)' }, { transform: 'none', filter: 'none' }], { duration: 280 });
    tone(PADS[n][1]);
  };
  const pads = PADS.map(([name], n) => {
    const b = Object.assign(document.createElement('button'), { textContent: name, className: `pad p${n}` });
    b.onclick = () => { if (open) { flash(n); answered(n); } };
    row.append(b);
    return b;
  });
  const first = 3, last = g.level > 0.5 ? 9 : 8, rounds = last - first + 1;
  const tune = Array.from({ length: first - 1 }, () => pick([0, 1, 2, 3, 4]));
  for (let round = 0; round < rounds; round++) {
    tune.push(pick([0, 1, 2, 3, 4]));
    open = false;
    pads.forEach(b => b.classList.add('off'));
    g.hint(`Dengarkan: ${tune.length} nada.`);
    await wait(g, 700);
    for (const n of tune) { flash(n); await wait(g, 520 - round * 25 - g.level * 90); }
    pads.forEach(b => b.classList.remove('off'));
    g.hint('Giliranmu.');
    open = true;
    for (const n of tune) {
      const played = await new Promise(done => { answered = done; });
      if (played !== n) {
        open = false;
        sfx('no');
        g.hint(`Keliru, seharusnya ${PADS[n][0]}.`);
        return g.finish(round / rounds);
      }
    }
    open = false;
    await wait(g, 400);
  }
  g.hint('Penonton bersorak!');
  g.finish(1);
}

const PRICES = [['Es Teh', 4000], ['Gulali', 5500], ['Jagung Bakar', 7500], ['Cilok', 8500], ['Bakso', 15500], ['Nasi Goreng', 18000], ['Sate Ayam', 22500], ['Martabak', 28000]];

async function kembalian(g) {
  const bill = div('game-bill'), tray = div('game-tray'), notes = div('game-notes');
  tray.setAttribute('aria-label', 'Kembalian yang disiapkan');
  g.stage.append(bill, tray, notes);
  let given = [], open = false, answered = () => {};
  const note = (value, onClick) => { const b = Object.assign(document.createElement('button'), { textContent: value.toLocaleString('id-ID'), className: `note n${value}` }); b.onclick = onClick; return b; };
  const draw = () => {
    if (given.length) tray.replaceChildren(...given.map((v, n) => { const b = note(v, () => { if (open) { given.splice(n, 1); draw(); } }); b.setAttribute('aria-label', `Ambil lagi ${rp(v)}`); return b; }));
    else tray.replaceChildren('Ketuk uang untuk menaruhnya di sini');
  };
  notes.append(...NOTES.map(v => note(v, () => { if (open && given.length < 14) { given.push(v); sfx('tap'); draw(); } })));
  choice(g, 'Serahkan', () => { if (open && given.length) answered(); }, 'primary');
  let sum = 0;
  for (let round = 0; round < 4; round++) {
    const items = shuffle(PRICES).slice(0, 2 + (round > 1) + (g.level > 0.5)).map(([name, price]) => [name, price, pick([1, 2, 3])]);
    const total = items.reduce((t, [, price, qty]) => t + price * qty, 0), paid = Math.ceil((total + 500) / 50000) * 50000, change = paid - total;
    // Totalnya sengaja tidak ditulis: menghitungnya adalah permainannya.
    bill.replaceChildren(...items.map(([name, price, qty]) => div('', `${qty} × ${name} @ ${rp(price)}`)), div('paid', `Dibayar ${rp(paid)}`));
    given = [];
    draw();
    open = true;
    g.hint(`Pembeli ${round + 1} dari 4.`);
    await new Promise(done => { answered = done; });
    open = false;
    const exact = given.reduce((a, b) => a + b, 0) === change, few = given.length === fewestNotes(change);
    sum += exact ? (few ? 1 : 0.8) : 0;
    sfx(exact ? 'coin' : 'no');
    g.hint(!exact ? `Keliru, kembaliannya ${rp(change)}.` : few ? 'Pas dan ringkas!' : `Pas, tapi bisa dengan ${fewestNotes(change)} lembar.`);
    await wait(g, 1700);
  }
  g.finish(sum / 4);
}

export const mind = { pesanan, gelas, irama, kembalian };
