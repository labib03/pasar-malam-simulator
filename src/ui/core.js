// Objek ui: jam berjalan dan aksi pemain. Metode lain ditempel dari file di folder ini.
import { scenarioOf } from '../rules/scenario.js';
import { DISPATCH } from '../rules/officers.js';
import { MS_PER_MINUTE } from '../rules/offline.js';
import { isMuted, isMusicOff, setMood, sfx } from '../audio.js';
import { moodOf } from '../score.js';
import { GOODS, ITEMS, OPEN } from '../rules/constants.js';
import { INCIDENTS } from '../rules/incidents.js';
import { opened } from './loader.js';
import { GUESTS } from '../rules/guests.js';
import { claim } from '../rules/missions.js';
import { BH, BW, blockOf } from '../rules/places.js';
import { freeSlot, sizeOfType } from '../rules/land.js';
import { tick } from '../rules/simulation.js';
import { newState } from '../rules/state.js';
import { $, icon, neededItems, rp } from './dom.js';
import { tasteHint } from '../rules/insights.js';
import { art, svg } from './icons.js';
import { reportView } from './views/report.js';
import { endingView } from './views/screens.js';

export const ui = {
  state: newState(), // diganti boot() sebelum peta dibuat

  qty: {},

  category: 'all',

  selected: null,

  speed: 1,

  place: 'world',

  carry: 0,

  attach(world) {
    this.world = world;
    const s = this.state;
    this.render();
    // Jam, sapaan, dan dialog baru jalan setelah tirai layar muat hilang.
    opened.then(() => {
      this.say(s.stalls.some(Boolean) ? 'Selamat datang kembali, juragan!' : 'Ketuk lahan kosong untuk membangun, lalu beli bahan di pasar.');
      if (this.away) this.welcomeBack(this.away);
      const plan = scenarioOf(this.state), p = this.state.skenario;
      // Selama belum ada satu malam pun berjalan, pemain diberi tahu skenarionya sudah mulai.
      if (plan && !p.done && !p.rest && p.left === plan.nights) this.popup(`Skenario: ${plan.name}`, [plan.story, ...plan.goals.map(g => `• ${g.text}`), `Batas ${plan.nights} malam pasar buka. Lihat kemajuannya di menu Juragan.`]);
      setInterval(() => this.beat(100), 100);
    });
  },

  // Petunjuk atau balasan atas tindakan: hanya yang terbaru, tidak disimpan di lonceng.
  say(text) {
    this.toast(text, 'hint');
  },

  // Jam berhenti saat dijeda, laporan terbuka, atau tab disembunyikan.
  beat(ms) {
    if (!this.speed || document.hidden || $('popup').open || $('confirm').open || $('minigame').open) return;
    this.carry += (ms / MS_PER_MINUTE) * this.speed;
    const minutes = Math.floor(this.carry);
    if (!minutes) return;
    this.carry -= minutes;
    this.advance(minutes);
  },

  advance(minutes) {
    const s = this.state, hour = Math.floor(s.time / 60), events = tick(s, minutes);
    const world = this.place === 'world' && !document.hidden;
    events.forEach(e => {
      if (e.kind === 'visit') {
        if (world) this.world.visit(e, this.speed || 1);
        if (e.guest) {
          const g = GUESTS[e.guest];
          this.notify(`${g.name} datang, ${g.efek}!`);
          if (world) this.world.celebrate(e.plot, `${g.name}!`);
          sfx('fanfare');
        } else if (e.vip) { this.say(`Pembeli VIP memborong: +${rp(e.price)}!`); sfx('coin'); }
      } else if (e.kind === 'delivery') {
        const text = `+${e.qty} ${ITEMS[e.item].icon} diantar`;
        this.notify(`Kiriman tiba: ${e.qty} ${ITEMS[e.item].name}.`);
        if (world) this.world.arrive(text);
        if (this.selected?.kind === 'delivery') this.sheet();
      } else if (e.kind === 'built') {
        const st = s.stalls[e.plot], name = st && GOODS[st.type].name;
        this.notify(`${name} ${e.upgraded ? `naik ke level ${st.level}` : e.moved ? 'selesai dipindahkan' : 'selesai dibangun'}!${e.mission ? ` Misi selesai! +${rp(e.mission.reward)}` : ''}`);
        sfx('built');
        if (world) {
          this.world.sync(s, this.selected);
          this.world.celebrate(e.plot, e.upgraded ? 'Naik level!' : 'Selesai!');
        }
        if (this.selected?.kind === 'plot' && this.selected.id === e.plot) this.sheet();
      } else if (e.kind === 'parking') {
        this.notify(`Parkiran ${e.lot} naik ke level ${e.level}!`);
        sfx('built');
        if (this.selected) this.sheet();
      } else if (e.kind === 'balai') {
        this.notify(`Balai Pasar naik ke level ${e.level}!`);
        sfx('fanfare');
        if (world) this.world.signature = '';
        if (this.selected) this.sheet();
      } else if (e.kind === 'incident') {
        this.speed = 1; // beri waktu untuk memutuskan
        this.notify(INCIDENTS[e.type].title);
        sfx('alert');
        this.render();
      } else if (e.kind === 'cleaned') {
        if (world) {
          this.world.signature = ''; // noda di lantai ikut hilang
          this.world.sync(s, this.selected);
          this.world.celebrate(e.plot, 'Bersih!');
        }
        if (this.selected?.kind === 'plot') this.sheet();
      } else if (e.kind === 'repaired') {
        if (world) this.world.celebrate(e.plot, 'Diservis!');
        if (this.selected?.kind === 'plot') this.sheet();
      } else if (e.kind === 'guard') {
        this.notify(e.text);
        if (world) this.world.answer(e.type, DISPATCH[e.type].option, true); // petugasnya sudah berdiri di sana
        this.render();
      } else if (e.kind === 'reorder') {
        this.notify(`Manajer stok memesan ${e.qty} ${ITEMS[e.item].name} (${rp(e.cost)}).`);
      } else if (e.kind === 'lapangan') {
        this.notify(e.mulai ? `${e.name} dimulai di Lapangan Acara. Pasar agak lengang sampai jam 21.00.` : `${e.name} bubar! Penonton menuju pasar.`);
        sfx('fanfare');
      } else if (e.kind === 'expired') {
        this.notify(e.text);
      } else if (e.kind === 'open') {
        this.notify(s.stalls.some(Boolean) ? 'Jam 17.00, pasar malam dibuka!' : 'Sudah jam 17.00, tapi belum ada lapak.');
      } else this.report(e);
    });
    if (hour !== Math.floor(s.time / 60)) this.save();
    this.checkWin();
    this.sync();
  },

  report(e) {
    this.world.clearPeople();
    this.save();
    this.popup(`Laporan hari ke-${e.day}`, reportView(e));
    if (e.ending) sfx('fanfare');
    if (e.ending) this.popup('Tamat: Lentera Abadi', endingView(this.state)); // antre setelah laporan
    this.notify('Selamat pagi! Koran Pagi sudah terbit. Pasar induk buka sampai jam 15.00.');
    if (tasteHint(this.state)) this.notify(tasteHint(this.state));
    this.world.signature = '';
    this.speed &&= 1; // siang tidak ikut ngebut; jeda tetap jeda
    this.render();
  },

  // Langsung ke jam 17.00; kiriman yang dipesan tetap diproses di perjalanan waktu.
  openNow() {
    const s = this.state;
    if (this.place !== 'world' || s.time >= OPEN) return;
    const needs = neededItems(s);
    if (!needs.length) return this.say('Bangun minimal satu lapak dulu.');
    const coming = k => s.orders.some(o => o.item === k && o.at <= s.day * 1440 + OPEN);
    const empty = needs.filter(k => !s.stock[k] && !coming(k)).map(k => ITEMS[k].name);
    if (empty.length && !window.confirm(`${empty.join(', ')} masih kosong. Tetap buka pasar?`)) return;
    this.advance(OPEN - s.time);
    this.speed ||= 1;
    this.selected = null;
    this.render();
  },

  sync() {
    const { incident, time } = this.state;
    setMood(incident ? moodOf(incident.type, INCIDENTS[incident.type].chance) : time >= OPEN ? 'night' : 'day');
    this.hud();
    if (this.place === 'world') this.world.sync(this.state, this.selected);
    else this.market?.sync(this.state);
  },

  render() {
    $('mute').replaceChildren(svg(isMuted() ? 'mute' : 'sound'));
    $('mute').setAttribute('aria-pressed', isMuted());
    $('music').replaceChildren(svg(isMusicOff() ? 'musicOff' : 'music'));
    $('music').setAttribute('aria-pressed', isMusicOff());
    document.querySelectorAll('[data-speed]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.speed) === this.speed));
    const home = this.place === 'world';
    $('travel').replaceChildren(art('lantern', 36), 'Pulang');
    $('travel').hidden = home; // pergi ke pasar induk ada di lembar Belanja
    this.sheet();
    this.sync();
  },

  // Deretan tab di atas lembar; tiap tab adalah jenis lembar tersendiri.
  tabs(box, list) {
    const bar = Object.assign(document.createElement('div'), { className: 'tabs wide' });
    bar.setAttribute('role', 'group');
    list.forEach(([kind, label]) => this.button(bar, label, () => this.select({ kind })).setAttribute('aria-pressed', this.selected?.kind === kind));
    box.append(bar);
  },

  select(target) {
    if (target?.kind !== 'place') this.placing = null;
    this.query = '';
    this.selected = target;
    if (target) sfx('tap');
    this.render();
  },

  act(ok, message, fail = 'Uang tidak cukup.') {
    sfx(ok ? 'tap' : 'no');
    if (!ok) return this.say(fail);
    const done = claim(this.state);
    this.say(done ? `Misi selesai! +${rp(done.reward)}` : message);
    if (done) sfx('coin');
    this.save();
    this.render();
    this.checkWin();
  },

  // Semua pembelian lewat sini, supaya salah ketuk tidak langsung membayar.
  ask(title, cost, buy, note = '') {
    const d = $('confirm'), money = this.state.money;
    if (cost > money) return this.act(false);
    $('confirm-title').textContent = title;
    $('confirm-body').textContent = `Bayar ${rp(cost)}. Sisa uang ${rp(money - cost)}.${note && `\n${note}`}`;
    d.returnValue = '';
    d.onclose = () => { if (d.returnValue === 'ya') buy(); };
    d.showModal();
  },

  askCoins(title, price, buy) {
    const d = $('confirm'), coins = this.state.coins;
    if (price > coins) return this.act(false, '', 'Koin tidak cukup.');
    $('confirm-title').textContent = title;
    $('confirm-body').textContent = `Bayar ${price} Koin Lentera. Sisa ${coins - price} koin.`;
    d.returnValue = '';
    d.onclose = () => { if (d.returnValue === 'ya') buy(); };
    d.showModal();
  },

  travel() {
    const s = this.state;
    if (this.place === 'world') {
      if (s.time + 30 >= 15 * 60 || s.time < 5 * 60) return this.say('Pasar induk sudah tutup (05.00–15.00). Pakai jasa antar.');
      this.advance(30);
      this.place = 'pasar';
      this.selected = null;
      this.world.clearPeople();
      this.world.scene.switch('pasar');
      this.say('Di pasar induk. Ketuk kios untuk belanja.');
    } else {
      this.place = 'world';
      this.selected = null;
      this.market.scene.switch('world');
      this.advance(30);
      this.say('Sudah sampai di pasar malam.');
    }
    this.render();
  },

  button(box, text, onClick, kind = '', frame) {
    const b = document.createElement('button');
    if (frame) b.append(icon(frame, 34));
    b.append(text);
    b.className = kind;
    b.onclick = onClick;
    box.append(b);
    return b;
  },

  // Tombol ‹ ›: cara memilih bangunan atau lahan tanpa mengetuk peta.
  step(delta) {
    if (this.place !== 'world' || this.placing) return;
    const s = this.state;
    const list = [...s.blocks.flatMap((own, b) => (own ? [
      ...s.stalls.map((st, id) => (st && blockOf(id) === b ? { kind: 'plot', id } : null)).filter(Boolean),
      { kind: 'tile', id: b, c: 7, r: 5 },
    ] : [])), { kind: 'lapangan' }];
    const at = list.findIndex(t => t.kind === this.selected?.kind && t.id === this.selected.id);
    const next = list[(at < 0 ? (delta > 0 ? 0 : list.length - 1) : at + delta + list.length) % list.length];
    this.select(next);
    if (next.kind === 'lapangan') return this.world.focusField();
    this.world.focus(next.kind === 'tile' ? next.id : blockOf(next.id));
  },

  // Mode taruh: bangunan baru (from kosong) atau pindahan (from = petaknya).
  startPlacing(type, block, c, r, from) {
    this.placing = { type, block, from, dir: this.state.stalls[from]?.dir ?? 0 };
    this.selected = { kind: 'place' };
    this.movePlacing(block, c, r);
    this.world.showPlacing();
  },

  movePlacing(block, c, r) {
    const p = this.placing;
    const n = sizeOfType(p.type), clamp = (v, max) => Math.min(max, Math.max(0, v));
    this.placing = { ...p, block, c: clamp(c, BW - n), r: clamp(r, BH - n - 1) };
    this.render();
  },

  // Nomor petak untuk bangunan baru di komplek yang sedang dipilih.
  placingSlot() {
    return freeSlot(this.state, this.placing.block);
  },

  popup(title, lines) {
    // Dialog selalu di lapisan teratas, jadi harus menunggu layar muat hilang, siapa pun pemanggilnya.
    if ($('loader')) return void opened.then(() => this.popup(title, lines));
    const d = $('popup');
    if (d.open) return this.queued = [title, lines];
    $('popup-title').textContent = title;
    const body = $('popup-body');
    body.replaceChildren(Array.isArray(lines) ? lines.join('\n') : lines);
    d.showModal();
    body.scrollTop = 0;
  },
};
