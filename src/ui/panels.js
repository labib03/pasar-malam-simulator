// Lembar Kelola, Karyawan, dan Kota.
import { scenarioOf, scenarioRunning } from '../rules/scenario.js';
import { setVolume, sfx, volumeOf } from '../audio.js';
import { newState } from '../rules/state.js';
import { PROMO, WARGA_PERKS, wargaChange, factors, permitCost, powerCap, powerUse, promo, renewPermit, rest } from '../rules/conditions.js';
import { GUESTS } from '../rules/guests.js';
import { CLOSE, GOODS, MAX_LEVEL, OPEN } from '../rules/constants.js';
import { POLICIES, bills, branchesCapped, borrow, repay, togglePolicy } from '../rules/economy.js';
import { LEGACY, canFestival, fundLegacy, startFestival } from '../rules/legacy.js';
import { warnings } from '../rules/night.js';
import { CITIES, cityOf } from '../rules/places.js';
import { MAX_STAFF, TRAITS, candidates, dismiss, hire, wagesOf } from '../rules/staff.js';
import { branchIncome, branchUpgradeCost, canMove, carryOver, moveCity, moveNeeds, upgradeBranch } from '../rules/state.js';
import { store } from '../store.js';
import { $, meter, rp } from './dom.js';
import { endingView, guideView } from './views/screens.js';

