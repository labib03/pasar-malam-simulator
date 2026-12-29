// Ponsel Juragan: kabar, Koran Pagi, agenda, riwayat, dan ulasan pembeli.
import { POST, canReply, featured, pendingReviews, post, replyReview, voucherCost } from '../rules/ponsel.js';
import { TREAT, canTreat, groupChat, treat, treatCost } from '../rules/grup.js';
import { PROMO, care, promo } from '../rules/conditions.js';
import { ITEMS, OPEN, isRide } from '../rules/constants.js';
import { GROSIR, RIVAL_WILLING, buyGrosir, grosirOffer, rivalOn } from '../rules/pasar.js';
import { fairPrice, isOpen } from '../rules/stalls.js';
import { art } from './icons.js';
import { MISSIONS } from '../rules/missions.js';
import { morningNews } from '../rules/news.js';
import { GOODS } from '../rules/constants.js';
import { eventOn, upcoming } from '../rules/events.js';
import { forecast, today, tasteHint } from '../rules/insights.js';
import { payday } from '../rules/conditions.js';
import { $, clock, redraw, rp } from './dom.js';
import { checklist } from './views/agenda.js';
import { calendarView } from './views/calendar.js';
import { eventNotice } from '../rules/calendar.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

// [jenis lembar, nama aplikasi, ikon]
export const APPS = [['inbox', 'Kabar', 'bolt'], ['hari', 'Hari ini', 'lantern'], ['koran', 'Koran Pagi', 'permit'], ['agenda', 'Kalender', 'calendar'], ['ulasan', 'Ulasan', 'star'], ['linimasa', 'Linimasa', 'city'], ['grup', 'Grup Lapak', 'people'], ['grosir', 'Grosir', 'truck']];
export const isPhone = kind => kind === 'ponsel' || APPS.some(([app]) => app === kind);

const REPLIED = { terima: 'Sudah dibalas.', voucher: 'Voucher terkirim.', janji: 'Kamu berjanji memperbaikinya.' };
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

const percent = value => `${value > 1 ? '+' : '−'}${Math.round(Math.abs(value - 1) * 100)}%`;

// Rincian dari baris cuaca di papan jam.
function todayView(s) {
  const t = today(s), pay = payday(s.day), buyers = forecast(s), now = eventOn(s.day), next = upcoming(s.day);
  const panel = (title, ...children) => el('article', 'panel', el('h3', '', title), ...children);
  const line = text => el('p', 'small', text);
  const row = (name, value) => el('p', 'between small', el('span', '', name), el('strong', '', value));
  return [
    ...(tasteHint(s) ? [panel('Selera pembeli', line(tasteHint(s)))] : []),
    panel('Cuaca', line(`${t.weather.icon} ${t.weather.name}. ${t.weather.tip}`),
      ...(t.wanted.length ? [line(`Paling dicari: ${t.wanted.map(w => `${GOODS[w.type].name} (${w.value}×)`).join(', ')}.`)] : [])),
    panel('Kalender', line(pay === 'muda' ? 'Tanggal muda: dompet pembeli masih tebal.' : pay === 'tua' ? 'Tanggal tua: pembeli berhemat.' : 'Tanggal pertengahan: biasa saja.'),
      ...(t.bazaar ? [line(`${t.bazaar.name}: ${t.bazaar.tip}`)] : []),
      ...(t.tomorrow && t.tomorrow !== t.bazaar ? [line(`Besok: ${t.tomorrow.name}. ${t.tomorrow.tip}`)] : []),
      line(now ? `Acara hari ini: ${now.name}. Cek persiapannya di aplikasi Kalender.` : next ? `${next.event.name} ${next.ahead} hari lagi.` : 'Belum ada acara dekat.')),
    panel('Pengaruh ke pembeli', ...(t.lines.length ? t.lines.map(f => row(f.name, percent(f.value))) : [line('Tidak ada pengaruh khusus.')])),
    panel('Malam ini', row('Perkiraan pembeli', buyers.expected ? `${buyers.low}–${buyers.high}` : 'belum ada lapak buka'),
      row('Jam buka', '17.00–23.00'), row('Paling ramai', `sekitar ${t.peak}.00`)),
  ];
}
const LOG_MAX = 30, TOAST_MAX = 2, TOAST_MS = 5000;

