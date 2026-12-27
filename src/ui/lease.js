// Bagian penyewa di lembar Kios Sewa.
import { TEMPERS, acceptTenant, applicants, chapter, evict, haggle, renewTenant, tenantInfo } from '../rules/tenants.js';
import { rp } from './dom.js';

const el = (tag, className, ...children) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
};

const rent = (mode, amount) => (mode === 'tetap' ? `${rp(amount)} per malam` : `${rp(amount)} per pengunjung`);
const draw = t => (t.crowd ? `, pengunjung +${Math.round(t.crowd * 100)}%` : '');

export const leaseMethods = {
  // 'pergi' dan 'naik' sama-sama hasil yang sah; hanya false yang ditolak.
  haggleButton(box, i, id, name) {
    this.button(box, 'Tawar naik 10%', () => {
      const result = haggle(this.state, i, id);
      this.act(!!result, result === 'pergi' ? `${name} tersinggung dan pergi.` : `${name} setuju sewanya naik.`, 'Sudah tidak bisa ditawar lagi.');
    });
  },

  leaseSection(box, i, st) {
    const s = this.state, lease = st.tenant;
    if (!lease) {
      const list = applicants(s, i);
      box.append(el('p', 'wide small', list.length ? 'Pelamar hari ini. Menawar terlalu tinggi bisa membuatnya pergi. Semua sewa dibatasi 40% laba lapak semalam.' : 'Tidak ada pelamar lagi. Besok datang yang lain.'));
      list.forEach(a => {
        const card = el('section', 'panel wide offer', el('h3', '', `${a.name}, ${a.trade}`), el('p', 'small', `${TEMPERS[a.temper].name}: ${TEMPERS[a.temper].text}${draw(a)}.`));
        const actions = el('div', 'offer-actions');
        [['tetap', 'Sewa tetap'], ['hasil', 'Bagi hasil']].forEach(([mode, label]) => this.button(actions, `${label} ${rent(mode, a[mode])}`,
          () => this.act(acceptTenant(s, i, a.id, mode), `${a.name} menyewa kios ini.`, 'Pelamar sudah pergi.'), 'primary'));
        this.haggleButton(actions, i, a.id, a.name);
        card.append(actions);
        box.append(card);
      });
      return;
    }
    const t = tenantInfo(lease.id);
    const card = el('section', 'panel wide offer', el('h3', '', `${t.name}, ${t.trade}`),
      el('p', 'small', `${TEMPERS[t.temper].name}. Sewa ${rent(lease.mode, lease.amount)}${draw(t)}. Kontrak sampai hari ke-${lease.until}.${lease.senang ? ' Sedang betah, tidak akan telat.' : ''}`),
      el('p', 'small story', t.story[chapter(lease)]));
    const actions = el('div', 'offer-actions');
    if (lease.tawar) {
      card.append(el('p', 'small agenda-title', 'Kontrak baru: sewa bisa ditawar ulang.'));
      this.haggleButton(actions, i, lease.id, t.name);
      this.button(actions, 'Turunkan 10% (jadi betah)', () => this.act(renewTenant(s, i, true), `${t.name} senang dengan sewa barunya.`));
      this.button(actions, 'Sewa sudah pas', () => this.act(renewTenant(s, i), 'Kontrak disepakati.'), 'primary');
    }
    this.button(actions, 'Putuskan kontrak', () => {
      if (window.confirm(`Putuskan kontrak ${t.name}? Ceritanya tidak berlanjut.`)) this.act(evict(s, i), `${t.name} pindah.`);
    }, 'danger');
    card.append(actions);
    box.append(card);
  },
};
