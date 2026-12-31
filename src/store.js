// Sambungan ke penyimpanan online (worker/api.js). Progres hanya ada di server, jadi yang gagal terkirim diulang.
const GAP = 5000, RETRY = 15000;
const sleep = ms => new Promise(r => setTimeout(r, ms));

export const store = {
  online: false,
  guest: false, // main tanpa akun Google
  base: 0, // cap waktu simpanan server yang terakhir diketahui tab ini
  pending: null,
  busy: false,
  sentAt: 0,
  timer: 0,
  onError: () => {},
  skew: 0, // jam server dikurangi jam perangkat: memajukan jam perangkat tidak boleh menghasilkan uang offline

  now() { return Date.now() + this.skew; },

  async api(path, options = {}) {
    const res = await fetch(`/api${path}`, { signal: AbortSignal.timeout(15000), ...options });
    const date = Date.parse(res.headers.get('date'));
    if (date) this.skew = date - Date.now();
    if (!res.ok) throw Object.assign(new Error(`server ${res.status}`), { status: res.status });
    return res.json();
  },

  post(path, data = {}) {
    return this.api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  },

  // Mengembalikan simpanan terbaru, atau null kalau akun ini belum punya.
  async connect() {
    const { save } = await this.api('/save');
    this.online = true;
    this.base = save?.savedAt ?? 0;
    return save;
  },

  get unsaved() { return this.busy || this.pending !== null; },

  // Paling sering sekali tiap GAP; hanya keadaan terakhir yang menyusul.
  push(state) {
    if (!this.online) return;
    this.pending = JSON.stringify(state);
    this.schedule(Math.max(0, this.sentAt + GAP - Date.now()));
  },

  schedule(wait) {
    if (!this.timer && !this.busy) this.timer = setTimeout(() => this.flush(), wait);
  },

  // Kirim sekarang juga. true = tersimpan.
  async flush() {
    clearTimeout(this.timer);
    this.timer = 0;
    if (this.busy || this.pending === null) return !this.unsaved;
    this.busy = true;
    const body = this.pending;
    this.pending = null;
    this.sentAt = Date.now();
    try {
      await this.api('/save', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Base': String(this.base) }, body });
      this.base = JSON.parse(body).savedAt;
      this.busy = false;
      if (this.pending !== null) this.schedule(GAP);
      return true;
    } catch (e) {
      this.busy = false;
      // 409 (kalah dari perangkat lain) dan 400 (ditolak) tidak akan berhasil kalau diulang.
      if (e.status !== 409 && e.status !== 400) {
        this.pending ??= body;
        this.schedule(RETRY);
      }
      this.onError(e);
      return false;
    }
  },

  async drain() {
    while (this.busy) await sleep(50);
    return this.pending === null || this.flush();
  },
};
