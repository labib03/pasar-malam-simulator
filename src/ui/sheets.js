// Lembar bawah: lapak, petak, kios, dan jasa antar.
import { PATIENCE } from '../rules/constants.js';
import { queueInfo, serveMinutes } from '../rules/staff.js';
import { AWAY_HOURS } from '../rules/offline.js';
import { GATE_PULL, NOISE_BY_BLOCK, PARKIR, care, careCost } from '../rules/conditions.js';
import { DELIVERY_FEE, DELIVERY_MARKUP, DELIVERY_MINUTES, GOODS, ITEMS, MAX_LEVEL, OPEN, VENDORS } from '../rules/constants.js';
import { blockNeeds, buyBlock, buyMarket, buyParking, deliveryPrice, marketOpen, marketPrice, orderDelivery, saleValue, wholesale } from '../rules/economy.js';
import { PLANS, planPrice, subscribe, subscriptionDays } from '../rules/offline.js';
import { BH, BLOCKS, BLOCK_SIZE, BW, blockOf, cityOf } from '../rules/places.js';
import { placeBlock, spotFor } from '../rules/land.js';
import { TRAITS, assign } from '../rules/staff.js';
import { build, buildCost, buildTime, demolish, fairPrice, moveStall, setPrice, stallName, upgrade, upgradeCost, upgradeTime } from '../rules/stalls.js';
import { $, CATEGORIES, categoryOf, goodFrame, icon, neededItems, rp } from './dom.js';
import { agendaView } from './views/agenda.js';
import { buildBlock, rushCost, upgradeBlock } from '../rules/balai.js';
import { shoppingList } from '../rules/insights.js';
import { PERKS, PERK_LEVELS, PERK_TEXT } from '../rules/perks.js';
import { rankBonus } from '../rules/progress.js';
import { span } from './career.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

