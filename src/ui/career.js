// Lembar Juragan (level, ujian, Balai, tukang, target, pencapaian, dekorasi) dan lembar Saran.
import { scenarioOf } from '../rules/scenario.js';
import { BALAI_COST, BUILDER_COINS, MAX_BUILDERS, UNLOCK, WORK_MINUTES, balaiBlock, busyBuilders, hireBuilder, rush, rushCost, upgradeBalai } from '../rules/balai.js';
import { GOODS, ITEMS, MAX_LEVEL } from '../rules/constants.js';
import { buyMarket, deliveryCost, marketOpen, orderDelivery, wholesale } from '../rules/economy.js';
import { applyCrowdPrices, applyPrices, browserTips, buildTips, cautions, demand, forecast, priceTips, shoppingList, tasteHint } from '../rules/insights.js';
import { marketEventOn } from '../rules/market-events.js';
import { FULL_CROWD, LANDMARKS, LANDMARK_RANK, MINIATURE_COINS, MINIATURE_CROWD, buyFull, buyMiniature, canFull, canMiniature } from '../rules/landmarks.js';
import { AWARDS, DECORATIONS, EXAMS, EXAM_FEE, RANKS, RANK_PERKS, atCap, buyDecor, dailyTarget, examBlock, levelOf, takeExam, xpFor } from '../rules/progress.js';
import { spotFor } from '../rules/land.js';
import { blockOf } from '../rules/places.js';
import { $, rp } from './dom.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

export const span = minutes => (minutes >= 1440 ? `${+(minutes / 1440).toFixed(1)} hari` : minutes >= 60 ? `${+(minutes / 60).toFixed(1)} jam` : `${Math.ceil(minutes)} mnt`);

const checklist = list => el('ul', 'checklist', ...list.map(x => el('li', x.ok ? 'done' : '', `${x.ok ? '✔' : '○'} ${x.text}`)));