export const panelsMethods = {
  move() {
    const s = this.state, next = CITIES[s.city + 1];
    const lost = scenarioRunning(s) ? ` Skenario ${scenarioOf(s).name} akan hangus dan tidak bisa diulang.` : '';
    if (!window.confirm(`Pindah ke ${next.name}?${lost} Lahan dan lapak mulai baru, modal yang dibawa ${rp(carryOver(s))}, resep terbawa, dan ${cityOf(s).name} dikelola manajer yang menyetor sampai ${rp(branchIncome(s))} per malam (paling banyak 25% laba lapak di kota baru).`)) return;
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
    const w = wargaChange(s), sign = v => (v > 0 ? `+${v}` : String(v).replace('-', '−'));
    wide('p', `Hubungan warga malam ini ${sign(w.total)}: pemulihan +${w.gain}, bising −${w.noise}${w.trash ? `, sampah −${w.trash}` : ''}${w.parking ? `, parkir −${w.parking}` : ''}.${w.total < 0 ? ' Redam bising dengan Taman Peredam di komplek barat, naikkan Genset ke Lv2, atau bangun Balai Warga.' : ''}`).classList.add('small');
    wide('ul', ...WARGA_PERKS.map(([at, text]) => Object.assign(document.createElement('li'), { className: s.warga >= at ? 'done' : '', textContent: `${s.warga >= at ? '✔' : '○'} Warga ${at}+: ${text}` }))).classList.add('checklist');
    wide('p', 'Tamu istimewa datang sesekali kalau pasarmu memenuhi syaratnya:').classList.add('small');
    wide('ul', ...Object.values(GUESTS).map(g => Object.assign(document.createElement('li'), { textContent: `${g.name} (${g.efek}). Syarat: ${g.syarat}.` }))).classList.add('tips');
    const sale = this.button(box, `${s.promo ? '✔ ' : ''}Promo malam ini`, () => this.act(promo(s), s.promo ? 'Promo dipasang untuk malam ini.' : 'Promo dibatalkan.'), 'wide policy');
    sale.setAttribute('aria-pressed', s.promo);
    sale.disabled = s.time >= OPEN || this.place !== 'world';
    sale.append(Object.assign(document.createElement('small'), { textContent: `Semua harga dipotong ${Math.round(PROMO.off * 100)}%, pengunjung bertambah ${Math.round((PROMO.crowd - 1) * 100)}%. Siapkan stok lebih.` }));
    const todo = warnings(s);
    if (todo.length) wide('ul', ...todo.map(t => Object.assign(document.createElement('li'), { textContent: t }))).classList.add('tips');
    Object.entries(POLICIES).forEach(([key, p]) => {
      const b = this.button(box, `${s.policy[key] ? '✔ ' : ''}${p.name}`, () => this.act(togglePolicy(s, key), `${p.name} ${s.policy[key] ? 'aktif' : 'dimatikan'}. ${p.effect}`), 'wide policy');
      b.setAttribute('aria-pressed', s.policy[key]);
      b.append(Object.assign(document.createElement('small'), { textContent: p.effect }));
    });
    this.button(box, `Perpanjang izin ${rp(permitCost(s))}`, () => this.ask('Perpanjang izin keramaian?', permitCost(s), () => this.act(renewPermit(s), 'Izin diperpanjang 10 malam.')));
    this.button(box, `Karyawan (${s.staff.length})`, () => this.select({ kind: 'staff' }));
    const libur = this.button(box, 'Liburkan malam ini', () => {
      if (!window.confirm('Tidak berjualan malam ini? Tenaga penjual pulih dan warga senang.') || !rest(s)) return;
      this.selected = null;
      this.advance(CLOSE - s.time);
      this.render();
    });
    libur.disabled = s.time >= OPEN || this.place !== 'world';
    wide('div', ...[['music', 'Volume musik'], ['sfx', 'Volume efek']].map(([key, text]) => {
      const input = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 100, step: 5, value: volumeOf(key) });
      input.oninput = () => setVolume(key, Number(input.value));
      input.onchange = () => { if (key === 'sfx') sfx('coin'); }; // contoh bunyi
      const label = Object.assign(document.createElement('label'), { className: 'volume' });
      label.append(text, input);
      return label;
    }));
    this.button(box, 'Panduan juragan (hasil riset)', () => this.popup('Panduan juragan', guideView()), 'wide');
    this.button(box, 'Mulai permainan baru', () => {
      if (window.confirm('Mulai permainan baru? Cadangan lama tetap ada.')) this.replace(newState());
    }, 'wide danger').id = 'reset';
    const where = Object.assign(document.createElement('p'), { className: 'wide small', textContent: store.guest
      ? 'Kamu main sebagai tamu. Pasar ini hanya bisa dibuka di browser ini dan hilang kalau data browser dihapus.' : 'Penyimpanan: online, di akun Google-mu.' });
    box.append(where);
    if (store.guest) this.button(box, 'Simpan ke akun Google', () => this.linkAccount(), 'wide primary');
    this.button(box, 'Unduh cadangan', () => this.exportSave());
    this.button(box, 'Muat dari file', () => this.importSave());
    this.button(box, 'Cadangan harian', () => this.showBackups());
    this.button(box, store.guest ? 'Keluar dari pasar tamu' : 'Keluar akun', () => this.logout());
  },

  staffSheet(box, title, note) {
    const s = this.state;
    title(`Karyawan (${s.staff.length}/${MAX_STAFF})`);
    note(`Upah semua karyawan Rp${wagesOf(s).toLocaleString('id-ID')} per malam. Biaya rekrut sama dengan upah semalam. Tugaskan lewat lembar lapak. Pelamar berganti tiap hari.`);
    const line = text => box.append(Object.assign(document.createElement('p'), { className: 'wide between', textContent: text }));
    const info = p => `${p.name}, ${TRAITS[p.trait].name} ${'★'.repeat(p.skill)}: ${TRAITS[p.trait].effect}`;
    line('Pelamar hari ini');
    candidates(s.day).filter(c => !s.staff.some(p => p.id === c.id)).forEach(c =>
      this.button(box, `Rekrut ${info(c)}. ${rp(c.wage)}/malam`, () => this.ask(`Rekrut ${c.name}?`, c.wage,
        () => this.act(hire(s, c.id), `${c.name} bergabung.`), `Upah ${rp(c.wage)} tiap malam.`), 'wide'));
    s.staff.forEach(p => {
      const at = s.stalls[p.plot];
      line(`${info(p)}. Tenaga ${Math.round(p.stamina)}, ${at ? `di ${GOODS[at.type].name}` : 'belum ditugaskan'}.`);
      this.button(box, `Berhentikan ${p.name}`, () => {
        if (window.confirm(`Berhentikan ${p.name}?`)) this.act(dismiss(s, p.id), `${p.name} berhenti.`);
      }, 'wide');
    });
  },

  legacyPanel(box) {
    const s = this.state, add = (tag, className, ...children) => {
      const node = document.createElement(tag);
      node.className = `wide ${className}`;
      node.append(...children);
      box.append(node);
    };
    LEGACY.forEach((stage, n) => {
      const built = n < s.legacy;
      add('p', 'agenda-title', `${built ? '✔ ' : ''}${stage.name}${built ? '' : `, ${rp(stage.cost)}`}`);
      if (n !== s.legacy) return;
      const list = document.createElement('ul');
      stage.needs(s).forEach(x => list.append(Object.assign(document.createElement('li'), { className: x.ok ? 'done' : '', textContent: `${x.ok ? '✔' : '○'} ${x.text}` })));
      list.className = 'checklist wide';
      add('p', 'small', stage.text);
      box.append(list);
      this.button(box, `Bangun ${stage.name}`, () => this.ask(`Bangun ${stage.name}?`, stage.cost,
          () => this.act(fundLegacy(s), `${stage.name} berdiri!`, 'Syarat belum lengkap atau uang tidak cukup.')), 'primary wide');
    });
    if (s.legacy < LEGACY.length) return;
    const go = this.button(box, s.festival ? 'Festival Akbar malam ini!' : 'Gelar Festival Akbar malam ini', () => this.act(startFestival(s), 'Undangan disebar. Siapkan stok sebanyak-banyaknya!', 'Hanya bisa sebelum jam 17.00, dengan izin berlaku.'), 'gold wide');
    go.disabled = !canFestival(s);
    if (s.ending) this.button(box, 'Lihat layar tamat', () => this.popup('Tamat: Lentera Abadi', endingView(s)), 'wide');
  },

  citySheet(box, note) {
    const s = this.state, city = cityOf(s), next = CITIES[s.city + 1];
    $('title').textContent = `${city.name}, ${city.kind}`;
    if (city.perk) box.append(Object.assign(document.createElement('p'), { className: 'wide small', textContent: city.perk }));
    note(next ? `Syarat pindah ke ${next.name} (${next.kind}):` : 'Kota terakhir. Bangun tiga warisan, lalu gelar Festival Akbar.');
    if (!next) this.legacyPanel(box);
    if (next) {
      box.append(Object.assign(document.createElement('ul'), { className: 'checklist wide' }));
      moveNeeds(s).forEach(x => box.lastChild.append(Object.assign(document.createElement('li'), { className: x.ok ? 'done' : '', textContent: `${x.ok ? '✔' : '○'} ${x.text}` })));
      const move = this.button(box, `Pindah ke ${next.name}`, () => this.move(), 'primary wide');
      move.disabled = !canMove(s);
    }
    s.branches.forEach((b, n) => {
      const row = document.createElement('p');
      row.className = 'wide between';
      row.textContent = `Cabang ${CITIES[b.city].name}, level ${b.level}: sampai ${rp(b.income)} per malam`;
      box.append(row);
      if (b.level < MAX_LEVEL && b.income) this.button(box, `Tingkatkan cabang ${CITIES[b.city].name} ${rp(branchUpgradeCost(b))}`,
        () => this.ask('Tingkatkan lapak cabang?', branchUpgradeCost(b),
          () => this.act(upgradeBranch(s, n), 'Manajer meningkatkan lapak cabang.'), 'Setoran semua cabang tetap paling banyak 25% laba lapak di sini.'), 'wide').disabled = branchesCapped(s);
    });
    if (s.branches.length) box.append(Object.assign(document.createElement('p'), { className: 'wide small', textContent: `Setoran semua cabang paling banyak 25% laba lapak di kota ini. Tanpa jualan, tidak ada setoran.${branchesCapped(s) ? ' Menurut malam terakhir sudah mentok, jadi cabang belum bisa ditingkatkan: besarkan dulu laba lapak di sini.' : ''}` }));
    const bank = document.createElement('p');
    bank.className = 'wide small';
    bank.textContent = `Koperasi: pinjam Rp200.000, kembali Rp220.000. Dicicil 10% dari omzet. Sewa dan gaji malam ini paling banyak ${rp(bills(s))}; upah tambahan lapak hanya dibayar kalau lapaknya laku.`;
    box.append(bank);
    if (s.debt) this.button(box, `Bayar utang ${rp(s.debt)}`, () => this.act(repay(s), 'Utang dibayar.'), 'wide');
    else this.button(box, 'Pinjam Rp200.000', () => this.act(borrow(s), 'Pinjaman cair.'), 'wide');
  },
};