export const sheetsMethods = {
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

  // Lahan kosong: pilih bangunan, lalu taruh.
  tileSheet(box, title, note, sel) {
    const s = this.state, block = sel.id;
    title(BLOCKS[block].name);
    note(`Pilih bangunan, lalu atur posisinya di peta. Letak komplek: daya tarik ×${GATE_PULL[block]}, bising ke warga ×${NOISE_BY_BLOCK[block]}.`);
    const current = CATEGORIES.some(([id]) => id === this.category) ? this.category : 'all';
    const bar = el('div', 'tabs wide');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Kategori bangunan');
    CATEGORIES.forEach(([id, name]) => this.button(bar, name, () => { this.category = id; this.sheet(); }).setAttribute('aria-pressed', id === current));
    box.append(bar);
    Object.entries(GOODS).filter(([type]) => current === 'all' || categoryOf(type) === current).forEach(([type, g]) => {
      const reason = buildBlock(s, type);
      const b = this.button(box, `${g.name} (${g.size}x${g.size}) ${rp(buildCost(s, type))}, ${buildTime(type)} mnt`,
        () => this.startPlacing(type, block, sel.c, sel.r), '', goodFrame(type));
      b.disabled = !!reason;
      if (reason || g.income) b.append(el('small', '', reason || `±${rp(g.income * 100)} per 100 pengunjung`));
    });
  },

  placeSheet(box, title, note) {
    const s = this.state, p = this.placing;
    if (!p) return this.select(null);
    const { type, block, c, r, from } = p, g = GOODS[type], moving = from !== undefined;
    const slot = moving ? from : this.placingSlot();
    const reason = slot < 0 ? 'Komplek ini sudah penuh' : placeBlock(s, block, type, c, r, from);
    title(`${moving ? 'Pindahkan' : 'Taruh'} ${g.name}`);
    $('note').classList.toggle('bad', !!reason);
    note(reason || 'Posisi ini bisa. Geser bangunannya di peta, atau ketuk tempat tujuan.');
    const done = () => { this.placing = null; this.selected = { kind: 'plot', id: slot }; };
    const ok = this.button(box, moving ? 'Pindahkan ke sini' : `Bangun di sini ${rp(buildCost(s, type))}`, () => {
      if (moving) {
        const moved = moveStall(s, slot, c, r);
        if (moved) done();
        return this.act(moved, `${g.name} dipindahkan.`, 'Tidak bisa dipindahkan ke situ.');
      }
      this.ask(`Bangun ${g.name}?`, buildCost(s, type), () => {
        const built = build(s, slot, type, { c, r });
        if (built) done();
        this.act(built, g.facility ? `Tukang mulai membangun ${g.name}.` : `Tukang mulai membangun ${g.name}. Siapkan ${ITEMS[g.item].name}.`, 'Tidak bisa dibangun di situ.');
      });
    }, 'primary wide place-ok');
    ok.disabled = !!reason;
    this.button(box, 'Batal', () => this.select(moving ? { kind: 'plot', id: from } : null), 'wide');
  },

  moveButton(box, i, st) {
    const b = this.button(box, 'Pindahkan', () => this.startPlacing(st.type, blockOf(i), st.c, st.r, i), 'wide');
    b.disabled = this.state.time >= OPEN;
    if (b.disabled) b.append(el('small', '', 'Hanya siang hari, sebelum pasar buka'));
  },

  perkList(box, st) {
    box.append(el('ul', 'checklist wide', ...PERKS[st.type].map(([name, key, value], n) =>
      el('li', st.level >= PERK_LEVELS[n] ? 'done' : '', `${st.level >= PERK_LEVELS[n] ? '✔' : `Lv${PERK_LEVELS[n]}`} ${name}: ${PERK_TEXT[key](value)}`))));
  },

  upgradeButton(box, i, st, extra) {
    const s = this.state, name = GOODS[st.type].name;
    if (st.level >= MAX_LEVEL) return;
    const reason = upgradeBlock(s, st);
    const b = this.button(box, `Tingkatkan ke Lv${st.level + 1} ${rp(upgradeCost(st))}`, () => this.ask(`Tingkatkan ${name}?`, upgradeCost(st),
      () => this.act(upgrade(s, i), `Tukang mulai meningkatkan ${name}.`), 'Tutup selama direnovasi.'), 'primary wide');
    b.append(el('small', '', reason || `${extra}pengerjaan ${span(upgradeTime(st))}`));
    b.disabled = !!reason;
  },

  express(key) {
    const s = this.state, cost = deliveryPrice(key, s.day, 20, true, rankBonus(s));
    this.ask(`Kirim kilat 20 ${ITEMS[key].name}?`, cost,
      () => this.act(orderDelivery(s, key, 20, true), `Kurir kilat berangkat membawa ${ITEMS[key].name}.`), this.stockNote(key, 20, cost));
  },

  // Untung kalau habis terjual, dan selisih terhadap harga pasar induk.
  stockNote(key, qty, cost) {
    const s = this.state, value = saleValue(s, key, qty), extra = cost - wholesale(s, key) * qty;
    return [value === null ? '' : `Kalau habis terjual: ${value >= cost ? 'untung' : 'rugi'} ${rp(Math.abs(value - cost))}.`,
      extra > 0 ? `${rp(extra)} lebih mahal daripada belanja di pasar induk.` : ''].filter(Boolean).join('\n');
  },

  buyStock(key, qty, cost, buy) {
    this.ask(`Beli ${qty} ${ITEMS[key].name}?`, cost, buy, this.stockNote(key, qty, cost));
  },

  // Satu tombol untuk semua bahan yang kurang menurut peminat semalam.
  restockButton(box, keys, price, order, message) {
    const list = shoppingList(this.state).filter(x => keys.includes(x.item));
    if (!list.length) return;
    const total = list.reduce((sum, x) => sum + price(x.item, x.qty), 0);
    this.button(box, `Belanja untuk besok ${rp(total)}`, () => this.ask('Belanja untuk besok?', total,
      () => this.act(list.map(x => order(x.item, x.qty)).every(Boolean), message),
      list.map(x => `${x.qty} ${ITEMS[x.item].name}`).join('\n')), 'gold wide');
  },

  sheet() {
    const sheet = $('sheet'), box = $('actions'), sel = this.selected, s = this.state;
    sheet.hidden = !sel;
    $('note').classList.remove('bad');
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
    if (sel.kind === 'player') return this.playerSheet(box, title, note);
    if (sel.kind === 'advice') return this.adviceSheet(box, title, note);
    if (sel.kind === 'manage') return this.manageSheet(box, title, note);
    if (sel.kind === 'staff') return this.staffSheet(box, title, note);

    if (sel.kind === 'vendor') {
      title(VENDORS[sel.id]);
      note(marketOpen(s) ? 'Harga hari ini. Besok bisa berubah.' : 'Kios sudah tutup.');
      const sold = Object.entries(ITEMS).filter(([, item]) => item.vendor === sel.id);
      if (marketOpen(s)) this.restockButton(box, sold.map(([key]) => key), (key, n) => wholesale(s, key) * n, (key, n) => buyMarket(s, key, n), 'Belanjaan masuk gudang.');
      sold.forEach(([key, item]) => this.shopRow(box, key, [10, 30], n => wholesale(s, key) * n,
        n => this.buyStock(key, n, wholesale(s, key) * n,
          () => this.act(buyMarket(s, key, n), `${n} ${item.name} masuk gudang.`, marketOpen(s) ? 'Uang tidak cukup.' : 'Kios sudah tutup.'))));
      return;
    }
    if (sel.kind === 'delivery') {
      title('Jasa antar');
      note(`Harga pasar +${Math.round((DELIVERY_MARKUP - 1) * 100)}% dan ongkir ${rp(DELIVERY_FEE)}. Kurir butuh ${DELIVERY_MINUTES} menit, lacak di panel atas.`);
      const days = subscriptionDays(s);
      box.append(Object.assign(document.createElement('p'), { className: 'wide agenda-title', textContent: days
        ? `Langganan aktif sampai hari ke-${s.antar} (${days} hari lagi).` : 'Langganan belum aktif.' }));
      box.append(Object.assign(document.createElement('p'), { className: 'wide small', textContent: `Selama langganan aktif, stok dibeli otomatis saat kamu offline, tanpa ongkir. Membeli lagi memperpanjang. Satu hari game sekitar 9 menit nyata, jadi ${AWAY_HOURS} jam offline sekitar 56 hari.` }));
      PLANS.forEach(plan => this.button(box, `+${plan.name} ${rp(planPrice(s, plan))}`,
        () => this.ask(`Langganan ${plan.name}?`, planPrice(s, plan),
          () => this.act(subscribe(s, plan.id), `Langganan diperpanjang ${plan.name}.`))));
      this.restockButton(box, Object.keys(ITEMS), (key, n) => deliveryPrice(key, s.day, n, false, rankBonus(s)), (key, n) => orderDelivery(s, key, n), 'Kurir berangkat membawa belanjaan.');
      const used = neededItems(s);
      Object.entries(ITEMS).sort((a, b) => used.includes(b[0]) - used.includes(a[0])).forEach(([key, item]) => this.shopRow(box, key, [20, 50], n => deliveryPrice(key, s.day, n, false, rankBonus(s)),
        n => this.buyStock(key, n, deliveryPrice(key, s.day, n, false, rankBonus(s)),
          () => this.act(orderDelivery(s, key, n), `Kurir berangkat membawa ${item.name}.`))));
      return;
    }
    if (sel.kind === 'parking') {
      title('Parkiran motor');
      note(s.parking ? 'Sudah dibangun: pengunjung bertambah 25%.' : 'Pengunjung bertambah 25% tiap malam.');
      if (!s.parking) this.button(box, `Bangun ${rp(400000)}`, () => this.ask('Bangun parkiran?', 400000, () => this.act(buyParking(s), 'Parkiran dibuka!')), 'primary');
      else Object.entries(PARKIR).forEach(([key, fee]) => this.button(box, `Tarif ${key} ${rp(fee)}`,
        () => { s.tarif = key; this.act(true, `Tarif parkir ${key}.`); }).setAttribute('aria-pressed', s.tarif === key));
      return;
    }
    if (sel.kind === 'block') {
      const b = BLOCKS[sel.id];
      title(b.name);
      if (s.blocks[sel.id]) return note('Blok sudah milikmu. Ketuk petaknya.');
      if (!s.blocks[sel.id - 1]) return note(`Beli ${BLOCKS[sel.id - 1].name} dulu.`);
      note(`Lahan ${BW}×${BH} ubin, bebas ditata, sampai ${BLOCK_SIZE} bangunan.`);
      if (sel.id >= cityOf(s).blocks) return;
      const needs = blockNeeds(s, sel.id);
      box.append(el('ul', 'checklist wide', ...needs.map(n => el('li', n.ok ? 'done' : '', `${n.ok ? '✔' : '○'} ${n.text}`))));
      const buy = this.button(box, `Beli blok ${rp(b.price)}`, () => this.ask(`Beli ${b.name}?`, b.price, () => {
        const ok = buyBlock(s, sel.id);
        if (ok) this.selected = null;
        this.act(ok, `${b.name} jadi milikmu!`);
      }), 'primary wide');
      buy.disabled = needs.some(n => !n.ok);
      return;
    }

    if (sel.kind === 'tile') return this.tileSheet(box, title, note, sel);
    if (sel.kind === 'place') return this.placeSheet(box, title, note);

    const i = sel.id, st = s.stalls[i];
    if (!st) return this.select(null);
    const size = GOODS[st.type].size;
    if (st.work) {
    } else if (st.work) {
      const g = GOODS[st.type];
      title(`${g.name}: ${st.next ? `naik ke level ${st.next}` : 'sedang dibangun'}`);
      note(`Selesai dalam ${span(st.work)}. ${st.next ? 'Lapak tutup selama direnovasi.' : 'Belum bisa dipakai.'}`);
      const meter = document.createElement('progress');
      meter.className = 'wide';
      meter.max = st.total;
      meter.value = st.total - st.work;
      meter.setAttribute('aria-label', 'Progres pekerjaan');
      box.append(meter);
      this.work = { note: $('note'), meter, st };
      if (rushCost(st.work)) this.rushButton(box, i, st.work);
    } else if (GOODS[st.type].facility) {
      const g = GOODS[st.type];
      title(`${g.name} · Lv ${st.level}/${MAX_LEVEL}`);
      note(`${g.effect} Gaji petugas Rp8.000 per malam. Memakai listrik ${g.daya ?? 1}.`);
      this.perkList(box, st);
      this.upgradeButton(box, i, st, '');
      this.moveButton(box, i, st);
      this.button(box, `Bongkar (+${rp(g.build / 2)})`, () => {
        if (window.confirm(`Bongkar ${g.name}? Uang kembali setengah.`)) this.act(demolish(s, i), 'Fasilitas dibongkar.');
      }, 'wide');
    } else {
      const g = GOODS[st.type], item = ITEMS[g.item];
      title(`${stallName(st)} · Lv ${st.level}/${MAX_LEVEL}`);
      note(st.level < MAX_LEVEL ? `Lv${st.level + 1}: harga wajar naik dan layanan lebih cepat${(st.level + 1) % 3 === 0 ? ', tambah satu pelayan' : ''}.` : 'Sudah level tertinggi.');
      this.perkList(box, st);
      const queue = queueInfo(s, i);
      const stats = el('dl', 'stats wide');
      const fill = () => {
        const now = queueInfo(s, i), row = s.night.stalls[i];
        // Yang dihitung adalah barisan yang terlihat di peta.
        const people = this.world?.queues.get(i)?.filter(e => e.arrived).length ?? 0, wait = Math.ceil((people * now.each) / now.servers);
        const list = [
          ['Antrean sekarang', people ? `${people} orang, ${wait} mnt` : 'Kosong', wait > PATIENCE ? 'bad' : wait > PATIENCE / 2 ? 'warn' : ''],
          ['Layanan', `${now.each} mnt per orang`],
          ['Kapasitas', `${now.perHour} orang per jam`],
          ['Pergi karena antre', `${row?.queued ?? 0} malam ini`, row?.queued ? 'bad' : ''],
          [item.name, `${s.stock[g.item]} di gudang`, s.stock[g.item] < 10 ? 'bad' : ''],
          ...(g.food ? [['Kebersihan lapak', `${Math.round(st.kondisi)}/100`, st.kondisi < 45 ? 'bad' : '']] : []),
          ...(size === 4 ? [['Kelaikan', st.kondisi <= 0 ? 'Disegel' : `${Math.round(st.kondisi)}/100`, st.kondisi < 40 ? 'bad' : '']] : []),
        ];
        stats.replaceChildren(...list.map(([name, value, level = '']) => el('div', level, el('dt', '', name), el('dd', '', value))));
      };
      fill();
      this.live = { stats, fill };
      box.append(stats);

      const price = delta => () => { setPrice(s, i, delta); this.act(true, `Harga ${g.name}: ${rp(st.price)}`); };
      const stepper = el('div', 'stepper wide');
      this.button(stepper, '−', price(-500)).setAttribute('aria-label', 'Turunkan harga');
      stepper.append(el('p', '', el('strong', '', rp(st.price)), el('small', st.price > fairPrice(st) ? 'bad' : '', `harga wajar ${rp(fairPrice(st))}`)));
      this.button(stepper, '+', price(500)).setAttribute('aria-label', 'Naikkan harga');
      box.append(stepper);

      if (!s.stock[g.item]) this.button(box, `Kirim kilat 20 ${item.name} ${rp(deliveryPrice(g.item, s.day, 20, true, rankBonus(s)))}`, () => this.express(g.item), 'gold wide', `icon_${g.item}`);
      if ((g.food || size === 4) && st.kondisi < 100) this.button(box, `${g.food ? 'Bersihkan lapak' : 'Servis wahana'} ${rp(careCost(st))}`,
        () => this.ask(g.food ? `Bersihkan ${g.name}?` : `Servis ${g.name}?`, careCost(st),
          () => this.act(care(s, i), g.food ? 'Lapak kinclong lagi.' : 'Wahana lolos pemeriksaan.')), 'wide');
      if (st.level < MAX_LEVEL) {
        const after = serveMinutes(s, i, { ...st, level: st.level + 1 });
        this.upgradeButton(box, i, st, `Layanan ${queue.each} jadi ${after} menit, `);
      }
      const worker = s.staff.find(p => p.plot === i);
      if (worker) this.button(box, `Tarik ${worker.name} (${TRAITS[worker.trait].name} ${'★'.repeat(worker.skill)}, tenaga ${Math.round(worker.stamina)})`,
        () => this.act(assign(s, worker.id, null), `${worker.name} ditarik.`), 'wide');
      else s.staff.filter(p => p.plot === null).slice(0, 4).forEach(p => {
        const after = serveMinutes({ ...s, staff: [{ ...p, plot: i }] }, i);
        this.button(box, `Tugaskan ${p.name}: ${TRAITS[p.trait].name} ${'★'.repeat(p.skill)}`, () => this.act(assign(s, p.id, i), `${p.name} bertugas di ${g.name}.`), 'wide')
          .append(el('small', '', after < queue.each ? `Layanan ${queue.each} jadi ${after} menit` : TRAITS[p.trait].effect));
      });
      this.moveButton(box, i, st);
      if (!s.staff.length) this.button(box, 'Cari karyawan', () => this.select({ kind: 'staff' }), 'wide');
      this.button(box, `Bongkar (+${rp(g.build / 2)})`, () => {
        if (window.confirm(`Bongkar ${g.name}? Uang kembali setengah.`)) this.act(demolish(s, i), 'Lapak dibongkar.');
      });
    }
  },
};
