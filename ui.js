// Panel HTML, jam berjalan, dan penghubung antara aturan dengan peta.
const SAVE = 'lentera-malam';
const MS_PER_MINUTE = 500; // di kecepatan 1x: satu menit game = setengah detik
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}`;
const $ = id => document.getElementById(id);

// Gambar dari lembar aset untuk dipakai di panel HTML.
const SHEET_H = Math.max(...Object.values(FRAMES).map(f => f[1] + f[3]));
document.head.insertAdjacentHTML('beforeend', `<style>.icon{background-image:url(${SHEET})}</style>`);
function icon(name, size = 30) {
  const [x, y, w, h] = FRAMES[name], k = size / Math.max(w, h);
  const span = document.createElement('span');
  span.className = 'icon';
  span.setAttribute('aria-hidden', 'true');
  span.style.cssText = `width:${w * k}px;height:${h * k}px;background-size:${1400 * k}px ${SHEET_H * k}px;background-position:${-x * k}px ${-y * k}px`;
  return span;
}
const goodFrame = type => ({ komidi: 'horse0', bianglala: 'gondola1' }[type] ?? `icon_${GOODS[type].item}`);

// Isi laporan penutupan: ringkasan, sebab batal beli, rincian lapak, uang, dan saran.
function reportView(e) {
  const el = (tag, className, ...children) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  };
  const panel = (title, ...children) => el('section', 'panel', el('h3', '', title), ...children);
  const percent = n => (e.visitors ? Math.round((n / e.visitors) * 100) : 0);
  const m = e.money;

  // Angka utama. Perubahan dari kemarin ditulis, tidak hanya diberi warna.
  const delta = (now, before) => {
    if (!before) return el('small', '', 'malam pertama');
    const p = Math.round(((now - before) / before) * 100);
    return el('small', p > 0 ? 'up' : p < 0 ? 'down' : '', p ? `${p > 0 ? '▲' : '▼'} ${Math.abs(p)}% dari kemarin` : 'sama dengan kemarin');
  };
  const tile = (name, value, note) => el('div', 'tile', el('span', '', name), el('strong', '', value), note);
  const busiest = e.hours.indexOf(Math.max(...e.hours));
  const tiles = el('div', 'tiles',
    tile('Omzet', rp(e.revenue), delta(e.revenue, e.last?.revenue)),
    tile('Laba kotor', rp(e.revenue - e.cost), el('small', '', 'omzet dikurangi modal')),
    tile('Pembeli', `${e.sold} dari ${e.visitors}`, delta(e.sold, e.last?.sold)),
    tile('Jam teramai', e.visitors ? `${17 + busiest}.00` : '-', el('small', '', `${e.hours[busiest]} pengunjung`)));

  // Satu bilah: semua pengunjung dibagi menurut hasilnya.
  const outcomes = [['Jadi beli', e.sold, 'ok'], ['Bahan habis', e.soldOut, 'empty'], ['Kemahalan', e.pricey, 'pricey'], ['Cuma lihat', e.browsing, 'look']];
  const stack = el('div', 'stack', ...outcomes.filter(([, n]) => n).map(([name, n, kind]) => {
    const part = el('span', kind);
    part.style.flexGrow = n;
    part.title = `${name}: ${n}`;
    return part;
  }));
  stack.setAttribute('aria-hidden', 'true');
  const legend = el('ul', 'legend', ...outcomes.map(([name, n, kind]) =>
    el('li', '', el('i', kind), el('span', '', name), el('strong', '', String(n)), el('small', '', `${percent(n)}%`))));

  const table = el('table');
  const head = table.createTHead().insertRow();
  ['Lapak', 'Laku', 'Omzet', 'Habis', 'Mahal'].forEach(name => head.append(el('th', '', name)));
  const body = table.createTBody();
  e.rows.forEach(r => {
    const row = body.insertRow();
    row.insertCell().append(el('span', 'stall', icon(goodFrame(r.type), 24), GOODS[r.type].name));
    [`${r.sold}/${r.visitors}`, rp(r.revenue), r.soldOut, r.pricey].forEach((v, n) => {
      const cell = row.insertCell();
      cell.textContent = v;
      if (n > 1) cell.className = v ? 'bad' : 'zero';
    });
  });

  const ledger = el('dl', 'ledger');
  const line = (name, value, className = '') => ledger.append(el('dt', className, name), el('dd', className, value));
  line('Uang awal hari', rp(m.start));
  line('Penjualan', `+ ${rp(e.revenue)}`, 'up');
  if (m.rewards) line('Hadiah misi', `+ ${rp(m.rewards)}`, 'up');
  if (m.refund) line('Bongkar lapak', `+ ${rp(m.refund)}`, 'up');
  if (m.supplies) line('Bahan dan ongkir', `− ${rp(m.supplies)}`, 'down');
  if (m.invest) line('Lahan, lapak, fasilitas', `− ${rp(m.invest)}`, 'down');
  line('Uang sekarang', rp(m.end), 'total');

  const goal = el('progress');
  goal.max = TARGET;
  goal.value = m.end;
  goal.setAttribute('aria-label', 'Menuju target');
  const progress = panel('Perkembangan',
    el('p', 'between', el('span', '', `Target ${rp(TARGET)}`), el('strong', '', `${Math.min(100, Math.floor((m.end / TARGET) * 100))}%`)),
    goal,
    el('p', 'between', el('span', '', 'Reputasi'),
      el('strong', e.repChange > 0 ? 'up' : e.repChange < 0 ? 'down' : '', `★ ${e.rep} (${e.repChange > 0 ? 'naik' : e.repChange < 0 ? 'turun' : 'tetap'})`)));
  if (e.mission) progress.append(el('p', 'badge', `Misi selesai: ${e.mission.text}`));
  if (e.spoiled.length) progress.append(el('p', 'between', el('span', '', 'Basi semalam'),
    el('strong', 'down', e.spoiled.map(x => `${x.qty} ${ITEMS[x.item].name}`).join(', '))));

  const left = el('div', 'column', panel('Hasil kunjungan', stack, legend));
  if (e.rows.length) left.append(panel('Per lapak', table));
  const right = el('div', 'column',
    panel('Saran untuk besok', el('ul', 'tips', ...e.tips.map(t => el('li', '', t)))),
    panel('Uang hari ini', ledger));
  left.append(progress);
  return el('div', 'report', tiles, el('div', 'columns', left, right));
}

const ui = {
  state: load(localStorage.getItem(SAVE)),
  selected: null,
  speed: 1,
  place: 'world',
  carry: 0,

  attach(world) {
    this.world = world;
    const s = this.state;
    this.say(s.stalls.some(Boolean) ? 'Selamat datang kembali, juragan!' : 'Ketuk petak hijau untuk membangun, lalu beli bahan di pasar.');
    this.render();
    setInterval(() => this.beat(100), 100);
  },

  say(text) { $('message').textContent = text; },

  save() { localStorage.setItem(SAVE, JSON.stringify(this.state)); },

  // Jam berhenti saat dijeda, laporan terbuka, atau tab disembunyikan.
  beat(ms) {
    if (!this.speed || document.hidden || $('popup').open) return;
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
        if (e.price && Math.random() < 0.15) sfx('coin');
      } else if (e.kind === 'delivery') {
        const text = `+${e.qty} ${ITEMS[e.item].icon} diantar`;
        this.say(`Kiriman tiba: ${e.qty} ${ITEMS[e.item].name}.`);
        if (world) this.world.arrive(text);
        if (this.selected?.kind === 'delivery') this.sheet();
      } else if (e.kind === 'open') {
        this.say(s.stalls.some(Boolean) ? 'Jam 17.00, pasar malam dibuka!' : 'Sudah jam 17.00, tapi belum ada lapak.');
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
    this.say('Selamat pagi! Pasar induk buka sampai jam 15.00.');
    this.world.signature = '';
  },

  // Langsung ke jam 17.00; kiriman yang dipesan tetap diproses di perjalanan waktu.
  openNow() {
    const s = this.state;
    if (this.place !== 'world' || s.time >= OPEN) return;
    const needs = [...new Set(s.stalls.filter(Boolean).map(st => GOODS[st.type].item))];
    if (!needs.length) return this.say('Bangun minimal satu lapak dulu.');
    const coming = k => s.orders.some(o => o.item === k && o.at <= s.day * 1440 + OPEN);
    const empty = needs.filter(k => !s.stock[k] && !coming(k)).map(k => ITEMS[k].name);
    if (empty.length && !window.confirm(`${empty.join(', ')} masih kosong. Tetap buka pasar?`)) return;
    this.advance(OPEN - s.time);
    this.speed ||= 1;
    this.selected = null;
    this.render();
  },

  // Bagian panel yang berubah tiap detik; tombol tidak dibuat ulang di sini.
  hud() {
    const s = this.state, w = WEATHER[s.weather];
    $('clock').textContent = `${s.time < 660 ? '🌅' : s.time < 1020 ? '☀️' : s.time < 1110 ? '🌇' : '🌙'} ${clock(s.time)}`;
    $('day').textContent = `Hari ${s.day}`;
    $('money').textContent = rp(s.money);
    $('stars').textContent = '★'.repeat(Math.floor(s.rep)) + (s.rep % 1 ? '½' : '') + '☆'.repeat(5 - Math.ceil(s.rep));
    $('stars').setAttribute('aria-label', `Reputasi ${s.rep} dari 5`);
    $('weather').textContent = `${w.icon} ${w.name}: ${w.tip}`;
    $('goal').value = Math.min(1, s.money / TARGET);
    $('goal-text').textContent = `Target ${rp(TARGET)}`;
    const m = MISSIONS[s.mission];
    $('mission').textContent = m ? `Misi: ${m.text} (+${rp(m.reward)})` : 'Semua misi selesai!';
    const used = new Set(s.stalls.filter(Boolean).map(st => GOODS[st.type].item));
    const chips = Object.entries(ITEMS).filter(([k]) => used.has(k) || s.stock[k]);
    const shown = chips.map(([k]) => `${k}:${s.stock[k]}`).join();
    if (shown !== this.shownStock) {
      this.shownStock = shown;
      $('stock').replaceChildren(...chips.map(([k, item]) => {
        const chip = document.createElement('span');
        chip.className = 'chip';
        chip.title = item.name;
        chip.append(icon(`icon_${k}`, 22), String(s.stock[k]));
        chip.setAttribute('aria-label', `${item.name}: ${s.stock[k]}`);
        return chip;
      }));
      if (!chips.length) $('stock').textContent = 'Gudang kosong';
    }
    $('skip').hidden = this.place !== 'world' || s.time >= 990;
    $('open-now').hidden = this.place !== 'world' || s.time >= OPEN;
    this.tracker();
    const night = s.time >= OPEN;
    $('tonight').textContent = night ? `Malam ini: ${s.night.sold} terjual, ${rp(s.night.revenue)}` : '';
  },

  // Daftar kiriman di jalan dengan sisa waktu dan bilah kemajuan.
  tracker() {
    const s = this.state, box = $('tracker'), now = s.day * 1440 + s.time;
    while (box.children.length > s.orders.length) box.lastChild.remove();
    s.orders.forEach((o, n) => {
      let row = box.children[n];
      if (!row) {
        row = document.createElement('div');
        row.className = 'order';
        row.append(document.createElement('span'), document.createElement('span'), document.createElement('progress'));
        box.append(row);
      }
      const [name, eta, bar] = row.children, left = Math.max(0, o.at - now);
      name.textContent = `Kurir: ${o.qty} ${ITEMS[o.item].name}`;
      eta.textContent = `${left} mnt, tiba ${clock(o.at % 1440)}`;
      bar.max = DELIVERY_MINUTES;
      bar.value = DELIVERY_MINUTES - left;
      bar.setAttribute('aria-label', `Perjalanan ${name.textContent}`);
    });
  },

  sync() {
    this.hud();
    if (this.place === 'world') this.world.sync(this.state, this.selected);
    else this.market?.sync(this.state);
  },

  render() {
    $('mute').textContent = isMuted() ? '🔇' : '🔊';
    document.querySelectorAll('[data-speed]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.speed) === this.speed));
    const home = this.place === 'world';
    $('travel').replaceChildren(icon(home ? 'rider' : 'house0', 34), home ? 'Pergi ke pasar' : 'Pulang');
    this.sheet();
    this.sync();
  },

  select(target) {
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

  sheet() {
    const sheet = $('sheet'), box = $('actions'), sel = this.selected, s = this.state;
    sheet.hidden = !sel;
    box.replaceChildren();
    if (!sel) return;
    const title = text => { $('title').textContent = text; };
    const note = text => { $('note').textContent = text; };

    if (sel.kind === 'vendor') {
      title(VENDORS[sel.id]);
      note(marketOpen(s) ? 'Harga hari ini. Besok bisa berubah.' : 'Kios sudah tutup.');
      Object.entries(ITEMS).filter(([, item]) => item.vendor === sel.id).forEach(([key, item]) => {
        const price = marketPrice(key, s.day);
        [10, 30].forEach(qty => this.button(box, `${qty} ${item.name} ${rp(price * qty)}`,
          () => this.act(buyMarket(s, key, qty), `${qty} ${item.name} masuk gudang.`, marketOpen(s) ? 'Uang tidak cukup.' : 'Kios sudah tutup.'), '', `icon_${key}`));
      });
      return;
    }
    if (sel.kind === 'delivery') {
      title('Jasa antar');
      note(`Harga pasar +15% dan ongkir Rp10.000. Kurir butuh ${DELIVERY_MINUTES} menit, lacak di panel atas.`);
      Object.entries(ITEMS).forEach(([key, item]) => this.button(box, `20 ${item.name} ${rp(deliveryPrice(key, s.day, 20))}`,
        () => this.act(orderDelivery(s, key, 20), `Kurir berangkat membawa ${item.name}.`), '', `icon_${key}`));
      return;
    }
    if (sel.kind === 'parking') {
      title('Parkiran motor');
      note(s.parking ? 'Sudah dibangun: pengunjung bertambah 25%.' : 'Pengunjung bertambah 25% tiap malam.');
      if (!s.parking) this.button(box, `Bangun ${rp(400000)}`, () => this.act(buyParking(s), 'Parkiran dibuka!'), 'primary');
      return;
    }
    if (sel.kind === 'block') {
      const b = BLOCKS[sel.id];
      title(b.name);
      if (s.blocks[sel.id]) return note('Blok sudah milikmu. Ketuk petaknya.');
      if (!s.blocks[sel.id - 1]) return note(`Beli ${BLOCKS[sel.id - 1].name} dulu.`);
      note(`${BLOCK_SIZE} petak baru, ukuran 2x2 sampai 4x4.`);
      this.button(box, `Beli blok ${rp(b.price)}`, () => {
        const ok = buyBlock(s, sel.id);
        if (ok) this.selected = null;
        this.act(ok, `${b.name} jadi milikmu!`);
      }, 'primary');
      return;
    }

    const i = sel.id, size = sizeOf(i), st = s.stalls[i];
    const where = `${BLOCKS[blockOf(i)].name}, petak ${size}x${size}`;
    if (!s.lots[i]) {
      title(where);
      note(`Muat lapak sampai ukuran ${size}x${size}.`);
      this.button(box, `Beli petak ${rp(lotPrice(i))}`, () => this.act(buyLot(s, i), 'Petak dibeli. Pilih lapaknya!'), 'primary');
    } else if (!st) {
      title(where);
      note('Mau diisi apa? Petak lebih besar bisa menampung wahana.');
      Object.entries(GOODS).filter(([type]) => fits(type, i)).forEach(([type, g]) =>
        this.button(box, `${g.name} (${g.size}x${g.size}) ${rp(g.build)}`,
          () => this.act(build(s, i, type), `${g.name} berdiri. Pastikan ${ITEMS[g.item].name} ada di gudang.`), '', goodFrame(type)));
    } else {
      const g = GOODS[st.type], item = ITEMS[g.item];
      title(`${g.name} ${'★'.repeat(st.level)}`);
      note(`Pakai ${item.name}, di gudang ${s.stock[g.item]}. Modal ±${rp(item.cost)}, harga wajar ${rp(fairPrice(st))}.`);
      const price = delta => () => { setPrice(s, i, delta); this.act(true, `Harga ${g.name}: ${rp(st.price)}`); };
      this.button(box, '− Harga', price(-500));
      this.button(box, `+ Harga (${rp(st.price)})`, price(500));
      if (st.level < MAX_LEVEL) this.button(box, `Tingkatkan ${rp(upgradeCost(st))}`,
        () => this.act(upgrade(s, i), 'Lapak makin ramai dan bisa jual lebih mahal.'), 'primary');
      this.button(box, `Bongkar (+${rp(g.build / 2)})`, () => {
        if (window.confirm(`Bongkar ${g.name}? Uang kembali setengah.`)) this.act(demolish(s, i), 'Lapak dibongkar.');
      });
    }
  },

  // Tombol ‹ ›: cara memilih petak tanpa mengetuk peta.
  step(delta) {
    if (this.place !== 'world') return;
    const open = [...Array(PLOTS).keys()].filter(i => this.state.blocks[blockOf(i)]);
    const at = this.selected?.kind === 'plot' ? open.indexOf(this.selected.id) : delta > 0 ? -1 : 0;
    const id = open[(at + delta + open.length) % open.length];
    this.select({ kind: 'plot', id });
    this.world.focus(blockOf(id));
  },

  popup(title, lines) {
    const d = $('popup');
    if (d.open) return this.queued = [title, lines];
    $('popup-title').textContent = title;
    const body = $('popup-body');
    body.replaceChildren(Array.isArray(lines) ? lines.join('\n') : lines);
    d.showModal();
    body.scrollTop = 0;
  },

  checkWin() {
    if (this.state.won || this.state.money < TARGET) return;
    this.state.won = true;
    this.save();
    this.popup('Juragan pasar malam!', [`Target ${rp(TARGET)} tercapai.`, 'Kamu boleh terus berjualan.']);
  },
};

$('delivery').prepend(icon('courier', 34));
const current = () => (ui.place === 'world' ? ui.world : ui.market);
document.querySelectorAll('[data-speed]').forEach(b => { b.onclick = () => { ui.speed = Number(b.dataset.speed); ui.render(); }; });
$('skip').onclick = () => {
  ui.advance(990 - ui.state.time);
  ui.say('Sore hari. Siapkan bahan sebelum jam 17.00!');
  ui.render();
};
$('travel').onclick = () => ui.travel();
$('open-now').onclick = () => ui.openNow();
$('delivery').onclick = () => ui.select({ kind: 'delivery' });
$('close').onclick = () => ui.select(null);
$('prev').onclick = () => ui.step(-1);
$('next').onclick = () => ui.step(1);
$('zoom-in').onclick = () => current().zoom(1.2);
$('zoom-out').onclick = () => current().zoom(1 / 1.2);
$('mute').onclick = () => { toggleMute(); ui.render(); };
$('reset').onclick = () => {
  if (!window.confirm('Hapus semua kemajuan?')) return;
  window.removeEventListener('pagehide', savePage);
  localStorage.removeItem(SAVE);
  location.reload();
};
const savePage = () => ui.save();
window.addEventListener('pagehide', savePage);
$('popup').addEventListener('close', () => {
  const next = ui.queued;
  ui.queued = null;
  if (next) ui.popup(...next);
  else ui.render();
});
