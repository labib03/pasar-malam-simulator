// Sambungan ke server penyimpanan. Tanpa server (file dibuka langsung) game tetap jalan dengan localStorage.
export const store = {
  online: false,
  base: 0, // cap waktu simpanan database yang terakhir diketahui tab ini
  pending: null,
  busy: false,
  onError: () => {},

  async api(path, options = {}) {
    const res = await fetch(`/api${path}`, { signal: AbortSignal.timeout(5000), ...options });
    if (!res.ok) throw Object.assign(new Error(`server ${res.status}`), { status: res.status });
    return res.json();
  },

  // Mengembalikan simpanan terbaru di database, atau null.
  async connect() {
    if (!location.protocol.startsWith('http')) return null;
    try {
      const { save } = await this.api('/save');
      this.online = true;
      this.base = save?.savedAt ?? 0;
      return save;
    } catch {
      return null;
    }
  },

  // Kirim bergantian; kalau masih sibuk, hanya keadaan terakhir yang menyusul.
  async push(state) {
    if (!this.online) return;
    this.pending = JSON.stringify(state);
    if (this.busy) return;
    this.busy = true;
    while (this.pending) {
      const body = this.pending;
      this.pending = null;
      try {
        await this.api('/save', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Base': String(this.base) }, body });
        this.base = JSON.parse(body).savedAt;
      } catch (e) {
        this.onError(e);
      }
    }
    this.busy = false;
  },
};
