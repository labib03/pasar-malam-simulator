// Lembar bawah: lapak, petak, kios, dan jasa antar.
import { PATIENCE } from '../rules/constants.js';
import { queueInfo, serveMinutes } from '../rules/staff.js';
import { AWAY_HOURS } from '../rules/offline.js';
import { GATE_PULL, NOISE_BY_BLOCK, PARKIR, care, careCost } from '../rules/conditions.js';
import { DELIVERY_MINUTES, GOODS, ITEMS, MAX_LEVEL, VENDORS } from '../rules/constants.js';
import { buyBlock, buyLot, buyMarket, buyParking, deliveryPrice, marketOpen, marketPrice, orderDelivery } from '../rules/economy.js';
import { PLANS, planPrice, subscribe, subscriptionDays } from '../rules/offline.js';
import { BLOCKS, BLOCK_SIZE, blockOf, cityOf, lotPrice, sizeOf } from '../rules/places.js';
import { TRAITS, assign } from '../rules/staff.js';
import { build, buildTime, demolish, fairPrice, fits, setPrice, stallName, upgrade, upgradeCost, upgradeTime } from '../rules/stalls.js';
import { $, CATEGORIES, categoryOf, goodFrame, icon, neededItems, rp } from './dom.js';
import { agendaView } from './views/agenda.js';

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
      const days = subscriptionDays(s);
      box.append(Object.assign(document.createElement('p'), { className: 'wide agenda-title', textContent: days
        ? `Langganan aktif sampai hari ke-${s.antar} (${days} hari lagi).` : 'Langganan belum aktif.' }));
      box.append(Object.assign(document.createElement('p'), { className: 'wide small', textContent: `Selama langganan aktif, stok dibeli otomatis saat kamu offline, tanpa ongkir. Membeli lagi memperpanjang. Satu hari game sekitar 9 menit nyata, jadi ${AWAY_HOURS} jam offline sekitar 56 hari.` }));
      PLANS.forEach(plan => this.button(box, `+${plan.name} ${rp(planPrice(s, plan))}`,
        () => this.act(subscribe(s, plan.id), `Langganan diperpanjang ${plan.name}.`)));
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
      const perks = ['', 'Level 2: layanan lebih cepat, harga wajar naik, lampu hias.', 'Level 3: tambah satu pelayan, menu baru, pengunjung pasar bertambah.'];
      note(perks[st.level] ?? 'Sudah level tertinggi.');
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

      if (!s.stock[g.item]) this.button(box, `Kirim kilat 20 ${item.name} ${rp(deliveryPrice(g.item, s.day, 20, true))}`, () => this.express(g.item), 'gold wide', `icon_${g.item}`);
      if ((g.food || size === 4) && st.kondisi < 100) this.button(box, `${g.food ? 'Bersihkan lapak' : 'Servis wahana'} ${rp(careCost(st))}`,
        () => this.act(care(s, i), g.food ? 'Lapak kinclong lagi.' : 'Wahana lolos pemeriksaan.'), 'wide');
      if (st.level < MAX_LEVEL) {
        const after = serveMinutes(s, i, { ...st, level: st.level + 1 });
        this.button(box, `Tingkatkan ${rp(upgradeCost(st))}`, () => this.act(upgrade(s, i), `Tukang mulai meningkatkan ${g.name}.`), 'primary wide')
          .append(el('small', '', `Layanan ${queue.each} jadi ${after} menit, pengerjaan ${upgradeTime(st)} menit`));
      }
      const worker = s.staff.find(p => p.plot === i);
      if (worker) this.button(box, `Tarik ${worker.name} (${TRAITS[worker.trait].name} ${'★'.repeat(worker.skill)}, tenaga ${Math.round(worker.stamina)})`,
        () => this.act(assign(s, worker.id, null), `${worker.name} ditarik.`), 'wide');
      else s.staff.filter(p => p.plot === null).slice(0, 4).forEach(p => {
        const after = serveMinutes({ ...s, staff: [{ ...p, plot: i }] }, i);
        this.button(box, `Tugaskan ${p.name}: ${TRAITS[p.trait].name} ${'★'.repeat(p.skill)}`, () => this.act(assign(s, p.id, i), `${p.name} bertugas di ${g.name}.`), 'wide')
          .append(el('small', '', after < queue.each ? `Layanan ${queue.each} jadi ${after} menit` : TRAITS[p.trait].effect));
      });
      if (!s.staff.length) this.button(box, 'Cari karyawan', () => this.select({ kind: 'staff' }), 'wide');
      this.button(box, `Bongkar (+${rp(g.build / 2)})`, () => {
        if (window.confirm(`Bongkar ${g.name}? Uang kembali setengah.`)) this.act(demolish(s, i), 'Lapak dibongkar.');
      });
    }
  },
};