export const careerMethods = {
  section(box, title, ...children) {
    const node = el('section', 'panel wide', el('h3', '', title), ...children);
    box.append(node);
    return node;
  },

  // Tombol berbayar koin, dengan konfirmasi.
  coinButton(box, title, price, action, label = title) {
    const b = this.button(box, `${label} (${price} koin)`, () => this.askCoins(title, price, action), 'gold wide');
    b.disabled = this.state.coins < price;
    return b;
  },

  rushButton(box, target, minutes) {
    this.coinButton(box, 'Selesaikan sekarang?', rushCost(minutes), () => {
      this.act(rush(this.state, target), 'Selesai seketika!', 'Koin tidak cukup.');
      this.world && (this.world.signature = '');
      this.render();
    }, 'Selesaikan sekarang');
  },

  playerSheet(box, title, note) {
    const s = this.state, level = levelOf(s);
    title(`Lv ${level} · ${RANKS[s.rank - 1]}`);
    note(`Pangkat ${s.rank} dari 10. ${s.coins} Koin Lentera.`);

    const xp = el('progress', 'wide');
    xp.max = xpFor(Math.min(100, level + 1)) - xpFor(level);
    xp.value = level >= 100 ? xp.max : s.xp - xpFor(level);
    xp.setAttribute('aria-label', 'EXP menuju level berikutnya');
    box.append(el('p', 'wide small', atCap(s) ? 'EXP penuh. Lulus Malam Ujian untuk naik pangkat.' : level >= 100 ? 'Level tertinggi.' : `EXP ${(s.xp - xpFor(level)).toLocaleString('id-ID')} / ${xp.max.toLocaleString('id-ID')}. Didapat dari pembeli yang puas, ragam jualan, misi, acara, dan target harian.`), xp);

    if (s.rank < 10) {
      const exam = EXAMS[s.rank], reason = examBlock(s);
      this.section(box, `Malam Ujian ke pangkat ${s.rank + 1}`,
        el('p', 'small', `Membuka: ${RANK_PERKS[s.rank]}. Biaya daftar ${rp(EXAM_FEE[s.rank])}; kalau gagal hanya biaya ini yang hilang, coba lagi 3 hari kemudian.`),
        checklist([{ text: `Level ${s.rank * 10}`, ok: level >= s.rank * 10 }, ...exam.gate(s)]),
        el('p', 'small', 'Target dalam satu malam:'),
        el('ul', 'checklist', ...exam.goals(s, null).map(x => el('li', '', `• ${x.text}`))));
      const b = this.button(box, s.exam ? 'Terdaftar: ujian malam ini' : `Daftar ujian ${rp(EXAM_FEE[s.rank])}`,
        () => this.ask('Daftar Malam Ujian?', EXAM_FEE[s.rank], () => this.act(takeExam(s), 'Terdaftar! Siapkan stok untuk malam ini.', 'Belum bisa mendaftar.')), 'primary wide');
      b.disabled = !!reason;
      if (reason && !s.exam) b.append(el('small', '', reason));
    }

    const plan = scenarioOf(s);
    if (plan) {
      const p = s.skenario;
      this.section(box, `Skenario: ${plan.name}`, el('p', 'small', plan.story),
        checklist(plan.goals.map(g => ({ text: `${g.text} (${Math.min(g.now(p), g.need)} dari ${g.need})`, ok: g.now(p) >= g.need }))),
        el('p', 'small', p.done ? 'Berhasil. Perahu lampionmu terpajang.' : p.rest ? `Belum berhasil. Bisa dicoba lagi ${p.rest} malam lagi.`
          : `Sisa ${p.left} malam pasar buka. Hadiah ${plan.coins} Koin Lentera dan perahu lampion.`));
    }

    // Balai Pasar membatasi level bangunan lain.
    const open = Object.entries(UNLOCK).filter(([, l]) => l === s.balai + 1).map(([type]) => GOODS[type].name);
    this.section(box, `Balai Pasar Lv${s.balai} dari ${MAX_LEVEL}`,
      el('p', 'small', `Bangunan lain bisa sampai Lv${s.balai}.${s.balai < MAX_LEVEL ? ` Lv${s.balai + 1} membuka level bangunan ${s.balai + 1}${open.length ? ` dan ${open.join(', ')}` : ''}.` : ''}`));
    if (s.balaiWork) {
      box.append(el('p', 'wide small', `Balai sedang dinaikkan: ${span(s.balaiWork.work)} lagi.`));
      this.rushButton(box, 'balai', s.balaiWork.work);
    } else if (s.balai < MAX_LEVEL) {
      const reason = balaiBlock(s), cost = BALAI_COST[s.balai];
      const b = this.button(box, `Tingkatkan Balai ${rp(cost)}`, () => this.ask('Tingkatkan Balai Pasar?', cost,
        () => this.act(upgradeBalai(s), 'Tukang mulai meningkatkan Balai Pasar.')), 'primary wide');
      b.append(el('small', '', reason || `Pengerjaan ${span(WORK_MINUTES[s.balai - 1])}`));
      b.disabled = !!reason;
    }

    const jobs = s.stalls.map((st, plot) => ({ st, plot })).filter(x => x.st?.work);
    this.section(box, `Tukang: ${s.builders - Math.min(s.builders, busyBuilders(s))} dari ${s.builders} menganggur`);
    jobs.forEach(({ st, plot }) => {
      this.button(box, `${GOODS[st.type].name}: ${span(st.work)} lagi`, () => { this.select({ kind: 'plot', id: plot }); this.world.focus(blockOf(plot)); }, 'wide');
    });
    if (s.builders < MAX_BUILDERS) this.coinButton(box, 'Rekrut satu tukang lagi?', BUILDER_COINS[s.builders], () => this.act(hireBuilder(s), 'Tukang baru bergabung.', 'Koin tidak cukup.'), 'Tambah tukang');

    const target = dailyTarget(s);
    this.section(box, 'Target hari ini', el('p', 'small', target ? `${target.text}. Hadiah ${rp(target.reward.money)} dan ${target.reward.xp} EXP. Tiap 5 target: 15 koin (sudah ${s.targets}).` : 'Terbuka di pangkat 2.'));

    if (s.rank >= 6) {
      this.section(box, 'Dekorasi', el('p', 'small', 'Menambah pengunjung dan tampil di dekat gapura.'));
      DECORATIONS.filter(d => !d.gift || s.decor.includes(d.id)).forEach(d => {
        const owned = s.decor.includes(d.id), label = `${d.name}, pengunjung +${d.crowd * 100}%`;

        if (owned) return box.append(el('p', 'wide small agenda-title', `✔ ${d.name}`));
        if (d.coins) return this.coinButton(box, `Beli ${d.name}?`, d.coins, () => this.act(buyDecor(s, d.id), `${d.name} terpasang.`, 'Koin tidak cukup.'), label);
        this.button(box, `${label} ${rp(d.price)}`, () => this.ask(`Beli ${d.name}?`, d.price, () => this.act(buyDecor(s, d.id), `${d.name} terpasang.`)), 'wide');
      });
    } else this.section(box, 'Dekorasi', el('p', 'small', 'Terbuka di pangkat 6.'));

    if (s.rank >= LANDMARK_RANK) {
      this.section(box, 'Ikon Dunia', el('p', 'small', `Satu ikon tiap kota. Miniatur +${MINIATURE_CROWD * 100}% pengunjung di semua kota; bangunan besar +${FULL_CROWD * 100}% di kotanya.`));
      this.button(box, 'Lihat Komplek Ikon Dunia', () => { this.selected = null; this.render(); this.world.focusIcons(); }, 'wide').disabled = this.place !== 'world';
      LANDMARKS.filter(m => m.city <= s.city).forEach(m => {
        if (canMiniature(s, m.id)) return this.coinButton(box, `Beli miniatur ${m.name}?`, MINIATURE_COINS, () => this.act(buyMiniature(s, m.id), `Miniatur ${m.name} dipajang.`, 'Koin tidak cukup.'), `Miniatur ${m.name}`);
        if (canFull(s, m.id)) return this.button(box, `Bangun ${m.name} ${rp(m.price)}`, () => this.ask(`Bangun ${m.name}?`, m.price, () => this.act(buyFull(s, m.id), `${m.name} berdiri!`)), 'wide', `ikon_${m.id}_mini`);
        box.append(el('p', 'wide small agenda-title', `✔ ${m.name}${s.megah.includes(m.id) ? '' : ' (miniatur)'}`));
      });
    } else this.section(box, 'Ikon Dunia', el('p', 'small', `Terbuka di pangkat ${LANDMARK_RANK}.`));

    const shown = AWARDS.filter(a => a.rank <= s.rank);
    this.section(box, `Pencapaian ${s.awards.length} dari ${AWARDS.length}`, el('details', '',
      el('summary', '', 'Lihat daftar'),
      checklist(shown.map(a => ({ text: `${a.name} (${a.coins} koin)`, ok: s.awards.includes(a.id) })))));
  },

  adviceSheet(box, title, note) {
    const s = this.state, f = forecast(s);
    title('Saran juragan');
    note(f.expected ? `Perkiraan malam ini ${f.low}–${f.high} pembeli.` : 'Belum ada lapak yang buka malam ini.');

    const today = marketEventOn(s.day), tomorrow = marketEventOn(s.day + 1);
    if (today || tomorrow) this.section(box, 'Pasar bahan',
      ...[today && el('p', 'small', `Hari ini: ${today.name}. ${today.tip}`), tomorrow && tomorrow !== today && el('p', 'small', `Besok: ${tomorrow.name}. ${tomorrow.tip}`)].filter(Boolean));

    const taste = tasteHint(s);
    if (taste) this.section(box, 'Selera pembeli', el('p', 'small', taste));

    const warns = cautions(s);
    if (warns.length) this.section(box, 'Perlu perhatian', el('ul', 'tips', ...warns.map(t => el('li', '', t))));

    const wanted = demand(s), list = shoppingList(s);
    this.section(box, 'Bahan',
      el('ul', 'checklist', ...Object.entries(wanted).map(([item, n]) => {
        const short = list.find(x => x.item === item);
        return el('li', short ? '' : 'done', `${short ? '○' : '✔'} ${ITEMS[item].name}: peminat ±${Math.round(n)}, gudang ${s.stock[item]}${short ? `, kurang ${short.qty}` : ''}`);
      })));
    if (marketOpen(s)) this.restockButton(box, Object.keys(ITEMS), (key, n) => wholesale(s, key) * n, (key, n) => buyMarket(s, key, n), 'Belanjaan masuk gudang.');
    else this.restockButton(box, Object.keys(ITEMS), (key, n) => deliveryCost(s, key, n), (key, n) => orderDelivery(s, key, n), 'Kurir berangkat membawa belanjaan.');

    const prices = priceTips(s);
    if (prices.length) {
      this.section(box, 'Harga jual', el('ul', 'checklist', ...prices.map(t => el('li', '', `${GOODS[t.type].name}: ${rp(t.from)} → ${rp(t.to)}`))));
      this.button(box, 'Terapkan harga yang disarankan', () => this.act(applyPrices(s), 'Harga disesuaikan.'), 'primary wide');
    }

    const lookers = browserTips(s);
    if (lookers.length) {
      this.section(box, 'Supaya tidak cuma lihat',
        el('p', 'small', `${s.night.browsing ? `Malam ini ${s.night.browsing} pembeli cuma lihat. ` : ''}Peluang beli hanya ditentukan harga. Dari 100 yang mampir:`),
        el('ul', 'checklist', ...lookers.map(t => el('li', '', `${GOODS[t.type].name}: ${rp(t.now.price)} → ${t.now.buyers} beli, untung ${rp(t.now.profit)}. ${rp(t.crowd.price)} → ${t.crowd.buyers} beli, untung ${rp(t.crowd.profit)}.`))),
        el('p', 'small', 'Pembeli lebih banyak berarti stok lebih cepat habis dan antrean lebih panjang. Meningkatkan level lapak juga menaikkan harga wajar, jadi harga yang sama terasa lebih murah.'));
      this.button(box, 'Terapkan harga ramai', () => this.act(applyCrowdPrices(s), 'Harga ramai diterapkan.'), 'wide');
    }

    const ideas = buildTips(s);
    if (ideas.length) {
      this.section(box, 'Bangunan berikutnya', el('p', 'small', 'Diurutkan menurut perkiraan balik modal tercepat.'));
      ideas.forEach(t => this.button(box, `${t.kind === 'build' ? 'Bangun' : 'Tingkatkan'} ${GOODS[t.type].name} ${rp(t.cost)}`,
        () => {
          const spot = t.kind === 'build' && spotFor(s, t.plot, t.type);
          if (spot) this.startPlacing(t.type, blockOf(t.plot), spot.c, spot.r);
          else this.select({ kind: 'plot', id: t.plot });
          this.world.focus(blockOf(t.plot));
        }, 'wide')
        .append(el('small', '', `balik modal ±${t.nights} malam${t.cost > s.money ? ', uang belum cukup' : ''}`)));
    }
  },
};
