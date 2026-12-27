// Panel atas: angka, peringatan, dan pelacak kiriman.
import { payday, permitCost, permitDays, powerCap, powerUse, renewPermit } from '../rules/conditions.js';
import { CLOSE, GOODS, ITEMS, MORNING, OPEN } from '../rules/constants.js';
import { deliveryPrice } from '../rules/economy.js';
import { eventOn, upcoming } from '../rules/events.js';
import { INCIDENTS, resolve } from '../rules/incidents.js';
import { LEGACY, inLastCity } from '../rules/legacy.js';
import { MISSIONS } from '../rules/missions.js';
import { CITIES, MOVE_REP, WEATHER, cityOf } from '../rules/places.js';
import { $, clock, icon, neededItems, rp } from './dom.js';
import { svg } from './icons.js';

export const hudMethods = {
  // Bagian panel yang berubah tiap detik; tombol tidak dibuat ulang di sini.
  hud() {
    const s = this.state, w = WEATHER[s.weather];
    $('clock').textContent = clock(s.time);
    $('day').textContent = `Hari ${s.day}, ${cityOf(s).name}`;
    $('now').style.left = `${((s.time - MORNING) / (CLOSE - MORNING)) * 100}%`;
    const pay = payday(s.day);
    $('weather').textContent = `${w.name}${pay ? `, tanggal ${pay}` : ''}. ${w.tip}`;
    $('money').textContent = rp(s.money);
    $('stars').textContent = '★'.repeat(Math.floor(s.rep)) + (s.rep % 1 ? '½' : '') + '☆'.repeat(5 - Math.ceil(s.rep));
    $('stars').setAttribute('aria-label', `Reputasi ${s.rep} dari 5`);
    this.vitals();
    const goal = cityOf(s).target;
    $('goal').value = Math.min(1, s.money / goal);
    const legacy = inLastCity(s) ? (s.ending ? `Tamat: ${s.ending.title}. ` : `Warisan ${s.legacy}/${LEGACY.length}. `) : '';
    $('goal-text').textContent = `${legacy}Target ${rp(goal)}${s.debt ? `, utang ${rp(s.debt)}` : ''}`;
    const now = eventOn(s.day), next = upcoming(s.day);
    $('agenda-line').hidden = !now && !next;
    $('agenda-line').textContent = now ? `Acara hari ini: ${now.name}` : next ? `${next.event.name} ${next.ahead} hari lagi` : '';
    const m = MISSIONS[s.mission];
    $('mission').replaceChildren(m ? m.text : 'Semua misi selesai', Object.assign(document.createElement('strong'), { textContent: m ? `Hadiah ${rp(m.reward)}` : '' }));
    this.stockList();
    const night = s.time >= OPEN;
    // Alasan pembeli pergi malam ini, supaya bisa langsung ditindak.
    const lost = [['queued', 'antre'], ['soldOut', 'stok habis'], ['pricey', 'kemahalan']].filter(([key]) => s.night[key]);
    $('lost').hidden = !night || !lost.length;
    $('lost').replaceChildren('Pergi tanpa beli', ...lost.map(([key, label]) => Object.assign(document.createElement('strong'), { textContent: `${s.night[key]} ${label}` })));
    $('skip').hidden = this.place !== 'world' || s.time >= 990;
    $('open-now').hidden = this.place !== 'world' || s.time >= OPEN;
    this.tracker();
    this.alerts();
    if (this.live?.stats.isConnected) this.live.fill();
    $('tonight').textContent = night ? `+${rp(s.night.revenue)} dari ${s.night.sold} terjual` : '';
  },

  // Empat angka kondisi; warnanya berubah sebelum jadi masalah, ketuk untuk mengelola.
  vitals() {
    const s = this.state, box = $('vitals'), days = permitDays(s), use = powerUse(s), cap = powerCap(s);
    const items = [
      ['broom', 'Kebersihan', Math.round(s.bersih), s.bersih < 50 ? 'bad' : s.bersih < 70 ? 'warn' : ''],
      ['people', 'Hubungan warga', Math.round(s.warga), s.warga < 30 ? 'bad' : s.warga < 50 ? 'warn' : ''],
      ['bolt', 'Listrik terpakai', `${use}/${cap}`, use > cap ? 'bad' : use > cap * 0.85 ? 'warn' : ''],
      ['permit', 'Izin keramaian', days > 0 ? `${days} mlm` : 'habis', days <= 0 ? 'bad' : days <= 2 ? 'warn' : ''],
    ];
    if (!box.children.length) items.forEach(([name]) => {
      const b = document.createElement('button');
      b.append(svg(name, 16), document.createElement('span'));
      b.onclick = () => this.select({ kind: 'manage' });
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
    $('stock').replaceChildren(...rows.map(([k, item]) => {
      const row = document.createElement('button');
      row.className = used.has(k) && s.stock[k] < 10 ? 'low' : '';
      row.title = item.name;
      row.setAttribute('aria-label', `${item.name}: ${s.stock[k]}. Pesan lewat jasa antar`);
      row.append(icon(`icon_${k}`, 24), String(s.stock[k]));
      row.onclick = () => this.select({ kind: 'delivery' });
      return row;
    }));
    if (!rows.length) $('stock').textContent = 'Gudang kosong';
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
      card.className = 'incident';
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

  checkWin() {
    const city = cityOf(this.state);
    if (this.state.won || this.state.money < city.target) return;
    this.state.won = true;
    this.save();
    this.popup('Juragan pasar malam!', [`Target ${city.name} tercapai.`,
      this.state.city < CITIES.length - 1 ? `Buka panel Kota untuk pindah (perlu reputasi ${MOVE_REP} bintang).` : 'Ini kota terakhir. Buka panel Kota untuk membangun warisan dan menggelar Festival Akbar.']);
  },
};
