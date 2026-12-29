// Lembar bawah: lapak, petak, kios, dan jasa antar.
import { PARKING, buildParking, parkingBlock, parkingCrowd, parkingLevel } from '../rules/parking.js';
import { facilityBenefit } from '../rules/insights.js';
import { PATIENCE, ROTATABLE, maxLevel } from '../rules/constants.js';
import { queueInfo, serveMinutes, staffBenefit } from '../rules/staff.js';
import { AWAY_HOURS } from '../rules/offline.js';
import { GATE_PULL, NOISE_BY_BLOCK, PARKIR, care, careCost, moveEffects } from '../rules/conditions.js';
import { DELIVERY_MARKUP, GOODS, ITEMS, MAX_LEVEL, OPEN, VENDORS } from '../rules/constants.js';
import { blockNeeds, buyBlock, buyMarket, deliveryCost, deliveryFee, deliveryMinutes, marketOpen, marketPrice, orderDelivery, saleValue, wageIfSold, wholesale } from '../rules/economy.js';
import { PLANS, planPrice, subscribe, subscriptionDays } from '../rules/offline.js';
import { BH, BLOCKS, BLOCK_SIZE, BW, blockOf, cityOf } from '../rules/places.js';
import { placeBlock, spotFor } from '../rules/land.js';
import { TRAITS, assign } from '../rules/staff.js';
import { build, buildCost, buildTime, demolish, fairPrice, moveBlock, moveCost, moveStall, rotateStall, MOVE_MINUTES, setPrice, stallName, upgrade, upgradeCost, upgradeTime } from '../rules/stalls.js';
import { $, CATEGORIES, categoryOf, goodFrame, icon, neededItems, rp } from './dom.js';
import { isPhone } from './inbox.js';
import { UNLOCK, buildBlock, rushCost, sold, upgradeBlock } from '../rules/balai.js';
import { shoppingList } from '../rules/insights.js';
import { PERKS, PERK_LEVELS, PERK_TEXT } from '../rules/perks.js';
import { span } from './career.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

// Pos berpetugas tetap bekerja di level lamanya selama ditingkatkan.
export const workNote = st => (st.pindah ? 'Tutup sampai selesai dipindahkan.' : !st.next ? 'Belum bisa dipakai.' : st.type === 'pangkalan' ? 'Tetap bekerja selama ditingkatkan.' : GOODS[st.type].aktif ? 'Petugas tetap bertugas, tetapi manfaat malam hari pos ini jeda sampai selesai.' : GOODS[st.type].facility ? 'Ditingkatkan sambil ditutup.' : 'Lapak tutup selama direnovasi.');

const SHORTCUTS = [5, 10, 20, 50, 100]; // jumlah sekali ketuk saat belanja

