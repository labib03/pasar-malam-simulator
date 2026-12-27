// Panel atas: angka, peringatan, dan pelacak kiriman.
import { payday, permitCost, permitDays, powerCap, powerUse, renewPermit } from '../rules/conditions.js';
import { GOODS, ITEMS, OPEN } from '../rules/constants.js';
import { deliveryPrice } from '../rules/economy.js';
import { eventOn, upcoming } from '../rules/events.js';
import { INCIDENTS, resolve } from '../rules/incidents.js';
import { LEGACY, inLastCity } from '../rules/legacy.js';
import { MISSIONS } from '../rules/missions.js';
import { CITIES, MOVE_REP, WEATHER, cityOf } from '../rules/places.js';
import { $, clock, icon, neededItems, rp } from './dom.js';

export const hudMethods = {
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
    const legacy = inLastCity(s) ? (s.ending ? `Tamat: ${s.ending.title}. ` : `Warisan ${s.legacy}/${LEGACY.length}. `) : '';
    $('goal-text').textContent = `${legacy}Target ${rp(goal)}${s.debt ? `, utang ${rp(s.debt)}` : ''}`;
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

  checkWin() {
    const city = cityOf(this.state);
    if (this.state.won || this.state.money < city.target) return;
    this.state.won = true;
    this.save();
    this.popup('Juragan pasar malam!', [`Target ${city.name} tercapai.`,
      this.state.city < CITIES.length - 1 ? `Buka panel Kota untuk pindah (perlu reputasi ${MOVE_REP} bintang).` : 'Ini kota terakhir. Buka panel Kota untuk membangun warisan dan menggelar Festival Akbar.']);
  },
};
