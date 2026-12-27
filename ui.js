// Panel HTML, jam berjalan, dan penghubung antara aturan dengan peta.
const SAVE = 'lentera-malam';
const MS_PER_MINUTE = 500; // di kecepatan 1x: satu menit game = setengah detik
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}`;
const $ = id => document.getElementById(id);

// Gambar dari lembar aset untuk dipakai di panel HTML.
document.head.insertAdjacentHTML('beforeend', `<style>.icon{background-image:url(${SHEET})}</style>`);
function icon(name, size = 30) {
  const [x, y, w, h] = FRAMES[name], k = size / Math.max(w, h);
  const span = document.createElement('span');
  span.className = 'icon';
  span.setAttribute('aria-hidden', 'true');
  span.style.cssText = `width:${w * k}px;height:${h * k}px;background-size:${SHEET_SIZE[0] * k}px ${SHEET_SIZE[1] * k}px;background-position:${-x * k}px ${-y * k}px`;
  return span;
}
const neededItems = s => [...new Set(s.stalls.filter(st => st && !GOODS[st.type].facility).map(st => GOODS[st.type].item))];
const CATEGORIES = [['all', 'Semua'], ['food', 'Kuliner'], ['fun', 'Permainan'], ['ride', 'Wahana'], ['facility', 'Fasilitas']];
const categoryOf = type => (GOODS[type].facility ? 'facility' : GOODS[type].size === 4 ? 'ride' : GOODS[type].food ? 'food' : 'fun');
const goodFrame = type => GOODS[type].facility ? type : ({ komidi: 'horse0', bianglala: 'gondola1', hantu: 'hantu_ghost' }[type] ?? `icon_${GOODS[type].item}`);

// Isi laporan penutupan: ringkasan, sebab batal beli, rincian lapak, uang, dan saran.
// Acara yang sedang atau akan berlangsung beserta daftar persiapannya.
function agendaView(s) {
  const node = (tag, className, text) => {
    const n = document.createElement(tag);
    n.className = className;
    n.textContent = text;
    return n;
  };
  const now = eventOn(s.day), next = upcoming(s.day);
  const block = (event, when) => {
    const list = node('ul', 'checklist', '');
    event.needs(s).forEach(n => list.append(node('li', n.ok ? 'done' : '', `${n.ok ? '✔' : '○'} ${n.text}`)));
    return [node('p', 'agenda-title', `${event.name}, ${when}`), node('p', 'small', event.tip), list];
  };
  const parts = [];
  if (now) parts.push(...block(now, 'hari ini'));
  if (next) parts.push(...block(next.event, `${next.ahead} hari lagi`));
  if (!parts.length) parts.push(node('p', 'small', 'Belum ada acara dalam 3 hari ke depan.'));
  return parts;
}

// Bilah kondisi 0..100 dengan angka, supaya tidak hanya bergantung pada warna.
function meter(name, value, text = String(Math.round(value))) {
  const row = document.createElement('div');
  row.className = 'meter';
  const label = document.createElement('span'), amount = document.createElement('strong'), bar = document.createElement('meter');
  label.textContent = name;
  amount.textContent = text;
  Object.assign(bar, { min: 0, max: 100, low: 40, high: 70, optimum: 100, value });
  bar.setAttribute('aria-label', `${name}: ${text}`);
  row.append(label, amount, bar);
  return row;
}

// Ringkasan temuan riset dan artinya di dalam game.
const GUIDE = [
  ['Sampah', 'Studi pasar malam Selangor menilai pengelolaan sampah paling sering terabaikan.', 'Tiap porsi menambah sampah. Pos Kebersihan dan Bank Sampah membersihkan; Bank Sampah juga menghasilkan uang.'],
  ['Higiene makanan', 'Studi Cebu: beban kerja dan umpan balik menentukan budaya keamanan pangan.', 'Lapak makanan makin kotor saat ramai dan saat penjual lelah. Bersihkan sebelum di bawah 20 atau ada yang sakit.'],
  ['Kepuasan pengunjung', 'Ulasan pasar malam Phuket: ragam, harga terjangkau, dan suasana paling menentukan.', 'Ragam jualan menambah pengunjung. Harga di atas wajar membuat batal beli.'],
  ['Antrean', 'Antrean bisa terbaca sebagai tanda laris, asal ruang tunggunya nyaman.', 'Antrean pendek menarik pembeli. Lesehan membuat mereka mau menunggu lebih lama.'],
  ['Tata letak', 'Simulasi Shida Night Market: daya tarik tiap titik mengubah arus pejalan.', 'Blok dekat gerbang lebih ramai. Wahana dan panggung menarik pembeli ke lapak sebloknya.'],
  ['Keselamatan wahana', 'Pemberitaan: sandaran kora-kora patah, bianglala dan seluncuran roboh.', 'Kelaikan wahana turun tiap malam. Servis sebelum di bawah 40.'],
  ['Listrik dan api', 'Pemberitaan: anak tersengat listrik di pasar malam hingga warga marah.', 'Beban melebihi daya memicu korsleting. Kompor lapak bisa terbakar; siapkan Pos Damkar.'],
  ['Izin, pungli, parkir', 'Pasar malam tanpa izin di Yogyakarta dipersoalkan, termasuk parkir di atas tarif.', 'Izin keramaian berlaku 10 malam. Preman bisa ditolak kalau ada pos keamanan dan izin. Parkir mahal dibenci warga.'],
  ['Warga sekitar', 'Akses jalan terpakai parkir dan sampah adalah keluhan yang umum.', 'Bising, sampah, dan parkir menurunkan hubungan warga. Kas RT memulihkannya.'],
  ['Penghidupan pedagang', 'Survei pedagang pasar malam: pendapatan rendah tak menentu, dan gangguan tidur lebih sering.', 'Cuaca dan tanggal tua menggoyang pendapatan. Penjual bisa lelah; beri libur atau shift.'],
];
function guideView() {
  const node = document.createElement('div');
  node.className = 'report';
  GUIDE.forEach(([title, finding, inGame]) => {
    const panel = document.createElement('section');
    panel.className = 'panel';
    const h = document.createElement('h3'), a = document.createElement('p'), b = document.createElement('p');
    h.textContent = title;
    a.textContent = finding;
    b.textContent = `Di game: ${inGame}`;
    panel.append(h, a, b);
    node.append(panel);
  });
  return node;
}

// Rekap penjualan dari hari-hari sebelumnya.
function historyView(s) {
  const el = (tag, className, ...children) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
  };
  const days = s.history;
  if (!days.length) return el('p', '', 'Belum ada catatan. Rekap muncul setelah pasar malam pertama tutup.');

  const sum = key => days.reduce((total, d) => total + d[key], 0);
  const best = days.reduce((a, d) => (d.revenue > a.revenue ? d : a));
  const tile = (name, value, note) => el('div', 'tile', el('span', '', name), el('strong', '', value), el('small', '', note));
  const tiles = el('div', 'tiles',
    tile('Total omzet', rp(sum('revenue')), `${days.length} malam tercatat`),
    tile('Rata-rata per malam', rp(Math.round(sum('revenue') / days.length)), `laba kotor ${rp(Math.round((sum('revenue') - sum('cost')) / days.length))}`),
    tile('Malam terbaik', rp(best.revenue), `hari ke-${best.day}, ${CITIES[best.city].name}`),
    tile('Total terjual', sum('sold').toLocaleString('id-ID'), `dari ${sum('visitors').toLocaleString('id-ID')} pengunjung`));

  const recent = days.slice(-14), top = Math.max(1, ...recent.map(d => d.revenue));
  const chart = el('div', 'bars', ...recent.map(d => {
    const bar = el('span', 'bar-col', el('i', ''), el('small', '', String(d.day)));
    bar.firstChild.style.height = `${Math.round((d.revenue / top) * 100)}%`;
    bar.title = `Hari ${d.day}: ${rp(d.revenue)}`;
    return bar;
  }));
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', `Omzet ${recent.length} malam terakhir, tertinggi ${rp(top)}. Rinciannya ada di tabel.`);

  const sales = {};
  days.forEach(d => Object.entries(d.items).forEach(([type, v]) => {
    sales[type] ??= { sold: 0, revenue: 0 };
    sales[type].sold += v.sold;
    sales[type].revenue += v.revenue;
  }));
  const table = (headers, rows) => {
    const node = el('table', '');
    const head = node.createTHead().insertRow();
    headers.forEach(h => head.append(el('th', '', h)));
    const body = node.createTBody();
    rows.forEach(cells => {
      const row = body.insertRow();
      cells.forEach(c => row.insertCell().append(c));
    });
    return node;
  };
  const panel = (title, ...children) => el('section', 'panel', el('h3', '', title), ...children);

  const REASONS = [['soldOut', 'Bahan habis'], ['pricey', 'Kemahalan'], ['queued', 'Antre terlalu lama'], ['browsing', 'Cuma lihat-lihat']];
  const left = d => REASONS.reduce((n, [k]) => n + (d[k] ?? 0), 0);
  const spoiledValue = list => list.reduce((n, x) => n + x.value, 0);

  const everyone = Math.max(1, sum('visitors'));
  const reasons = table(['Alasan pulang tanpa beli', 'Orang', 'Dari pengunjung'], REASONS.map(([k, name]) => {
    const n = days.reduce((total, d) => total + (d[k] ?? 0), 0);
    return [name, n.toLocaleString('id-ID'), `${Math.round((n / everyone) * 100)}%`];
  }));

  const waste = {};
  days.forEach(d => (d.spoiled ?? []).forEach(x => {
    waste[x.item] ??= { qty: 0, value: 0 };
    waste[x.item].qty += x.qty;
    waste[x.item].value += x.value;
  }));
  const wasteRows = Object.entries(waste);
  const wasted = wasteRows.length
    ? table(['Bahan', 'Basi', 'Kerugian'], wasteRows.map(([k, v]) => [el('span', 'stall', icon(`icon_${k}`, 24), ITEMS[k].name), String(v.qty), rp(v.value)]))
    : el('p', '', 'Belum ada bahan yang basi.');

  const dayDetail = (d, n) => {
    const missed = d.soldOut + d.pricey + d.queued;
    const basi = d.spoiled?.reduce((total, x) => total + x.qty, 0);
    const node = el('details', 'day', el('summary', '', el('strong', '', `Hari ${d.day}, ${CITIES[d.city].name}`),
      el('span', '', rp(d.revenue)), el('span', missed ? 'down' : '', `${missed} kecewa`), el('span', basi ? 'down' : '', basi === undefined ? '' : `${basi} basi`)));
    node.open = !n;
    const facts = el('dl', 'ledger');
    const fact = (name, value) => facts.append(el('dt', '', name), el('dd', '', value));
    fact('Pembeli', `${d.sold} dari ${d.visitors}`);
    fact('Laba kotor', rp(d.revenue - d.cost));
    fact('Pengeluaran', rp(d.spent));
    fact('Uang akhir', rp(d.money));
    fact('Reputasi', `★ ${d.rep}`);
    node.append(facts);

    node.append(el('h4', '', `Kenapa ${left(d)} orang pulang tanpa beli`), table(['Alasan', 'Orang'], REASONS.filter(([k]) => d[k] !== undefined).map(([k, name]) => [name, String(d[k])])));
    const stalls = Object.entries(d.items).filter(([, v]) => v.soldOut || v.pricey || v.queued);
    if (stalls.length) {
      node.append(el('h4', '', 'Di lapak mana'), table(['Lapak', 'Habis', 'Mahal', 'Antre'],
        stalls.map(([type, v]) => [GOODS[type].name, String(v.soldOut), String(v.pricey), String(v.queued)])));
    }
    node.append(el('h4', '', 'Stok basi'));
    if (!d.spoiled) node.append(el('p', '', 'Rincian hari ini belum tercatat.'));
    else if (!d.spoiled.length) node.append(el('p', '', 'Tidak ada yang basi.'));
    else node.append(table(['Bahan', 'Jumlah', 'Kerugian'], d.spoiled.map(x => [ITEMS[x.item].name, String(x.qty), rp(x.value)])),
      el('p', 'down', `Total kerugian ${rp(spoiledValue(d.spoiled))}`));
    if (d.tips.length) node.append(el('h4', '', 'Catatan dan saran'), el('ul', 'tips', ...d.tips.map(t => el('li', '', t))));
    return node;
  };

  return el('div', 'report', tiles,
    panel(`Omzet ${recent.length} malam terakhir (tertinggi ${rp(top)})`, chart),
    panel('Jualan terlaris', table(['Lapak', 'Terjual', 'Omzet'], Object.entries(sales).sort((a, b) => b[1].revenue - a[1].revenue)
      .map(([type, v]) => [el('span', 'stall', icon(goodFrame(type), 24), GOODS[type].name), String(v.sold), rp(v.revenue)]))),
    el('div', 'columns', panel('Kenapa pelanggan pulang (semua hari)', reasons), panel('Stok basi (semua hari)', wasted)),
    panel('Catatan per hari (ketuk untuk rincian)', ...[...days].reverse().map(dayDetail)));
}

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
  const goalMoney = cityOf(ui.state).target;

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
  const outcomes = [['Jadi beli', e.sold, 'ok'], ['Bahan habis', e.soldOut, 'empty'], ['Antre lama', e.queued, 'wait'], ['Kemahalan', e.pricey, 'pricey'], ['Cuma lihat', e.browsing, 'look']];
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
  ['Lapak', 'Laku', 'Omzet', 'Habis', 'Antre', 'Mahal'].forEach(name => head.append(el('th', '', name)));
  const body = table.createTBody();
  e.rows.forEach(r => {
    const row = body.insertRow();
    row.insertCell().append(el('span', 'stall', icon(goodFrame(r.type), 24), r.count > 1 ? `${GOODS[r.type].name} ×${r.count}` : GOODS[r.type].name));
    [`${r.sold}/${r.visitors}`, rp(r.revenue), r.soldOut, r.queued, r.pricey].forEach((v, n) => {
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
  if (m.bills) line('Sewa, gaji, dan cicilan', `− ${rp(m.bills)}`, 'down');
  if (m.loan) line('Pinjaman koperasi', `+ ${rp(m.loan)}`, 'up');
  if (m.branches) line('Setoran cabang', `+ ${rp(m.branches)}`, 'up');
  if (m.other) line('Parkir, daur ulang, bantuan', `+ ${rp(m.other)}`, 'up');
  line('Uang sekarang', rp(m.end), 'total');

  const goal = el('progress');
  goal.max = goalMoney;
  goal.value = m.end;
  goal.setAttribute('aria-label', 'Menuju target');
  const progress = panel('Perkembangan',
    el('p', 'between', el('span', '', `Target ${rp(goalMoney)}`), el('strong', '', `${Math.min(100, Math.floor((m.end / goalMoney) * 100))}%`)),
    goal,
    el('p', 'between', el('span', '', 'Reputasi'),
      el('strong', e.repChange > 0 ? 'up' : e.repChange < 0 ? 'down' : '', `★ ${e.rep} (${e.repChange > 0 ? 'naik' : e.repChange < 0 ? 'turun' : 'tetap'})`)));
  if (e.mission) progress.append(el('p', 'badge', `Misi selesai: ${e.mission.text}`));
  if (e.spoiled.length) progress.append(el('p', 'between', el('span', '', 'Basi semalam'),
    el('strong', 'down', e.spoiled.map(x => `${x.qty} ${ITEMS[x.item].name}`).join(', '))));

  if (e.debt) progress.append(el('p', 'between', el('span', '', 'Utang koperasi'), el('strong', 'down', rp(e.debt))));
  if (e.agenda) progress.append(el('p', 'badge', e.agenda.won ? `${e.agenda.name} sukses! +${rp(e.agenda.reward)}` : `${e.agenda.name}: bonus terlewat`));

  const k = e.kondisi;
  const left = el('div', 'column', panel('Hasil kunjungan', stack, legend));
  if (e.libur) left.prepend(panel('Malam libur', el('p', '', 'Pasar tutup. Penjual beristirahat dan lapak dibersihkan.')));
  if (e.notes.length) left.prepend(panel('Peristiwa malam ini', el('ul', 'tips', ...e.notes.map(t => el('li', '', t)))));
  left.append(panel('Kondisi pasar', meter('Kebersihan', k.bersih), meter('Hubungan warga', k.warga), meter('Tenaga penjual', 100 - k.lelah),
    el('p', 'between', el('span', '', 'Izin keramaian'), el('strong', k.izin <= 2 ? 'down' : '', k.izin > 0 ? `${k.izin} malam lagi` : 'habis'))));
  if (e.rows.length) left.append(panel('Per lapak', table));
  const right = el('div', 'column',
    panel('Saran untuk besok', el('ul', 'tips', ...e.tips.map(t => el('li', '', t)))),
    ...(upcoming(ui.state.day - 1) || eventOn(ui.state.day) ? [panel('Agenda', ...agendaView(ui.state))] : []),
    panel('Uang hari ini', ledger));
  left.append(progress);
  return el('div', 'report', tiles, el('div', 'columns', left, right));
}

const ui = {
  state: load(localStorage.getItem(SAVE)),
  qty: {},
  category: 'all',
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
      } else if (e.kind === 'built') {
        const st = s.stalls[e.plot], name = st && GOODS[st.type].name;
        this.say(`${name} ${e.upgraded ? `naik ke level ${st.level}` : 'selesai dibangun'}!${e.mission ? ` Misi selesai! +${rp(e.mission.reward)}` : ''}`);
        sfx('coin');
        if (world) {
          this.world.sync(s, this.selected);
          this.world.celebrate(e.plot, e.upgraded ? 'Naik level!' : 'Selesai!');
        }
        if (this.selected?.kind === 'plot' && this.selected.id === e.plot) this.sheet();
      } else if (e.kind === 'incident') {
        this.speed = 1; // beri waktu untuk memutuskan
        this.say(INCIDENTS[e.type].title);
        sfx('no');
        this.render();
      } else if (e.kind === 'expired') {
        this.say(e.text);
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

  // Bagian panel yang berubah tiap detik; tombol tidak dibuat ulang di sini.
  hud() {
    const s = this.state, w = WEATHER[s.weather];
    $('clock').textContent = `${s.time < 660 ? '🌅' : s.time < 1020 ? '☀️' : s.time < 1110 ? '🌇' : '🌙'} ${clock(s.time)}`;
    $('day').textContent = `Hari ${s.day}, ${cityOf(s).name}`;
    $('money').textContent = rp(s.money);
    $('stars').textContent = '★'.repeat(Math.floor(s.rep)) + (s.rep % 1 ? '½' : '') + '☆'.repeat(5 - Math.ceil(s.rep));
    $('stars').setAttribute('aria-label', `Reputasi ${s.rep} dari 5`);
    const pay = payday(s.day);
    $('weather').textContent = `${w.icon} ${w.name}: ${w.tip}${pay ? ` Tanggal ${pay}.` : ''}`;
    const days = permitDays(s);
    $('vitals').textContent = `🧹 ${Math.round(s.bersih)}  🏘️ ${Math.round(s.warga)}  ⚡ ${powerUse(s)}/${powerCap(s)}  📜 ${days > 0 ? `${days} mlm` : 'habis'}`;
    $('vitals').setAttribute('aria-label', `Kebersihan ${Math.round(s.bersih)}, warga ${Math.round(s.warga)}, listrik ${powerUse(s)} dari ${powerCap(s)}, izin ${Math.max(0, days)} malam`);
    const goal = cityOf(s).target;
    $('goal').value = Math.min(1, s.money / goal);
    $('goal-text').textContent = `Target ${rp(goal)}${s.debt ? `, utang ${rp(s.debt)}` : ''}`;
    const now = eventOn(s.day), next = upcoming(s.day);
    $('agenda-line').textContent = now ? `Hari ini: ${now.name}` : next ? `${next.event.name} ${next.ahead} hari lagi` : '';
    const m = MISSIONS[s.mission];
    $('mission').textContent = m ? `Misi: ${m.text} (+${rp(m.reward)})` : 'Semua misi selesai!';
    const used = new Set(neededItems(s));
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
    this.alerts();
    const night = s.time >= OPEN;
    $('tonight').textContent = night ? `Malam ini: ${s.night.sold} terjual, ${rp(s.night.revenue)}` : '';
  },

  // Saat pasar buka dan ada bahan habis: tombol kurir kilat.
  alerts() {
    const s = this.state, open = s.time >= OPEN;
    const needed = neededItems(s);
    const empty = open ? needed.filter(k => !s.stock[k] && !s.orders.some(o => o.item === k)) : [];
    const expiring = s.stalls.some(Boolean) && permitDays(s) <= 2;
    const shown = `${empty.join()}|${s.incident?.type ?? ''}|${expiring && permitCost(s)}`;
    if (shown === this.shownAlerts) return;
    this.shownAlerts = shown;
    $('alerts').replaceChildren();
    if (s.incident) {
      const info = INCIDENTS[s.incident.type], card = document.createElement('div');
      card.className = 'card incident';
      const head = document.createElement('strong');
      head.textContent = info.title;
      card.append(head);
      info.options(s).forEach(o => this.button(card, `${o.label}${o.cost ? ` (${rp(o.cost)})` : ''}`, () => {
        const done = resolve(s, o.id);
        this.act(!!done, done?.text);
      }));
      $('alerts').append(card);
    }
    if (expiring) this.button($('alerts'), `Perpanjang izin keramaian ${rp(permitCost(s))}`, () => this.act(renewPermit(s), 'Izin diperpanjang 10 malam.'), 'gold');
    empty.forEach(k => this.button($('alerts'), `${ITEMS[k].name} habis! Kirim kilat 20, ${rp(deliveryPrice(k, s.day, 20, true))}`,
      () => this.express(k), 'gold', `icon_${k}`));
  },

  // Daftar kiriman di jalan dengan sisa waktu dan bilah kemajuan.
  tracker() {
    const s = this.state, box = $('tracker'), now = s.day * 1440 + s.time;
    const jobs = [
      ...s.orders.map(o => ({ name: `Kurir: ${o.qty} ${ITEMS[o.item].name}`, left: Math.max(0, o.at - now), max: o.dur, at: `tiba ${clock(o.at % 1440)}` })),
      ...s.stalls.filter(st => st?.work).map(st => ({ name: `${st.next ? 'Tingkatkan' : 'Bangun'} ${GOODS[st.type].name}`, left: st.work, max: st.total, at: '' })),
    ];
    while (box.children.length > jobs.length) box.lastChild.remove();
    jobs.forEach((job, n) => {
      let row = box.children[n];
      if (!row) {
        row = document.createElement('div');
        row.className = 'order';
        row.append(document.createElement('span'), document.createElement('span'), document.createElement('progress'));
        box.append(row);
      }
      const [name, eta, bar] = row.children;
      name.textContent = job.name;
      eta.textContent = `${job.left} mnt${job.at ? ', ' + job.at : ''}`;
      bar.max = job.max;
      bar.value = job.max - job.left;
      bar.setAttribute('aria-label', `Progres ${job.name}`);
    });
    // Lembar proyek yang sedang terbuka ikut diperbarui.
    if (this.work?.meter.isConnected && this.work.st.work) {
      const { note, meter, st } = this.work;
      meter.value = st.total - st.work;
      note.textContent = `Selesai dalam ${st.work} menit. ${st.next ? 'Lapak tutup selama direnovasi.' : 'Belum bisa dipakai.'}`;
    }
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

  // Satu baris bahan: pintasan jumlah, kolom isian bebas, dan harga yang ikut berubah.
  shopRow(box, key, shortcuts, price, buy) {
    const item = ITEMS[key], row = document.createElement('div');
    row.className = 'shop';
    const name = document.createElement('span');
    name.className = 'shop-name';
    name.append(icon(`icon_${key}`, 28), `${item.name}, di gudang ${this.state.stock[key]}`);
    const controls = document.createElement('span');
    controls.className = 'shop-controls';
    shortcuts.forEach(n => this.button(controls, `+${n}`, () => buy(n)).setAttribute('aria-label', `Beli ${n} ${item.name}`));
    const input = document.createElement('input');
    input.type = 'number';
    input.min = 1;
    input.max = 999;
    input.value = this.qty[key] ?? shortcuts[0];
    input.setAttribute('aria-label', `Jumlah ${item.name}`);
    controls.append(input);
    const submit = this.button(controls, '', () => buy(Number(input.value)), 'primary');
    const update = () => {
      const n = Number(input.value), ok = Number.isInteger(n) && n > 0 && n <= 999;
      this.qty[key] = input.value;
      submit.textContent = ok ? `Beli ${rp(price(n))}` : 'Isi 1–999';
      submit.disabled = !ok;
    };
    input.oninput = update;
    input.onkeydown = e => { if (e.key === 'Enter' && !submit.disabled) buy(Number(input.value)); };
    update();
    row.append(name, controls);
    box.append(row);
  },

  express(key) {
    const s = this.state;
    this.act(orderDelivery(s, key, 20, true), `Kurir kilat berangkat membawa ${ITEMS[key].name}.`);
  },

  sheet() {
    const sheet = $('sheet'), box = $('actions'), sel = this.selected, s = this.state;
    sheet.hidden = !sel;
    box.replaceChildren();
    if (!sel) return;
    const title = text => { $('title').textContent = text; };
    const note = text => { $('note').textContent = text; };

    if (sel.kind === 'agenda') {
      title('Agenda pasar');
      note('Siapkan sebelum pasar dibuka untuk mendapat bonus.');
      const wrap = document.createElement('div');
      wrap.className = 'wide';
      wrap.append(...agendaView(s));
      box.append(wrap);
      return;
    }
    if (sel.kind === 'city') return this.citySheet(box, note);
    if (sel.kind === 'manage') return this.manageSheet(box, title, note);
    if (sel.kind === 'staff') return this.staffSheet(box, title, note);

    if (sel.kind === 'vendor') {
      title(VENDORS[sel.id]);
      note(marketOpen(s) ? 'Harga hari ini. Besok bisa berubah.' : 'Kios sudah tutup.');
      Object.entries(ITEMS).filter(([, item]) => item.vendor === sel.id).forEach(([key, item]) =>
        this.shopRow(box, key, [10, 30], n => marketPrice(key, s.day) * n,
          n => this.act(buyMarket(s, key, n), `${n} ${item.name} masuk gudang.`, marketOpen(s) ? 'Uang tidak cukup.' : 'Kios sudah tutup.')));
      return;
    }
    if (sel.kind === 'delivery') {
      title('Jasa antar');
      note(`Harga pasar +15% dan ongkir Rp10.000. Kurir butuh ${DELIVERY_MINUTES} menit, lacak di panel atas.`);
      const used = neededItems(s);
      Object.entries(ITEMS).sort((a, b) => used.includes(b[0]) - used.includes(a[0])).forEach(([key, item]) => this.shopRow(box, key, [20, 50], n => deliveryPrice(key, s.day, n),
        n => this.act(orderDelivery(s, key, n), `Kurir berangkat membawa ${item.name}.`)));
      return;
    }
    if (sel.kind === 'parking') {
      title('Parkiran motor');
      note(s.parking ? 'Sudah dibangun: pengunjung bertambah 25%.' : 'Pengunjung bertambah 25% tiap malam.');
      if (!s.parking) this.button(box, `Bangun ${rp(400000)}`, () => this.act(buyParking(s), 'Parkiran dibuka!'), 'primary');
      else Object.entries(PARKIR).forEach(([key, fee]) => this.button(box, `Tarif ${key} ${rp(fee)}`,
        () => { s.tarif = key; this.act(true, `Tarif parkir ${key}.`); }).setAttribute('aria-pressed', s.tarif === key));
      return;
    }
    if (sel.kind === 'block') {
      const b = BLOCKS[sel.id];
      title(b.name);
      if (s.blocks[sel.id]) return note('Blok sudah milikmu. Ketuk petaknya.');
      if (!s.blocks[sel.id - 1]) return note(`Beli ${BLOCKS[sel.id - 1].name} dulu.`);
      note(`${BLOCK_SIZE} petak baru, ukuran 2x2 sampai 4x4.`);
      if (sel.id >= cityOf(s).blocks) return;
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
      note(`Mau diisi apa? Petak lebih besar bisa menampung wahana.\nLetak: daya tarik ×${GATE_PULL[blockOf(i)]}, bising ke warga ×${NOISE_BY_BLOCK[blockOf(i)]}.`);
      const options = Object.entries(GOODS).filter(([type]) => fits(type, i));
      // Tab hanya untuk kategori yang punya isi di petak seukuran ini.
      const tabs = CATEGORIES.filter(([id]) => id === 'all' || options.some(([type]) => categoryOf(type) === id));
      const current = tabs.some(([id]) => id === this.category) ? this.category : 'all';
      const bar = document.createElement('div');
      bar.className = 'tabs wide';
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', 'Kategori bangunan');
      tabs.forEach(([id, name]) => {
        const count = options.filter(([type]) => id === 'all' || categoryOf(type) === id).length;
        this.button(bar, `${name} ${count}`, () => { this.category = id; this.sheet(); }).setAttribute('aria-pressed', id === current);
      });
      box.append(bar);
      options.filter(([type]) => current === 'all' || categoryOf(type) === current).forEach(([type, g]) =>
        this.button(box, `${g.name} (${g.size}x${g.size}) ${rp(g.build)}, ${buildTime(type)} mnt`,
          () => this.act(build(s, i, type), g.facility ? `Tukang mulai membangun ${g.name}.` : `Tukang mulai membangun ${g.name}. Siapkan ${ITEMS[g.item].name}.`), '', goodFrame(type)));
    } else if (st.work) {
      const g = GOODS[st.type];
      title(`${g.name}: ${st.next ? `naik ke level ${st.next}` : 'sedang dibangun'}`);
      note(`Selesai dalam ${st.work} menit. ${st.next ? 'Lapak tutup selama direnovasi.' : 'Belum bisa dipakai.'}`);
      const meter = document.createElement('progress');
      meter.className = 'wide';
      meter.max = st.total;
      meter.value = st.total - st.work;
      meter.setAttribute('aria-label', 'Progres pekerjaan');
      box.append(meter);
      this.work = { note: $('note'), meter, st };
    } else if (GOODS[st.type].facility) {
      const g = GOODS[st.type];
      title(g.name);
      note(`${g.effect} Gaji petugas Rp8.000 per malam. Memakai listrik ${g.daya ?? 1}.`);
      this.button(box, `Bongkar (+${rp(g.build / 2)})`, () => {
        if (window.confirm(`Bongkar ${g.name}? Uang kembali setengah.`)) this.act(demolish(s, i), 'Fasilitas dibongkar.');
      }, 'wide');
    } else {
      const g = GOODS[st.type], item = ITEMS[g.item];
      title(`${stallName(st)} ${'★'.repeat(st.level)}`);
      const perks = ['', 'Level 2: layani lebih cepat, harga wajar naik, lampu hias.', 'Level 3: tambah karyawan, menu baru, pengunjung pasar bertambah.'];
      note(`${g.food ? `Kebersihan lapak ${Math.round(st.kondisi)}/100. ` : size === 4 ? `Kelaikan ${Math.round(st.kondisi)}/100${st.kondisi <= 0 ? ', DISEGEL' : ''}. ` : ''}Pakai ${item.name}, di gudang ${s.stock[g.item]}. Harga wajar ${rp(fairPrice(st))}. Melayani ${servers(st)} orang tiap ${serveTime(st)} menit.${st.level < MAX_LEVEL ? '\n' + perks[st.level] : ''}`);
      if ((g.food || g.size === 4) && st.kondisi < 100) this.button(box, `${g.food ? 'Bersihkan lapak' : 'Servis wahana'} ${rp(careCost(st))}`,
        () => this.act(care(s, i), g.food ? 'Lapak kinclong lagi.' : 'Wahana lolos pemeriksaan.'), 'primary wide');
      if (!s.stock[g.item]) this.button(box, `Kirim kilat 20 ${item.name} ${rp(deliveryPrice(g.item, s.day, 20, true))}`, () => this.express(g.item), 'gold wide', `icon_${g.item}`);
      const price = delta => () => { setPrice(s, i, delta); this.act(true, `Harga ${g.name}: ${rp(st.price)}`); };
      this.button(box, '− Harga', price(-500));
      this.button(box, `+ Harga (${rp(st.price)})`, price(500));
      if (st.level < MAX_LEVEL) this.button(box, `Tingkatkan ${rp(upgradeCost(st))}, ${upgradeTime(st)} mnt`,
        () => this.act(upgrade(s, i), `Tukang mulai meningkatkan ${g.name}.`), 'primary');
      const worker = s.staff.find(p => p.plot === i);
      if (worker) this.button(box, `Tarik ${worker.name} (${TRAITS[worker.trait].name} ${'★'.repeat(worker.skill)}, tenaga ${Math.round(worker.stamina)})`,
        () => this.act(assign(s, worker.id, null), `${worker.name} ditarik.`), 'wide');
      else s.staff.filter(p => p.plot === null).slice(0, 4).forEach(p => this.button(box, `Tugaskan ${p.name}: ${TRAITS[p.trait].name} ${'★'.repeat(p.skill)}`,
        () => this.act(assign(s, p.id, i), `${p.name} bertugas di ${g.name}.`)));
      if (!s.staff.length) this.button(box, 'Cari karyawan', () => this.select({ kind: 'staff' }), 'wide');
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
    const city = cityOf(this.state);
    if (this.state.won || this.state.money < city.target) return;
    this.state.won = true;
    this.save();
    this.popup('Juragan pasar malam!', [`Target ${city.name} tercapai.`,
      this.state.city < CITIES.length - 1 ? `Buka panel Kota untuk pindah (perlu reputasi ${MOVE_REP} bintang).` : 'Kamu sudah menaklukkan semua kota.']);
  },

  move() {
    const s = this.state, next = CITIES[s.city + 1];
    if (!window.confirm(`Pindah ke ${next.name}? Lahan dan lapak mulai baru, modal yang dibawa ${rp(carryOver(s))}, resep terbawa, dan ${cityOf(s).name} dikelola manajer yang menyetor ${rp(branchIncome(s))} per hari.`)) return;
    if (!moveCity(s)) return;
    this.save();
    location.reload(); // peta dibangun ulang dengan ukuran kota baru
  },

  manageSheet(box, title, note) {
    const s = this.state;
    title('Kelola pasar');
    note('Jaga kondisi pasar. Angka rendah mengurangi pengunjung dan memicu masalah.');
    const wide = (tag, ...children) => {
      const node = document.createElement(tag);
      node.className = 'wide';
      node.append(...children);
      box.append(node);
      return node;
    };
    wide('div', meter('Kebersihan', s.bersih), meter('Hubungan warga', s.warga), meter('Tenaga penjual', 100 - s.lelah),
      meter('Sisa daya listrik', Math.max(0, 100 - (powerUse(s) / powerCap(s)) * 100), `${powerUse(s)}/${powerCap(s)} dipakai`));
    const list = factors(s, 2).map(f => `${f.name} ${f.value > 1 ? '+' : '−'}${Math.round(Math.abs(f.value - 1) * 100)}%`);
    wide('p', `Pengaruh ke pengunjung: ${list.join(', ') || 'tidak ada'}.`).classList.add('small');
    const todo = warnings(s);
    if (todo.length) wide('ul', ...todo.map(t => Object.assign(document.createElement('li'), { textContent: t }))).classList.add('tips');
    Object.entries(POLICIES).forEach(([key, p]) => {
      const b = this.button(box, `${s.policy[key] ? '✔ ' : ''}${p.name}`, () => this.act(togglePolicy(s, key), `${p.name} ${s.policy[key] ? 'aktif' : 'dimatikan'}. ${p.effect}`), 'wide policy');
      b.setAttribute('aria-pressed', s.policy[key]);
      b.append(Object.assign(document.createElement('small'), { textContent: p.effect }));
    });
    this.button(box, `Perpanjang izin ${rp(permitCost(s))}`, () => this.act(renewPermit(s), 'Izin diperpanjang 10 malam.'));
    this.button(box, `Karyawan (${s.staff.length})`, () => this.select({ kind: 'staff' }));
    const libur = this.button(box, 'Liburkan malam ini', () => {
      if (!window.confirm('Tidak berjualan malam ini? Tenaga penjual pulih dan warga senang.') || !rest(s)) return;
      this.selected = null;
      this.advance(CLOSE - s.time);
      this.render();
    });
    libur.disabled = s.time >= OPEN || this.place !== 'world';
    this.button(box, 'Panduan juragan (hasil riset)', () => this.popup('Panduan juragan', guideView()), 'wide');
  },

  staffSheet(box, title, note) {
    const s = this.state;
    title(`Karyawan (${s.staff.length}/${MAX_STAFF})`);
    note(`Upah semua karyawan Rp${wagesOf(s).toLocaleString('id-ID')} per malam. Biaya rekrut sama dengan upah semalam. Tugaskan lewat lembar lapak. Pelamar berganti tiap hari.`);
    const line = text => box.append(Object.assign(document.createElement('p'), { className: 'wide between', textContent: text }));
    const info = p => `${p.name}, ${TRAITS[p.trait].name} ${'★'.repeat(p.skill)}: ${TRAITS[p.trait].effect}`;
    line('Pelamar hari ini');
    candidates(s.day).filter(c => !s.staff.some(p => p.id === c.id)).forEach(c =>
      this.button(box, `Rekrut ${info(c)}. ${rp(c.wage)}/malam`, () => this.act(hire(s, c.id), `${c.name} bergabung.`), 'wide'));
    s.staff.forEach(p => {
      const at = s.stalls[p.plot];
      line(`${info(p)}. Tenaga ${Math.round(p.stamina)}, ${at ? `di ${GOODS[at.type].name}` : 'belum ditugaskan'}.`);
      this.button(box, `Berhentikan ${p.name}`, () => {
        if (window.confirm(`Berhentikan ${p.name}?`)) this.act(dismiss(s, p.id), `${p.name} berhenti.`);
      }, 'wide');
    });
  },

  citySheet(box, note) {
    const s = this.state, city = cityOf(s), next = CITIES[s.city + 1];
    $('title').textContent = `${city.name}, ${city.kind}`;
    note(next ? `Pindah ke ${next.name} (${next.kind}): uang ${rp(city.target)} dan reputasi ${MOVE_REP} bintang.` : 'Ini kota terakhir. Kamu juragan pasar malam internasional.');
    if (next) {
      const move = this.button(box, `Pindah ke ${next.name}`, () => this.move(), 'primary wide');
      move.disabled = !canMove(s);
    }
    s.branches.forEach((b, n) => {
      const row = document.createElement('p');
      row.className = 'wide between';
      row.textContent = `Cabang ${CITIES[b.city].name}, level ${b.level}: ${rp(b.income)} per hari`;
      box.append(row);
      if (b.level < MAX_LEVEL && b.income) this.button(box, `Tingkatkan cabang ${CITIES[b.city].name} ${rp(branchUpgradeCost(b))}`,
        () => this.act(upgradeBranch(s, n), 'Manajer meningkatkan lapak cabang.'), 'wide');
    });
    const bank = document.createElement('p');
    bank.className = 'wide small';
    bank.textContent = `Koperasi: pinjam Rp200.000, kembali Rp220.000. Dicicil 10% dari omzet. Sewa dan gaji malam ini ${rp(bills(s))}.`;
    box.append(bank);
    if (s.debt) this.button(box, `Bayar utang ${rp(s.debt)}`, () => this.act(repay(s), 'Utang dibayar.'), 'wide');
    else this.button(box, 'Pinjam Rp200.000', () => this.act(borrow(s), 'Pinjaman cair.'), 'wide');
  },
};

$('delivery').prepend(icon('courier', 34));
$('agenda-btn').onclick = () => ui.select({ kind: 'agenda' });
$('city-btn').onclick = () => ui.select({ kind: 'city' });
$('manage-btn').onclick = () => ui.select({ kind: 'manage' });
$('history-btn').onclick = () => ui.popup('Riwayat penjualan', historyView(ui.state));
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