export const sheetsMethods = {
  // Satu baris bahan: pintasan jumlah, kolom isian bebas (mulai dari start), dan harga yang ikut berubah.
  shopRow(box, key, start, price, buy) {
    const item = ITEMS[key], row = document.createElement('div');
    row.className = 'shop';
    const name = document.createElement('span');
    name.className = 'shop-name';
    const stock = Object.assign(document.createElement('small'), { textContent: `di gudang ${this.state.stock[key]}` });
    name.append(icon(`icon_${key}`, 28), item.name, stock);
    // Baris pertama pintasan jumlah, baris kedua jumlah bebas dan tombol beli.
    const controls = document.createElement('span'), order = document.createElement('span');
    controls.className = 'shop-controls';
    order.className = 'shop-order';
    SHORTCUTS.forEach(n => this.button(controls, `+${n}`, () => buy(n)).setAttribute('aria-label', `Beli ${n} ${item.name}`));
    const input = document.createElement('input');
    input.type = 'number';
    input.min = 1;
    input.max = 999;
    input.value = this.qty[key] ?? start;
    input.setAttribute('aria-label', `Jumlah ${item.name}`);
    order.append(input);
    const submit = this.button(order, '', () => buy(Number(input.value)), 'primary');
    const update = () => {
      const n = Number(input.value), ok = Number.isInteger(n) && n > 0 && n <= 999;
      this.qty[key] = input.value;
      submit.textContent = ok ? `Beli ${rp(price(n))}` : 'Isi 1–999';
      submit.disabled = !ok;
    };
    input.oninput = update;
    input.onkeydown = e => { if (e.key === 'Enter' && !submit.disabled) buy(Number(input.value)); };
    update();
    row.append(name, controls, order);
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
    // Menyaring kartu yang sudah ada (bukan menggambar ulang), supaya kursor tidak lepas saat mengetik.
    const search = el('input', 'build-search wide');
    Object.assign(search, { type: 'search', placeholder: 'Cari bangunan…', value: this.query ?? '' });
    search.setAttribute('aria-label', 'Cari bangunan');
    const typing = document.activeElement?.classList.contains('build-search');
    box.append(search, bar);
    // Yang bisa dibangun sekarang di atas, termurah dulu; yang terkunci dilipat di bawah.
    const list = Object.keys(GOODS).filter(type => sold(s, type) && (current === 'all' || categoryOf(type) === current))
      .sort((x, y) => buildCost(s, x) - buildCost(s, y));
    const locked = list.filter(type => UNLOCK[type] > s.balai).sort((x, y) => UNLOCK[x] - UNLOCK[y]);
    const open = list.filter(type => !locked.includes(type));
    const shown = open.map(type => this.buildCard(type, block, sel)), cards = el('div', 'build-list wide', ...shown);
    box.append(cards);
    // Uang dan tukang berubah selagi lembar terbuka (lihat hud).
    this.live = { stats: cards, fill: () => shown.forEach(card => card.refresh()) };
    if (!open.length) cards.append(el('p', 'small', 'Belum ada yang terbuka di kategori ini.'));
    if (locked.length) box.append(el('details', 'build-locked wide', el('summary', '', `Terkunci (${locked.length})`),
      el('div', 'build-list', ...locked.map(type => this.buildCard(type, block, sel)))));
    const none = el('p', 'small wide', 'Tidak ada bangunan yang cocok. Coba kata lain atau kategori Semua.');
    box.append(none);
    const filter = () => {
      this.query = search.value;
      const q = search.value.trim().toLowerCase();
      box.querySelectorAll('.build-card').forEach(card => { card.hidden = !card.querySelector('strong').firstChild.textContent.toLowerCase().includes(q); });
      const group = box.querySelector('.build-locked');
      if (group) {
        const hits = group.querySelectorAll('.build-card:not([hidden])').length;
        group.hidden = !hits;
        if (q) group.open = true;
      }
      none.hidden = !!box.querySelector('.build-card:not([hidden])');
    };
    search.oninput = filter;
    filter();
    if (typing) search.focus();
  },

  buildCard(type, block, sel) {
    const s = this.state, g = GOODS[type], cost = buildCost(s, type), why = el('small', 'bad');
    const owned = s.stalls.filter(st => st?.type === type).length;
    const about = g.income ? `±${rp(g.income * 100)} per 100 pengunjung` : g.facility ? g.effect : `Jual ${rp(g.fair)} · butuh ${ITEMS[g.item].name}`;
    const card = el('button', 'build-card');
    card.append(el('span', 'build-icon', icon(goodFrame(type), 40)),
      el('span', 'build-info',
        el('strong', '', g.name, owned ? el('em', '', `punya ${owned}`) : ''),
        el('span', '', about),
        el('small', '', `${g.size}×${g.size} petak · ${span(buildTime(type))}${g.daya ? ` · listrik ${g.daya}` : ''}`)),
      el('span', 'build-price', el('strong', '', rp(cost)), why));
    card.refresh = () => {
      const reason = buildBlock(s, type), short = cost - s.money;
      why.textContent = reason || (short > 0 ? `kurang ${rp(short)}` : '');
      card.disabled = !!reason || short > 0;
    };
    card.refresh();
    card.onclick = () => this.startPlacing(type, block, sel.c, sel.r);
    return card;
  },

  placeSheet(box, title, note) {
    const s = this.state, p = this.placing;
    if (!p) return this.select(null);
    const { type, block, c, r, from, dir } = p, g = GOODS[type], moving = from !== undefined;
    const far = moving && blockOf(from) !== block;
    const slot = moving && !far ? from : this.placingSlot();
    const reason = (far && moveBlock(s, from, block)) || (slot < 0 ? 'Komplek ini sudah penuh' : placeBlock(s, block, type, c, r, from, dir));
    title(`${moving ? 'Pindahkan' : 'Taruh'} ${g.name}`);
    $('note').classList.toggle('bad', !!reason);
    note(reason || (far ? `Pindah komplek: ${rp(moveCost(s.stalls[from]))}, 1 tukang, tutup ${span(MOVE_MINUTES)}.` : 'Posisi ini bisa. Geser bangunannya di peta, atau ketuk tempat tujuan.'));
    const rows = far ? moveEffects(s, from, block) : [];
    if (rows.length) box.append(el('ul', 'checklist wide', ...rows.map(([name, a, z]) => el('li', '', `${name}: ${a} → ${z}`))));
    const done = () => { this.placing = null; this.selected = { kind: 'plot', id: slot }; };
    const ok = this.button(box, far ? `Pindahkan ke sini ${rp(moveCost(s.stalls[from]))}` : moving ? 'Pindahkan ke sini' : `Bangun di sini ${rp(buildCost(s, type))}`, () => {
      if (far) {
        return this.ask(`Pindahkan ${g.name}?`, moveCost(s.stalls[from]), () => {
          const moved = moveStall(s, from, c, r, block, dir);
          if (moved) done();
          this.act(moved, `Tukang mulai memindahkan ${g.name}.`, 'Tidak bisa dipindahkan ke situ.');
        }, `Tutup ${span(MOVE_MINUTES)} selama dikerjakan dan tidak bisa dibatalkan.`);
      }
      if (moving) {
        const moved = moveStall(s, slot, c, r, block, dir);
        if (moved) done();
        return this.act(moved, `${g.name} dipindahkan.`, 'Tidak bisa dipindahkan ke situ.');
      }
      this.ask(`Bangun ${g.name}?`, buildCost(s, type), () => {
        const built = build(s, slot, type, { c, r, dir });
        if (built) done();
        this.act(built, g.facility ? `Tukang mulai membangun ${g.name}.` : `Tukang mulai membangun ${g.name}. Siapkan ${ITEMS[g.item].name}.`, 'Tidak bisa dibangun di situ.');
      });
    }, 'primary wide place-ok');
    ok.disabled = !!reason;
    if (ROTATABLE.has(type)) this.button(box, 'Putar', () => { this.placing = { ...p, dir: (dir + 1) % 4 }; this.render(); }, 'wide');
    this.button(box, 'Batal', () => this.select(moving ? { kind: 'plot', id: from } : null), 'wide');
  },

  moveButton(box, i, st) {
    const b = this.button(box, 'Pindahkan', () => this.startPlacing(st.type, blockOf(i), st.c, st.r, i), 'wide');
    b.disabled = this.state.time >= OPEN;
    if (b.disabled) b.append(el('small', '', 'Hanya siang hari, sebelum pasar buka'));
    if (!ROTATABLE.has(st.type)) return;
    const turn = this.button(box, 'Putar', () => this.act(rotateStall(this.state, i), '', 'Tidak ada arah lain yang muat di sini.'), 'wide');
    turn.disabled = b.disabled;
  },

  perkList(box, st) {
    const perks = PERKS[st.type].filter((_, n) => PERK_LEVELS[n] <= maxLevel(st.type));
    if (!perks.length) return;
    box.append(el('ul', 'checklist wide', ...perks.map(([name, key, value], n) =>
      el('li', st.level >= PERK_LEVELS[n] ? 'done' : '', `${st.level >= PERK_LEVELS[n] ? '✔' : `Lv${PERK_LEVELS[n]}`} ${name}: ${PERK_TEXT[key](value)}`))));
  },

  upgradeButton(box, i, st, extra) {
    const s = this.state, name = GOODS[st.type].name;
    if (st.level >= maxLevel(st.type)) return;
    const reason = upgradeBlock(s, st);
    const b = this.button(box, `Tingkatkan ke Lv${st.level + 1} ${rp(upgradeCost(st))}`, () => this.ask(`Tingkatkan ${name}?`, upgradeCost(st),
      () => this.act(upgrade(s, i), `Tukang mulai meningkatkan ${name}.`), 'Tutup selama direnovasi.'), 'primary wide');
    b.append(el('small', '', reason || `${extra}pengerjaan ${span(upgradeTime(st))}`));
    b.disabled = !!reason;
  },

  express(key) {
    const s = this.state, cost = deliveryCost(s, key, 20, true);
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
    sheet.classList.toggle('phone', isPhone(sel?.kind));
    sheet.dataset.app = sel?.kind ?? '';
    $('note').classList.remove('bad');
    box.replaceChildren();
    if (!sel) return;
    const title = text => { $('title').textContent = text; };
    const note = text => { $('note').textContent = text; };

    if (isPhone(sel.kind)) return this.inboxSheet(box, title, note, sel.kind);
    if (sel.kind === 'player' || sel.kind === 'city') {
      this.tabs(box, [['player', 'Juragan'], ['city', 'Kota']]);
      return sel.kind === 'city' ? this.citySheet(box, note) : this.playerSheet(box, title, note);
    }
    if (sel.kind === 'manage' || sel.kind === 'advice') {
      this.tabs(box, [['manage', 'Kelola'], ['advice', 'Saran']]);
      return sel.kind === 'advice' ? this.adviceSheet(box, title, note) : this.manageSheet(box, title, note);
    }
    if (sel.kind === 'bursa') return this.bursaSheet(box, title, note);
    if (sel.kind === 'lapangan') return this.fieldSheet(box, title, note);
    if (sel.kind === 'staff') return this.staffSheet(box, title, note);

    if (sel.kind === 'vendor') {
      title(VENDORS[sel.id]);
      note(marketOpen(s) ? 'Harga hari ini. Besok bisa berubah.' : 'Kios sudah tutup.');
      const used = neededItems(s);
      const sold = Object.entries(ITEMS).filter(([key, item]) => item.vendor === sel.id && used.includes(key));
      if (!sold.length) box.append(el('p', 'wide small', 'Belum ada bangunanmu yang memakai bahan dari kios ini.'));
      if (marketOpen(s)) this.restockButton(box, sold.map(([key]) => key), (key, n) => wholesale(s, key) * n, (key, n) => buyMarket(s, key, n), 'Belanjaan masuk gudang.');
      sold.forEach(([key, item]) => this.shopRow(box, key, 10, n => wholesale(s, key) * n,
        n => this.buyStock(key, n, wholesale(s, key) * n,
          () => this.act(buyMarket(s, key, n), `${n} ${item.name} masuk gudang.`, marketOpen(s) ? 'Uang tidak cukup.' : 'Kios sudah tutup.'))));
      return;
    }
    if (sel.kind === 'delivery') {
      title('Belanja: jasa antar');
      if (this.place === 'world') this.button(box, 'Pergi ke pasar induk (30 menit, tanpa ongkir)', () => this.travel(), 'gold wide');
      note(`Harga pasar +${Math.round((DELIVERY_MARKUP - 1) * 100)}% dan ongkir ${rp(deliveryFee(s))}${subscriptionDays(s) ? ' (potongan pelanggan 50%)' : ''}. Kurir butuh ${deliveryMinutes(s)} menit, lacak di kartu Sedang berjalan.`);
      this.restockButton(box, Object.keys(ITEMS), (key, n) => deliveryCost(s, key, n), (key, n) => orderDelivery(s, key, n), 'Kurir berangkat membawa belanjaan.');
      const used = neededItems(s);
      if (!used.length) box.append(el('p', 'wide small', 'Belum ada bangunan yang butuh bahan. Bangun lapak dulu.'));
      Object.entries(ITEMS).filter(([key]) => used.includes(key)).forEach(([key, item]) => this.shopRow(box, key, 20, n => deliveryCost(s, key, n),
        n => this.buyStock(key, n, deliveryCost(s, key, n),
          () => this.act(orderDelivery(s, key, n), `Kurir berangkat membawa ${item.name}.`))));
      const days = subscriptionDays(s);
      box.append(Object.assign(document.createElement('p'), { className: 'wide agenda-title', textContent: days
        ? `Langganan aktif sampai hari ke-${s.antar} (${days} hari lagi).` : 'Langganan belum aktif.' }));
      box.append(Object.assign(document.createElement('p'), { className: 'wide small', textContent: `Selama langganan aktif, ongkir pesananmu setengah harga, dan stok dibeli otomatis saat kamu offline tanpa ongkir. Membeli lagi memperpanjang. Satu hari game sekitar 9 menit nyata, jadi ${AWAY_HOURS} jam offline sekitar 56 hari.` }));
      PLANS.forEach(plan => this.button(box, `+${plan.name} ${rp(planPrice(s, plan))}`,
        () => this.ask(`Langganan ${plan.name}?`, planPrice(s, plan),
          () => this.act(subscribe(s, plan.id), `Langganan diperpanjang ${plan.name}.`))));
      return;
    }
    if (sel.kind === 'parking') {
      title('Parkiran');
      note(parkingCrowd(s) ? `Pengunjung bertambah ${Math.round(parkingCrowd(s) * 100)}% tiap malam.` : 'Parkiran menambah pengunjung dan memberi uang parkir.');
      Object.entries(PARKING).forEach(([kind, p]) => {
        const level = parkingLevel(s, kind), next = p.levels[level], job = s[`${kind}Work`], block = parkingBlock(s, kind);
        this.section(box, `${p.name}${level ? ` Lv${level}` : ''}`, el('p', 'small', level
          ? `${p.levels[level - 1].slots} slot, pengunjung +${Math.round(p.levels[level - 1].crowd * 100)}%, tarif ${rp(PARKIR[s.tarif] * p.fee)}.` : 'Belum dibangun.'));
        if (job) {
          box.append(el('p', 'wide small', `Sedang dinaikkan: ${span(job.work)} lagi.`));
          return this.rushButton(box, kind, job.work);
        }
        if (!next) return;
        const verb = level ? `Naikkan ke Lv${level + 1}` : 'Bangun';
        const b = this.button(box, `${verb} ${rp(next.price)}`, () => this.ask(`${verb} ${p.name.toLowerCase()}?`, next.price,
          () => this.act(buildParking(s, kind), level ? 'Tukang mulai mengerjakan parkiran.' : `${p.name} dibuka!`)), 'primary wide');
        b.disabled = !!block;
        b.append(el('small', '', block || `${next.slots} slot, pengunjung +${Math.round(next.crowd * 100)}%`));
      });
      if (s.parking) Object.entries(PARKIR).forEach(([key, fee]) => this.button(box, `Tarif ${key} ${rp(fee)}`,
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
      const g = GOODS[st.type];
      title(`${g.name}: ${st.next ? `naik ke level ${st.next}` : st.pindah ? 'sedang dipindahkan' : 'sedang dibangun'}`);
      note(`Selesai dalam ${span(st.work)}. ${workNote(st)}`);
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
      const top = maxLevel(st.type);
      title(top > 1 ? `${g.name} · Lv ${st.level}/${top}` : g.name);
      note(`${g.effect} Gaji petugas Rp8.000 per malam. Memakai listrik ${g.daya ?? 1}.`);
      const now = facilityBenefit(st.type, st.level), then = st.level < top ? facilityBenefit(st.type, st.level + 1) : '';
      if (g.aktif && st.type !== 'pangkalan') {
        const at = st.job && s.stalls[st.job.plot];
        const doing = at ? `${st.job.walk ? 'Menuju' : st.type === 'bengkel' ? 'Menyervis' : 'Membersihkan'} ${GOODS[at.type].name}`
          : s.incident?.guard?.plot === i ? (st.type === 'posko' ? 'Menjemput yang pingsan' : 'Mengejar copet') : st.type === 'promosi' || st.type === 'airminum' ? 'Berkeliling komplek' : 'Berjaga di pos';
        box.append(el('p', 'wide small', `Petugas: ${doing}.`));
      }
      if (st.type === 'pangkalan') {
        const toggle = () => {
          if (!s.autoStock && !window.confirm('Pekerjakan manajer stok? Selama game dibuka, tiap jam sampai 21.00 ia memesan kurir untuk bahan yang menipis dan membayarnya (harga antar + ongkir) tanpa bertanya lagi. Bisa dimatikan kapan saja.')) return;
          s.autoStock = !s.autoStock;
          this.act(true, s.autoStock ? 'Manajer stok mulai bekerja.' : 'Manajer stok berhenti.');
        };
        this.button(box, s.autoStock ? '✔ Manajer stok bekerja (ketuk untuk berhenti)' : 'Pekerjakan manajer stok', toggle, 'wide policy').setAttribute('aria-pressed', s.autoStock);
      }
      if (now) box.append(el('p', 'wide small', `Sekarang: ${now}.`));
      if (then && then !== now) box.append(el('p', 'wide small', `Lv${st.level + 1}: ${then}.`));
      if (st.type === 'kiossewa') this.leaseSection(box, i, st);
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
          ['Upah penjual (kalau laku)', `${rp(wageIfSold(st))}${st.level < MAX_LEVEL ? `, Lv${st.level + 1}: ${rp(wageIfSold({ ...st, level: st.level + 1 }))}` : ''}`],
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

      if (!s.stock[g.item]) this.button(box, `Kirim kilat 20 ${item.name} ${rp(deliveryCost(s, g.item, 20, true))}`, () => this.express(g.item), 'gold wide', `icon_${g.item}`);
      if ((g.food || size === 4) && st.kondisi < 100) this.button(box, `${g.food ? 'Bersihkan lapak' : 'Servis wahana'} ${rp(careCost(st))}`,
        () => this.ask(g.food ? `Bersihkan ${g.name}?` : `Servis ${g.name}?`, careCost(st),
          () => this.act(care(s, i), g.food ? 'Lapak kinclong lagi.' : 'Wahana lolos pemeriksaan.')), 'wide');
      if (st.level < MAX_LEVEL) {
        const after = serveMinutes(s, i, { ...st, level: st.level + 1 });
        this.upgradeButton(box, i, st, `Layanan ${queue.each} jadi ${after} menit, `);
      }
      const worker = s.staff.find(p => p.plot === i);
      if (worker) this.button(box, `Tarik ${worker.name} (${TRAITS[worker.trait].name} ${'★'.repeat(worker.skill)}, tenaga ${Math.round(worker.stamina)})`,
        () => this.act(assign(s, worker.id, null), `${worker.name} ditarik.`), 'wide').append(el('small', '', staffBenefit(s, i)));
      else s.staff.filter(p => p.plot === null).slice(0, 4).forEach(p => {
        const benefit = staffBenefit({ ...s, staff: [{ ...p, plot: i }] }, i);
        this.button(box, `Tugaskan ${p.name}: ${TRAITS[p.trait].name} ${'★'.repeat(p.skill)}`, () => this.act(assign(s, p.id, i), `${p.name} bertugas di ${g.name}.`), 'wide')
          .append(el('small', '', benefit));
      });
      this.moveButton(box, i, st);
      if (!s.staff.length) this.button(box, 'Cari karyawan', () => this.select({ kind: 'staff' }), 'wide');
      this.button(box, `Bongkar (+${rp(g.build / 2)})`, () => {
        if (window.confirm(`Bongkar ${g.name}? Uang kembali setengah.`)) this.act(demolish(s, i), 'Lapak dibongkar.');
      });
    }
  },
};
