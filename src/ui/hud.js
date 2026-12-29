// Panel atas: angka, peringatan, dan pelacak kiriman.
import { pendingReviews } from '../rules/ponsel.js';
import { freeBuilders } from '../rules/balai.js';
import { workNote } from './sheets.js';
import { permitCost, permitDays, powerCap, powerUse, renewPermit } from '../rules/conditions.js';
import { CLOSE, GOODS, ITEMS, MORNING, OPEN } from '../rules/constants.js';
import { deliveryCost, saleValue } from '../rules/economy.js';
import { MONTHS, WEEKDAYS, dateOf } from '../rules/calendar.js';
import { forecast, today } from '../rules/insights.js';
import { RANKS, atCap, levelOf } from '../rules/progress.js';
import { INCIDENTS, resolve } from '../rules/incidents.js';
import { MISSIONS } from '../rules/missions.js';
import { LEGACY, inLastCity } from '../rules/legacy.js';
import { BURSA_RANK } from '../rules/stocks.js';
import { applicants, tenantInfo } from '../rules/tenants.js';
import { ORDER_COINS, acceptOrder, cancelOrder, orderOffer } from '../rules/pesanan.js';
import { CITIES, WEATHER, blockOf, cityOf } from '../rules/places.js';
import { span } from './career.js';
import { $, clock, icon, neededItems, redraw, rp } from './dom.js';
import { art } from './icons.js';