export const inboxMethods = {
  // shortcut: riwayat pesan hanya untuk sesi ini; simpan di state kalau pemain memintanya.
  log: [],

  unread: true,

  // Satu tempat untuk semua pesan. Kabar diketuk untuk membuka lonceng, petunjuk cukup ditutup.
  // Selama laporan atau konfirmasi terbuka ia menunggu.
  toast(text, kind = 'news') {
    const box = $('notices'), node = el('button', `toast ${kind}`, text);
    node.onclick = () => { node.remove(); if (kind === 'news') this.select({ kind: 'inbox' }); };
    // Petunjuk lama dan pesan yang sama diganti, supaya tidak menumpuk.
    [...box.children].filter(o => o.textContent === text || (kind === 'hint' && o.classList.contains('hint'))).forEach(o => o.remove());
    box.append(node);
    while (box.children.length > TOAST_MAX) box.firstChild.remove();
    const leave = () => {
      if ($('popup').open || $('confirm').open) return setTimeout(leave, 1000);
      node.classList.add('out');
      setTimeout(() => node.remove(), 200);
    };
    setTimeout(leave, TOAST_MS);
  },

  // Kejadian yang layak diingat: muncul sebagai toast, lalu tersimpan di lonceng.
  notify(text) {
    this.toast(text);
    this.log = [{ text, at: `Hari ${this.state.day}, ${clock(this.state.time)}` }, ...this.log].slice(0, LOG_MAX);
    this.unread = !isPhone(this.selected?.kind);
  },

  calendar: {},

  // Spanduk besar untuk acara: tetap tampil sampai ditutup, tanpa menghentikan permainan.
  banner() {
    const s = this.state, box = $('banner'), notice = eventNotice(s.day);
    const id = notice && `${s.day}:${notice.event.id}`;
    const shown = notice && id !== this.bannerClosed ? `${id}:${notice.event.needs(s).map(n => +n.ok).join('')}` : '';
    if (shown === this.shownBanner) return;
    this.shownBanner = shown;
    box.hidden = !shown;
    if (!shown) return box.replaceChildren();
    const { event, ahead } = notice;
    const open = el('button', 'primary', 'Lihat kalender'), close = el('button', '', 'Tutup');
    close.onclick = () => { this.bannerClosed = id; this.banner(); };
    open.onclick = () => {
      this.calendar = { day: s.day + ahead, month: Math.floor((s.day + ahead - 1) / 30) };
      close.onclick();
      this.select({ kind: 'agenda' });
    };
    box.replaceChildren(el('p', 'banner-when', ahead ? `${ahead} hari lagi` : 'Hari ini!'), el('h2', '', event.name), el('p', 'small', event.tip),
      checklist(event, s), el('div', 'banner-actions', open, close));
  },

  bell() {
    this.select(isPhone(this.selected?.kind) ? null : { kind: 'ponsel' });
  },

  inboxSheet(box, title, note, kind) {
    const s = this.state;
    if (kind === 'inbox') this.unread = false;
    title(APPS.find(([app]) => app === kind)?.[1] ?? 'Ponsel Juragan');
    note('');
    if (kind === 'ponsel') {
      const grid = el('div', 'wide apps');
      const tile = (app, name, icon, open) => {
        const b = this.button(grid, name, open);
        b.dataset.app = app;
        b.prepend(el('span', 'app-icon', art(icon, 40)));
        return b;
      };
      APPS.forEach(([app, name, icon]) => {
        const count = app === 'ulasan' ? pendingReviews(s) : app === 'inbox' && this.unread ? '!' : app === 'grup' ? groupChat(s).length : app === 'grosir' && s.time < OPEN && grosirOffer(s)?.left ? '%' : 0;
        const b = tile(app, name, icon, () => this.select({ kind: app }));
        if (count) b.dataset.count = count;
      });
      tile('jual', 'Penjualan', 'chart', () => this.showHistory());
      return box.append(grid);
    }
    const wrap = el('div', 'wide feed');
    box.append(wrap);
    if (kind === 'ulasan') return this.reviewApp(wrap, note);
    if (kind === 'linimasa') return this.feedApp(wrap, note);
    if (kind === 'grup') return this.groupApp(wrap);
    if (kind === 'grosir') return this.supplierApp(wrap);

    if (kind === 'agenda') {
      this.button(wrap, 'Buka Lapangan Acara', () => this.select({ kind: 'lapangan' }));
      return wrap.append(calendarView(s, this.calendar));
    }
    if (kind === 'hari') return wrap.append(...todayView(s));
    if (kind === 'koran') {
      const news = morningNews(s);
      return wrap.append(...(news.length ? news.map(n => el('article', 'panel', el('h3', '', n.title), el('p', 'small', n.text))) : [el('p', 'small', 'Hari ini tidak ada berita.')]));
    }

    const player = el('button', 'card-link'), buyers = el('button', 'card-link'), mission = el('p', 'panel'), lost = el('p', 'panel'), list = el('ul', 'tips');
    player.onclick = () => this.select({ kind: 'player' });
    buyers.onclick = () => this.select({ kind: 'advice' });
    let shown;
    const fill = () => {
      const rank = $('rank-text').textContent, note = $('rank-note').textContent, crowd = $('buyers-text').textContent;
      redraw(player, `${rank}|${note}`, () => [el('strong', '', rank), el('small', '', note)]);
      redraw(buyers, crowd, () => [el('strong', '', 'Pembeli'), el('small', '', crowd)]);
      const m = MISSIONS[s.mission];
      mission.replaceChildren(el('strong', '', 'Misi: '), m ? `${m.text}. Hadiah ${rp(m.reward)}` : 'Semua misi selesai.');
      // Alasan pembeli pergi malam ini, supaya bisa langsung ditindak.
      const gone = [['queued', 'antre'], ['soldOut', 'stok habis'], ['pricey', 'kemahalan']].filter(([key]) => s.night[key]);
      lost.hidden = !gone.length;
      lost.replaceChildren(el('strong', '', 'Pergi tanpa beli: '), gone.map(([key, label]) => `${s.night[key]} ${label}`).join(', '));
      if (shown !== this.log) {
        shown = this.log;
        list.replaceChildren(...(this.log.length ? this.log.map(x => el('li', '', el('small', '', x.at), x.text)) : [el('li', '', 'Belum ada pesan.')]));
      }
    };
    fill();
    wrap.append(player, buyers, mission, lost, list);
    this.live = { stats: wrap, fill };
  },

  supplierApp(wrap) {
    const s = this.state, offer = grosirOffer(s), rival = rivalOn(s.day);
    const card = el('article', 'panel', el('h3', '', 'Tawaran pemasok'));
    if (offer) {
      const item = ITEMS[offer.item];
      card.append(el('p', 'small', `${item.name} ${rp(offer.price)} per porsi, ${Math.round(GROSIR.off * 100)}% di bawah harga pasar induk. Diantar langsung tanpa ongkir, hari ini sampai jam 17.00.`),
        el('p', 'small', `Sisa ${offer.left} porsi. Di gudang: ${s.stock[offer.item]}.`));
      [...new Set([Math.min(10, offer.left), offer.left])].filter(Boolean).forEach(n => {
        const b = this.button(card, `Beli ${n} · ${rp(offer.price * n)}`, () => this.ask(`Beli ${n} ${item.name}?`, offer.price * n,
          () => this.act(buyGrosir(s, n), `${n} ${item.name} masuk gudang.`, 'Tawaran sudah tutup.')), 'post-choice');
        b.disabled = s.time >= OPEN;
      });
    } else card.append(el('p', 'small', 'Belum ada tawaran hari ini. Pemasok biasanya menghubungi tiap beberapa hari.'));
    wrap.append(card, el('article', 'panel', el('h3', '', 'Pasar sebelah'), el('p', 'small', rival
      ? `Malam ini diskon ${rival.name}. Pembeli hanya rela membayar ${Math.round((1 - RIVAL_WILLING) * 100)}% lebih murah untuk golongan itu; saran harga di Kelola sudah menghitungnya.`
      : 'Tidak ada diskon di pasar sebelah malam ini.')));
  },

  groupApp(wrap) {
    const s = this.state;
    if (!s.staff.length) return wrap.append(el('p', 'small', 'Grup terbentuk setelah kamu merekrut karyawan.'),
      this.button(wrap, 'Cari karyawan', () => this.select({ kind: 'staff' })));
    const chat = groupChat(s);
    const bubble = m => {
      const box = el('div', 'msg', el('strong', '', m.who), el('p', 'small', m.text));
      if (m.care !== undefined) {
        const st = s.stalls[m.care], verb = isRide(st.type) ? 'Servis' : 'Bersihkan';
        this.button(box, `${verb} ${rp(m.cost)}`, () => this.ask(`${verb} ${GOODS[st.type].name}?`, m.cost, () => this.act(care(s, m.care), 'Beres.')));
      } else if (m.go) this.button(box, { staff: 'Atur karyawan', delivery: 'Belanja', manage: 'Kelola pasar' }[m.go], () => this.select({ kind: m.go }));
      return el('div', 'chat', el('span', 'avatar', m.who[0]), box);
    };
    wrap.append(...(chat.length ? chat.map(bubble) : [bubble({ who: s.staff[0].name, text: 'Aman, Bos. Tidak ada keluhan.' })]));
    const give = this.button(wrap, s.traktir === s.day ? 'Sudah ditraktir hari ini' : `Traktir semua ${rp(treatCost(s))} (tenaga +${TREAT.stamina})`,
      () => this.ask('Traktir karyawan?', treatCost(s), () => this.act(treat(s), 'Karyawan segar lagi.', 'Traktiran hanya bisa sebelum pasar buka.')), 'gold');
    give.disabled = !canTreat(s);
  },

  feedApp(wrap, note) {
    const s = this.state, u = s.unggah, chosen = featured(s), open = s.time < OPEN && !s.libur;
    if (s.rank < 3) return wrap.append(el('p', 'small', 'Linimasa terbuka di pangkat 3.'));
    note(`Tonjolkan satu lapak sebelum jam 17.00: pengunjung +${Math.round((POST.crowd - 1) * 100)}% dan lapak itu paling dicari. Kalau kewalahan atau kemahalan, warganet protes.`);

    if (u) {
      const name = GOODS[u.type].name, tonight = u.day === s.day;
      const card = el('article', 'panel', el('div', 'who', el('span', 'avatar', 'P'), el('h3', '', 'Pasar Malam kita'), el('small', '', `Hari ${u.day}`)),
        el('p', 'small', `Malam ini mampir ke ${name}! Kami tunggu.`));
      const says = (who, text) => card.append(el('p', 'small bubble', el('strong', '', `${who}: `), text));
      if (u.hasil) {
        if (u.hasil.gagal) says('Sekar', `Sudah jauh-jauh datang, ${name} malah tidak kebagian.`);
        if (u.hasil.mahal) says('Harun', `${name}-nya kok mahal?`);
        if (!u.hasil.gagal && !u.hasil.mahal) says('Nanda', `${name}-nya mantap, sesuai unggahan!`);
      } else card.append(el('p', 'small', tonight ? 'Komentar muncul setelah pasar tutup.' : 'Tidak ada komentar.'));
      wrap.append(card);
    }

    const composer = el('article', 'panel', el('h3', '', 'Unggah lapak untuk malam ini'));
    const seen = new Set();
    s.stalls.forEach((st, plot) => {
      if (!isOpen(st) || (seen.has(st.type) && plot !== chosen)) return;
      seen.add(st.type);
      const good = GOODS[st.type], dear = st.price > fairPrice(st);
      const row = this.button(composer, `${plot === chosen ? '✔ ' : ''}${good.name} Lv${st.level}`,
        () => this.act(post(s, plot), featured(s) >= 0 ? 'Unggahan terpasang.' : 'Unggahan dihapus.', 'Unggahan hanya bisa diubah sebelum pasar buka.'), 'post-choice');
      row.append(el('small', '', [good.item && `stok ${s.stock[good.item]}`, dear && 'di atas harga wajar'].filter(Boolean).join(' · ')));
      row.setAttribute('aria-pressed', plot === chosen);
      row.disabled = !open;
    });
    if (!seen.size) composer.append(el('p', 'small', 'Belum ada lapak buka.'));

    const sale = this.button(composer, `${s.promo ? '✔ ' : ''}Promo malam ini`, () => this.act(promo(s), s.promo ? 'Promo dipasang untuk malam ini.' : 'Promo dibatalkan.'), 'post-choice');
    sale.append(el('small', '', `harga −${Math.round(PROMO.off * 100)}%, pengunjung +${Math.round((PROMO.crowd - 1) * 100)}%`));
    sale.setAttribute('aria-pressed', s.promo);
    sale.disabled = s.time >= OPEN || this.place !== 'world';
    wrap.append(composer);
  },

  reviewApp(wrap, note) {
    const s = this.state;
    if (s.rank < 3) return wrap.append(el('p', 'small', 'Ulasan pembeli terbuka di pangkat 3.'));
    note('Balas ulasan semalam sebelum jam 17.00 supaya kabarnya menyebar. Tidak dibalas pun tidak apa-apa.');
    if (!s.ulasan.length) return wrap.append(el('p', 'small', 'Belum ada ulasan.'));
    wrap.append(...[...s.ulasan].reverse().map(u => {
      const who = el('div', 'who', el('span', 'avatar', u.name.split(' ').at(-1)[0]), el('h3', '', u.name), el('small', '', `Hari ${u.day}`));
      const rating = el('p', 'rating', stars(u.stars));
      rating.setAttribute('aria-label', `${u.stars} dari 5 bintang`);
      const card = el('article', 'panel', who, rating, el('p', 'small', u.text));
      if (u.reply) card.append(el('p', 'small bubble', REPLIED[u.reply]));
      else if (canReply(s, u)) {
        const row = el('div', 'replies');
        const send = (kind, done) => this.act(replyReview(s, u.id, kind), done, 'Balasan hanya bisa dikirim sebelum pasar buka.');
        this.button(row, u.tag ? 'Minta maaf' : 'Terima kasih', () => send('terima', 'Balasan terkirim.'));
        if (u.tag) {
          this.button(row, `Voucher ${rp(voucherCost(s))}`, () => this.ask('Kirim voucher?', voucherCost(s), () => send('voucher', 'Voucher terkirim.')));
          this.button(row, 'Janji perbaiki', () => send('janji', 'Janji dicatat. Dinilai setelah pasar tutup.'));
        }
        card.append(row);
      }
      return card;
    }));
  },
};
