// Panel HTML di atas peta: status, detail petak, laporan malam.
const SAVE = 'lentera-malam';
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const $ = id => document.getElementById(id);

const ui = {
  state: load(localStorage.getItem(SAVE)),
  selected: null,
  skip: null,

  attach(world) {
    this.world = world;
    this.say(this.state.stalls.some(Boolean) ? 'Selamat datang kembali, juragan!' : 'Ketuk petak bertanda + untuk membangun lapak.');
    this.render();
  },

  say(text) { $('message').textContent = text; },

  save() { localStorage.setItem(SAVE, JSON.stringify(this.state)); },

  select(target) {
    if (this.skip) return;
    this.selected = target;
    sfx('tap');
    this.render();
  },

  act(ok, message) {
    sfx(ok ? 'tap' : 'no');
    if (!ok) return this.say('Uang tidak cukup.');
    const done = claim(this.state);
    this.say(done ? `Misi selesai! +${rp(done.reward)}` : message);
    if (done) sfx('coin');
    this.save();
    this.render();
    this.checkWin();
  },

  button(box, text, onClick, kind = '') {
    const b = document.createElement('button');
    b.textContent = text;
    b.className = kind;
    b.onclick = onClick;
    box.append(b);
    return b;
  },

  render() {
    const s = this.state, w = WEATHER[s.weather];
    $('day').textContent = `Malam ${s.day}`;
    $('money').textContent = rp(s.money);
    $('stars').textContent = '★'.repeat(Math.floor(s.rep)) + (s.rep % 1 ? '½' : '') + '☆'.repeat(5 - Math.ceil(s.rep));
    $('stars').setAttribute('aria-label', `Reputasi ${s.rep} dari 5`);
    $('weather').textContent = `${w.icon} ${w.name}: ${w.tip}`;
    $('goal').value = Math.min(1, s.money / TARGET);
    $('goal-text').textContent = `Target ${rp(TARGET)}`;
    const m = MISSIONS[s.mission];
    $('mission').textContent = m ? `Misi: ${m.text} (+${rp(m.reward)})` : 'Semua misi selesai!';
    $('mute').textContent = isMuted() ? '🔇' : '🔊';
    this.sheet();
    this.world.refresh(s, this.selected);
  },

  sheet() {
    const sheet = $('sheet'), box = $('actions'), sel = this.selected, s = this.state;
    sheet.hidden = !sel;
    box.replaceChildren();
    if (!sel) return;
    const title = text => { $('title').textContent = text; };
    const note = text => { $('note').textContent = text; };

    if (sel.kind === 'parking') {
      title('Parkiran motor');
      note(s.parking ? 'Sudah dibangun: pengunjung bertambah 25%.' : 'Pengunjung bertambah 25% tiap malam.');
      if (!s.parking) this.button(box, `Bangun ${rp(PARKING_PRICE)}`, () => this.act(buyParking(s), 'Parkiran dibuka!'), 'primary');
      return;
    }
    if (sel.kind === 'block') {
      const b = BLOCKS[sel.id];
      title(b.name);
      if (s.blocks[sel.id]) return note('Blok sudah milikmu. Ketuk petaknya.');
      if (!s.blocks[sel.id - 1]) return note(`Beli ${BLOCKS[sel.id - 1].name} dulu.`);
      note(`${BLOCK_SIZE} petak baru, masing-masing ${rp(b.lot)}.`);
      this.button(box, `Beli blok ${rp(b.price)}`, () => {
        const ok = buyBlock(s, sel.id);
        if (ok) this.selected = null;
        this.act(ok, `${b.name} jadi milikmu!`);
      }, 'primary');
      return;
    }

    const i = sel.id, block = BLOCKS[blockOf(i)], st = s.stalls[i], label = `${block.name}, petak ${i % BLOCK_SIZE + 1}`;
    if (!s.lots[i]) {
      title(label);
      note('Petak dijual. Setelah dibeli bisa diisi lapak.');
      this.button(box, `Beli petak ${rp(block.lot)}`, () => this.act(buyLot(s, i), 'Petak dibeli. Pilih lapaknya!'), 'primary');
    } else if (!st) {
      title(label);
      note('Mau diisi apa?');
      Object.entries(GOODS).forEach(([type, g]) => this.button(box, `${g.icon} ${g.name} ${rp(g.build)}`,
        () => this.act(build(s, i, type), `Lapak ${g.name} berdiri. Isi stoknya!`)));
    } else {
      const g = GOODS[st.type];
      title(`${g.icon} ${g.name} ${'★'.repeat(st.level)}`);
      note(`Stok ${st.stock}. Modal ${rp(g.cost)}, harga wajar ${rp(fairPrice(st))}.`);
      this.button(box, `+${BATCH} stok ${rp(g.cost * BATCH)}`, () => this.act(restock(s, i), `Stok ${g.name} bertambah.`), 'primary');
      if (st.level < MAX_LEVEL) this.button(box, `Tingkatkan ${rp(upgradeCost(st))}`,
        () => this.act(upgrade(s, i), 'Lapak makin ramai dan bisa jual lebih mahal.'));
      const price = delta => () => { setPrice(s, i, delta); this.act(true, `Harga ${g.name}: ${rp(st.price)}`); };
      this.button(box, '− Harga', price(-500));
      this.button(box, `+ Harga (${rp(st.price)})`, price(500));
    }
  },

  // Tombol ‹ ›: cara memilih petak tanpa mengetuk peta.
  step(delta) {
    const open = [...Array(PLOTS).keys()].filter(i => this.state.blocks[blockOf(i)]);
    const at = this.selected?.kind === 'plot' ? open.indexOf(this.selected.id) : delta > 0 ? -1 : 0;
    const id = open[(at + delta + open.length) % open.length];
    this.select({ kind: 'plot', id });
    this.world.focus(blockOf(id));
  },

  night() {
    if (this.skip) return;
    const s = this.state;
    if (!s.stalls.some(Boolean)) return this.say('Bangun minimal satu lapak dulu.');
    this.selected = null;
    this.render(); // gambar sebelum hasil dihitung supaya tidak bocor di awal animasi
    const day = s.day, result = openNight(s);
    const done = claim(s, result);
    this.save(); // disimpan sebelum animasi, jadi aman kalau tab ditutup
    document.body.classList.add('night');
    this.say(`Malam ke-${day}: ${result.visitors} pengunjung datang.`);
    this.world.setNight(true);
    this.skip = this.world.crowd(result.sales, () => {
      this.skip = null;
      document.body.classList.remove('night');
      this.world.setNight(false);
      this.render();
      this.say(`Malam ke-${day} selesai.`);
      const lines = [
        `Omzet ${rp(result.revenue)}`,
        `${result.sold} dari ${result.visitors} pengunjung membeli`,
        result.soldOut ? `${result.soldOut} pulang karena stok habis` : 'Stok aman semalaman',
        result.tooPricey ? `${result.tooPricey} batal karena harga` : 'Harga disukai pembeli',
        result.repChange > 0 ? 'Reputasi naik!' : result.repChange < 0 ? 'Reputasi turun.' : 'Reputasi tetap.',
      ];
      if (done) lines.push(`Misi selesai! +${rp(done.reward)}`);
      this.popup(`Laporan malam ke-${day}`, lines);
      this.checkWin();
    });
  },

  popup(title, lines) {
    const d = $('popup');
    if (d.open) return this.queued = [title, lines];
    $('popup-title').textContent = title;
    $('popup-body').textContent = lines.join('\n');
    d.showModal();
  },

  checkWin() {
    if (this.state.won || this.state.money < TARGET) return;
    this.state.won = true;
    this.save();
    this.popup('Juragan pasar malam!', [`Target ${rp(TARGET)} tercapai.`, 'Kamu boleh terus berjualan.']);
  },
};

$('open').onclick = () => ui.night();
$('skip').onclick = () => ui.skip?.();
$('restock').onclick = () => {
  if (!ui.state.stalls.some(st => st && st.stock < BATCH)) return ui.say('Semua stok masih cukup.');
  const cost = restockAll(ui.state);
  ui.act(cost > 0, `Stok diisi ulang, ${rp(cost)}.`);
};
$('close').onclick = () => ui.select(null);
$('prev').onclick = () => ui.step(-1);
$('next').onclick = () => ui.step(1);
$('zoom-in').onclick = () => ui.world.zoom(1.2);
$('zoom-out').onclick = () => ui.world.zoom(1 / 1.2);
$('mute').onclick = () => { toggleMute(); ui.render(); };
$('reset').onclick = () => {
  if (!window.confirm('Hapus semua kemajuan?')) return;
  localStorage.removeItem(SAVE);
  location.reload();
};
$('popup').addEventListener('close', () => {
  const next = ui.queued;
  ui.queued = null;
  if (next) ui.popup(...next);
});
