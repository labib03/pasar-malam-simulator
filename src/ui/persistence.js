// Simpan, muat, cadangan, dan progres offline.
import { MS_PER_MINUTE } from '../rules/offline.js';
import { sfx } from '../audio.js';
import { catchUp, subscriptionDays } from '../rules/offline.js';
import { CITIES } from '../rules/places.js';
import { load } from '../rules/state.js';
import { store } from '../store.js';
import { ui } from './core.js';
import { SAVE, rp } from './dom.js';
import { historyView } from './views/history.js';
import { awayView, endingView } from './views/screens.js';

export const persistenceMethods = {
  save() {
    if (this.stale) return; // tab lain lebih baru
    const s = this.state;
    s.run ||= Date.now();
    s.savedAt = Date.now();
    localStorage.setItem(SAVE, JSON.stringify(s));
    store.push(s);
  },

  // Sebelum peta dibuat: pakai simpanan yang paling baru, dari browser atau database.
  async boot() {
    const remote = await store.connect();
    if (remote && remote.savedAt > this.state.savedAt) {
      this.state = load(JSON.stringify(remote));
      localStorage.setItem(SAVE, JSON.stringify(this.state));
    }
    this.away = this.state.savedAt ? this.catchUp(Date.now() - this.state.savedAt) : null;
    if (this.away || (store.online && (this.state.savedAt || this.state.day > 1 || this.state.stalls.some(Boolean)))) this.save();
    store.onError = e => this.say(e.status === 409 ? 'Ada simpanan lebih baru dari tab lain. Muat ulang halaman ini.' : 'Database tidak terjangkau; progres tersimpan di browser.');
  },

  // Jalankan waktu yang terlewat. Jeda pendek (di bawah satu jam game) diabaikan.
  catchUp(ms) {
    const minutes = ms / MS_PER_MINUTE;
    if (minutes < 60) return null;
    const subscribed = subscriptionDays(this.state) > 0;
    return { subscribed, ...catchUp(this.state, minutes) };
  },

  welcomeBack(away) {
    this.popup('Selama kamu pergi', awayView(away));
    if (away.reports.some(r => r.ending)) sfx('fanfare');
    if (away.reports.some(r => r.ending)) this.popup('Tamat: Lentera Abadi', endingView(this.state));
    this.checkWin();
  },

  // Tab disembunyikan: simpan. Tab dibuka lagi: kejar waktu yang terlewat.
  visibility() {
    if (document.hidden) {
      this.save();
      this.hiddenAt = Date.now();
      return;
    }
    if (this.stale) return location.reload();
    const ms = this.hiddenAt ? Date.now() - this.hiddenAt : 0;
    this.hiddenAt = 0;
    const away = this.world && this.catchUp(ms);
    if (!away) return;
    if (this.place === 'pasar') {
      this.place = 'world';
      this.market.scene.switch('world');
    }
    $('confirm').close(); // harga dan hari sudah berubah
    this.selected = null;
    this.carry = 0;
    this.world.clearPeople();
    this.world.signature = '';
    this.save();
    this.render();
    this.welcomeBack(away);
  },

  // Ganti seluruh permainan (pulihkan cadangan, impor, atau mulai ulang), lalu muat ulang peta.
  async replace(state) {
    window.removeEventListener('pagehide', savePage);
    this.speed = 0;
    this.state = state;
    this.save();
    while (store.busy) await new Promise(r => setTimeout(r, 50));
    location.reload();
  },

  async showHistory() {
    const s = this.state;
    let history = s.history;
    if (store.online && s.run) {
      try {
        const { nights } = await store.api(`/nights?run=${s.run}`);
        if (nights.length) history = nights;
      } catch {} // pakai catatan di browser
    }
    this.popup('Riwayat penjualan', historyView({ ...s, history }));
  },

  exportSave() {
    this.save();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(this.state)], { type: 'application/json' }));
    link.download = `lentera-malam-hari-${this.state.day}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  },

  importSave() {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    input.onchange = async () => {
      let data, state;
      try {
        data = JSON.parse(await input.files[0].text());
        state = load(JSON.stringify(data));
      } catch {}
      // Uang boleh bertambah: simpanan lama mendapat kembali uang petaknya.
      if (!state || state.money < data.money || data.day !== state.day) return this.say('File itu bukan simpanan Lentera Malam yang valid.');
      if (window.confirm(`Ganti permainan sekarang dengan simpanan hari ke-${state.day}?`)) this.replace(state);
    };
    input.click();
  },

  async showBackups() {
    let backups;
    try { ({ backups } = await store.api('/backups')); } catch { return this.say('Database tidak terjangkau.'); }
    const list = document.createElement('div');
    list.className = 'report';
    if (!backups.length) list.textContent = 'Belum ada cadangan.';
    backups.forEach(b => this.button(list, `Hari ${b.day}, ${CITIES[b.city]?.name}, ${rp(b.money)} (${new Date(b.savedAt).toLocaleString('id-ID')})`, async () => {
      if (!window.confirm(`Kembali ke hari ke-${b.day}? Keadaan sekarang tergantikan.`)) return;
      try {
        const { save } = await store.api(`/backup?run=${b.run}&day=${b.day}`);
        this.replace(load(JSON.stringify(save)));
      } catch { this.say('Cadangan itu tidak bisa dibuka.'); }
    }));
    this.popup('Cadangan database', list);
  },
};

// Tab tersembunyi sudah disimpan saat disembunyikan; jangan majukan jamnya saat ditutup.
export const savePage = () => { if (!ui.hiddenAt) ui.save(); };