export const hudMethods = {
  // Bagian panel yang berubah tiap detik; tombol tidak dibuat ulang di sini.
  hud() {
    const s = this.state, w = WEATHER[s.weather];
    $('clock').textContent = clock(s.time);
    const date = dateOf(s.day);
    const when = `${WEEKDAYS[date.weekday].slice(0, 3)}, ${date.date} ${MONTHS[date.month].slice(0, 3)}`;
    redraw($('day'), `${when}|${cityOf(s).name}`, () => [Object.assign(document.createElement('b'), { textContent: when }),
      Object.assign(document.createElement('span'), { textContent: cityOf(s).name })]);
    $('day').title = `Hari ke-${s.day}. Buka kalender`;
    this.banner();
    $('now').style.left = `${((s.time - MORNING) / (CLOSE - MORNING)) * 100}%`;
    const { crowd } = today(s), pct = Math.round((crowd - 1) * 100);
    redraw($('weather'), `${w.name}|${pct}`, () => [`${w.icon} ${w.name}`,
      ...(pct ? [' · ', Object.assign(document.createElement('span'), { className: 'word', textContent: 'pembeli ' }), `${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`] : []), ' ›']);
    this.career();
    $('money').textContent = rp(s.money);
    if (this.shownRep !== s.rep) {
      this.shownRep = s.rep;
      $('stars').replaceChildren(...[0, 1, 2, 3, 4].map(n => {
        const star = art('star', 24);
        if (s.rep - n < 1) star.classList.add(s.rep - n > 0 ? 'half' : 'none');
        return star;
      }));
    }
    $('stars').setAttribute('aria-label', `Reputasi ${s.rep} dari 5`);
    this.vitals();
    const goal = cityOf(s).target;
    $('goal').value = Math.min(1, s.money / goal);
    const legacy = inLastCity(s) ? (s.ending ? `Tamat: ${s.ending.title}. ` : `Warisan ${s.legacy}/${LEGACY.length}. `) : '';
    $('goal-text').textContent = `${legacy}Target ${rp(goal)}${s.debt ? `, utang ${rp(s.debt)}` : ''}`;
    const mission = MISSIONS[s.mission];
    $('mission').hidden = !mission;
    if (mission) redraw($('mission'), `${s.mission}`, () => [Object.assign(document.createElement('strong'), { textContent: 'Misi' }), `${mission.text} · +${rp(mission.reward)}`]);
    $('bursa-btn').hidden = s.rank < BURSA_RANK;
    this.stockList();
    const night = s.time >= OPEN;
    $('skip').hidden = this.place !== 'world' || s.time >= 990;
    $('open-now').hidden = this.place !== 'world' || s.time >= OPEN;
    $('player-btn').lastChild.textContent = `Juragan Lv${levelOf(s)}`;
    $('phone-clock').textContent = clock(s.time);
    $('phone-date').textContent = `Hari ${s.day}`;
    const waiting = pendingReviews(s);
    $('bell').classList.toggle('dot', this.unread || waiting > 0);
    $('bell').dataset.count = waiting || '';
    this.tracker();
    this.alerts();
    if (this.live?.stats.isConnected) this.live.fill();
    $('tonight').textContent = night ? `+${rp(s.night.revenue)} dari ${s.night.sold} terjual` : '';
  },

  // Kartu level pemain dan pembeli: ramalan sebelum buka, hitungan langsung saat buka.
  career() {
    const s = this.state, level = levelOf(s), night = s.time >= OPEN;
    $('rank-text').textContent = `Lv ${level} · ${RANKS[s.rank - 1]}`;
    $('rank-note').textContent = `${s.exam ? 'Malam Ujian malam ini!' : atCap(s) ? 'Siap ikut Malam Ujian' : `Balai Lv${s.balai}`} · ${s.coins} koin`;
    if (night) {
      const here = [...(this.world?.queues?.values() ?? [])].reduce((sum, q) => sum + q.length, 0);
      $('buyers-text').textContent = `${s.night.sold} terlayani dari ${s.night.visitors} datang · antre ${here}`;
    } else {
      const key = JSON.stringify([s.day, s.libur, s.rep, s.buzz, s.promo, s.unggah, s.parking, s.weather, s.stalls.map(st => st && [st.type, st.level, !!st.work])]);
      if (key !== this.shownForecast) {
        this.shownForecast = key;
        this.forecastText = forecast(s);
      }
      $('buyers-text').textContent = this.forecastText.expected ? `Perkiraan malam ini ${this.forecastText.low}–${this.forecastText.high}` : 'Belum ada lapak buka';
    }
    if (night) this.shownForecast = null;
  },

  // Angka kondisi dan tukang; warnanya berubah sebelum jadi masalah, ketuk untuk mengelola.
  vitals() {
    const s = this.state, box = $('vitals'), days = permitDays(s), use = powerUse(s), cap = powerCap(s);
    const items = [
      ['broom', 'Kebersihan', Math.round(s.bersih), s.bersih < 50 ? 'bad' : s.bersih < 70 ? 'warn' : ''],
      ['people', 'Hubungan warga', Math.round(s.warga), s.warga < 30 ? 'bad' : s.warga < 50 ? 'warn' : ''],
      ['bolt', 'Listrik terpakai', `${use}/${cap}`, use > cap ? 'bad' : use > cap * 0.85 ? 'warn' : ''],
      ['permit', 'Izin keramaian', days > 0 ? `${days} mlm` : 'habis', days <= 0 ? 'bad' : days <= 2 ? 'warn' : ''],
      ['hammer', 'Tukang menganggur', `${Math.max(0, freeBuilders(s))}/${s.builders}`, ''],
    ];
    if (!box.children.length) items.forEach(([name], n) => {
      const b = document.createElement('button');
      b.append(art(name, 28), document.createElement('span'));
      b.onclick = () => this.select({ kind: n === 4 ? 'player' : 'manage' }); // tukang diurus di lembar Juragan
      box.append(b);
    });
    items.forEach(([, label, value, level], n) => {
      const b = box.children[n];
      b.lastChild.textContent = value;
      b.className = level;
      b.title = `${label}: ${value}`;
      b.setAttribute('aria-label', b.title);
    });
  },

  stockList() {
    const s = this.state, used = new Set(neededItems(s));
    const rows = Object.entries(ITEMS).filter(([k]) => used.has(k) || s.stock[k]);
    const shown = rows.map(([k]) => `${k}:${s.stock[k]}:${used.has(k)}`).join();
    if (shown === this.shownStock) return;
    this.shownStock = shown;
    // Tombol dibuat ulang hanya kalau daftar bahannya berubah; saat cuma jumlahnya, angkanya saja yang diganti,
    // supaya ketukan yang bertepatan dengan penjualan tidak hilang.
    redraw($('stock'), rows.map(([k]) => k).join() || '-', () => rows.map(([k]) => {
      const row = document.createElement('button');
      row.append(icon(`icon_${k}`, 24), '');
      row.onclick = () => this.select({ kind: 'delivery' });
      return row;
    }));
    rows.forEach(([k, item], n) => {
      const row = $('stock').children[n];
      row.className = used.has(k) && s.stock[k] < 10 ? 'low' : '';
      row.title = item.name;
      row.setAttribute('aria-label', `${item.name}: ${s.stock[k]}. Pesan lewat jasa antar`);
      row.lastChild.textContent = s.stock[k];
    });
    if (!rows.length) $('stock').textContent = 'Kosong';
  },

  // Semua yang menunggu keputusan pemain, dalam satu tumpukan.
  alerts() {
    const s = this.state, open = s.time >= OPEN;
    const needed = neededItems(s);
    const empty = open ? needed.filter(k => !s.stock[k] && !s.orders.some(o => o.item === k)) : [];
    const expiring = s.stalls.some(Boolean) && permitDays(s) <= 2;
    const kios = s.stalls.map((st, plot) => ({ st, plot })).filter(({ st, plot }) => st?.type === 'kiossewa' && !st.work && (st.tenant ? st.tenant.tawar : applicants(s, plot).length));
    const exam = s.rank < 10 && atCap(s) && !s.exam;
    const offer = !open && !s.libur && !s.pesanan ? orderOffer(s) : null, order = s.pesanan;
    const have = order ? s.stock[GOODS[order.type].item] : 0;
    const shown = JSON.stringify([empty, s.incident?.type, s.incident?.played, expiring && permitCost(s), kios.map(k => [k.plot, k.st.tenant?.id]), exam, offer, order, have, open]);
    if (shown === this.shownAlerts) return;
    this.shownAlerts = shown;
    $('alerts').replaceChildren();
    if (s.incident) {
      const info = INCIDENTS[s.incident.type], card = document.createElement('div');
      card.className = info.chance ? 'incident chance' : 'incident';
      const head = document.createElement('strong');
      head.textContent = `${info.chance ? 'Peluang: ' : ''}${info.title}`;
      card.append(head);
      info.options(s).forEach(o => this.button(card, `${o.label}${o.cost ? ` (${rp(o.cost)})` : ''}`, () => {
        if (o.play) return this.playGame();
        const type = s.incident.type, done = resolve(s, o.id);
        if (done) this.world.answer?.(type, o.id);
        this.act(!!done, done?.text);
      }));
      $('alerts').append(card);
    }
    if (expiring) this.button($('alerts'), `Perpanjang izin keramaian ${rp(permitCost(s))}`, () => this.ask('Perpanjang izin keramaian?', permitCost(s), () => this.act(renewPermit(s), 'Izin diperpanjang 10 malam.')), 'gold');
    empty.forEach(k => {
      const cost = deliveryCost(s, k, 20, true), value = saleValue(s, k, 20);
      this.button($('alerts'), `${ITEMS[k].name} habis! Kirim kilat 20, ${rp(cost)}${value === null ? '' : ` (${value >= cost ? 'untung' : 'rugi'} ${rp(Math.abs(value - cost))})`}`,
        () => this.express(k), 'gold', `icon_${k}`);
    });
    kios.forEach(({ st, plot }) => this.button($('alerts'), st.tenant ? `Tawar ulang sewa ${tenantInfo(st.tenant.id).name}` : 'Kios Sewa kosong: pilih penyewa',
      () => { this.select({ kind: 'plot', id: plot }); this.world.focus(blockOf(plot)); }));
    if (offer) this.button($('alerts'), `Pesanan khusus: ${offer.qty} ${GOODS[offer.type].name}, ${rp(offer.pay)}`, () => {
      if (window.confirm(`Terima pesanan ${offer.qty} ${GOODS[offer.type].name} untuk malam ini? Porsinya diambil dari sisa gudang saat tutup, di luar pembeli biasa. Berhasil: ${rp(offer.pay)} dan ${ORDER_COINS} Koin Lentera. Gagal: bahan yang sudah disiapkan hangus.`))
        this.act(acceptOrder(s), 'Pesanan diterima. Belanja lebih banyak.');
    }, 'gold');
    if (order) {
      const text = `Pesanan ${order.qty} ${GOODS[order.type].name}: gudang ${have}`;
      this.button($('alerts'), open ? text : `${text} (ketuk untuk batal)`, () => {
        if (s.time >= OPEN) this.select({ kind: 'advice' });
        else if (window.confirm('Batalkan pesanan? Belum ada bahan yang hangus.')) this.act(cancelOrder(s), 'Pesanan dibatalkan.');
      });
    }
    if (exam) this.button($('alerts'), 'Siap ikut Malam Ujian', () => this.select({ kind: 'player' }), 'primary');
  },

  // Satu kartu untuk semua yang sedang berjalan: kurir (yang tiba bersamaan digabung) dan pembangunan.
  tracker() {
    const s = this.state, now = s.day * 1440 + s.time;
    const loads = new Map();
    s.orders.forEach(o => {
      const load = loads.get(o.at) ?? { names: [], left: Math.max(0, o.at - now), max: o.dur, at: `tiba ${clock(o.at % 1440)}` };
      load.names.push(`${o.qty} ${ITEMS[o.item].name}`);
      loads.set(o.at, load);
    });
    const couriers = [...loads.values()].map(l => ({ ...l, name: l.names.join(', ') })).sort((a, b) => a.left - b.left);
    const builds = [
      ...(s.balaiWork ? [{ name: 'Balai Pasar', left: s.balaiWork.work, max: s.balaiWork.total }] : []),
      ...['motor', 'mobil'].filter(k => s[`${k}Work`]).map(k => ({ name: `Tingkatkan parkiran ${k}`, left: s[`${k}Work`].work, max: s[`${k}Work`].total })),
      ...s.stalls.filter(st => st?.work).map(st => ({ name: `${st.next ? 'Tingkatkan' : st.pindah ? 'Pindahkan' : 'Bangun'} ${GOODS[st.type].name}`, left: st.work, max: st.total })),
    ].sort((a, b) => a.left - b.left);
    const all = [...couriers, ...builds];
    $('jobs').hidden = !all.length;
    if (all.length) $('jobs').firstElementChild.textContent = `Sedang berjalan (${all.length}) · ${span(Math.min(...all.map(j => j.left)))}`;
    [['couriers', couriers], ['builds', builds]].forEach(([id, jobs]) => {
      const box = $(id);
      box.hidden = !jobs.length;
      // Anak pertama adalah judul kelompok.
      while (box.children.length > jobs.length + 1) box.lastChild.remove();
      jobs.forEach((job, n) => {
        let row = box.children[n + 1];
        if (!row) {
          row = document.createElement('div');
          row.className = 'order';
          row.append(document.createElement('span'), document.createElement('span'), document.createElement('progress'));
          box.append(row);
        }
        const [name, eta, bar] = row.children;
        name.textContent = job.name;
        eta.textContent = `${span(job.left)}${job.at ? ', ' + job.at : ''}`;
        bar.max = job.max;
        bar.value = job.max - job.left;
        bar.setAttribute('aria-label', `Progres ${job.name}`);
      });
    });
    // Lembar proyek yang sedang terbuka ikut diperbarui.
    if (this.work?.meter.isConnected && this.work.st.work) {
      const { note, meter, st } = this.work;
      meter.value = st.total - st.work;
      note.textContent = `Selesai dalam ${span(st.work)}. ${workNote(st)}`;
    }
  },

  checkWin() {
    const city = cityOf(this.state);
    if (this.state.won || this.state.money < city.target) return;
    this.state.won = true;
    this.save();
    this.popup('Juragan pasar malam!', [`Target ${city.name} tercapai.`,
      this.state.city < CITIES.length - 1 ? 'Buka Juragan, tab Kota, untuk melihat syarat pindah.' : 'Ini kota terakhir. Buka Juragan, tab Kota, untuk membangun warisan dan menggelar Festival Akbar.']);
  },
};
