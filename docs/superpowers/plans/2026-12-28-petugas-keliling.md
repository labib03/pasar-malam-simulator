# Petugas Keliling (kebersihan dan satpam) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pos Kebersihan dan Pos Keamanan punya petugas yang berjalan di peta dan bekerja sungguhan, dan posnya lebih sulit ditingkatkan.

**Architecture:** Aturan murni di `src/rules/officers.js`, digerakkan `tick` per menit game, sehingga sama saat online, offline, dan di tes. `src/game/patrol.js` hanya menggambar posisi dari state.

**Tech Stack:** JavaScript ESM, Phaser 4, `node --test`. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-28-petugas-keliling-design.md`

## Global Constraints

- `src/rules/` tanpa Phaser dan DOM.
- Angka permainan hanya di `src/rules/`; UI memanggil fungsi aturan.
- Field simpanan baru masuk `load()` di `src/rules/state.js`; `load(JSON.stringify(s))` sama dengan `s`; simpanan lama tidak boleh turun atau hilang.
- Teks untuk pemain berbahasa Indonesia; uang lewat `rp()`.
- Animasi hormati `prefers-reduced-motion` (`still` di `src/game/iso.js`).
- Jangan commit kecuali pemilik meminta. Langkah "Commit" di bawah dijalankan hanya kalau sudah diminta; kalau belum, lanjut saja.
- Buat branch `feat/petugas-keliling` dari branch yang sedang aktif sebelum Task 1.

## Review Focus

1. Simpanan lama yang sudah punya Pos Kebersihan dan lapak kotor: petugas langsung bekerja, tidak ada yang hilang (tes di Task 2).
2. Pos sedang ditingkatkan: petugas tetap bekerja di level lama; pos yang baru dibangun belum punya petugas (tes di Task 2).
3. Lapak tujuan dibongkar lalu petaknya diisi bangunan lain: tugas lama batal, bukan membersihkan bangunan baru (tes di Task 2).
4. Copet dijawab pemain saat satpam masih di jalan: tidak ada reputasi ganda (tes di Task 3).
5. Kejar waktu 8 jam (`catchUp`): petugas bekerja dan selesai tanpa galat (tes di Task 2).

---

### Task 1: Pos aktif lebih sulit ditingkatkan

**Files:**
- Modify: `src/rules/constants.js` (entri `sampah`, `keamanan`; konstanta), `src/rules/stalls.js` (`upgradeTime`, `upgradeCost`)
- Test: `rules.test.js`

**Interfaces:**
- Produces: `GOODS.sampah.aktif === true`, `GOODS.keamanan.aktif === true`; `export const ACTIVE_COST = 3, ACTIVE_TIME = 2` di `constants.js`; `upgradeCost(st)` dan `upgradeTime(st)` tetap bertanda tangan sama.

- [ ] **Step 1: Tulis tes yang gagal**

```js
test('pos berpetugas lebih mahal dan lama ditingkatkan', () => {
  assert.equal(r.upgradeCost({ type: 'sampah', level: 1 }), 300000);
  assert.equal(r.upgradeCost({ type: 'keamanan', level: 1 }), 450000);
  assert.equal(r.upgradeCost({ type: 'toilet', level: 1 }), 150000);
  assert.equal(r.upgradeTime({ type: 'sampah', level: 1 }), 360);
  assert.equal(r.upgradeTime({ type: 'toilet', level: 1 }), 180);
  assert.equal(r.buildCost(r.newState(), 'sampah'), 100000);
});
```

- [ ] **Step 2:** `node --test rules.test.js` → FAIL pada tes baru.
- [ ] **Step 3:** Tambahkan tanda `aktif` dan kalikan di kedua fungsi.
- [ ] **Step 4:** `npm test` → semua lulus. Tes keseimbangan yang berubah karena angka ini dilaporkan ke pemilik, jangan dilonggarkan diam-diam.
- [ ] **Step 5: Commit** `feat: pos berpetugas lebih sulit ditingkatkan`

---

### Task 2: Aturan petugas kebersihan

**Files:**
- Create: `src/rules/officers.js`
- Modify: `src/rules/index.js` (ekspor), `src/rules/simulation.js` (`tick`), `src/rules/state.js` (`loadStall`), `src/rules/night.js` (peringatan "lapak kotor"), `docs/fitur.md`
- Test: `rules.test.js`

**Interfaces:**
- Consumes: `GOODS[*].aktif` (Task 1).
- Produces:
  - `CLEAN_BELOW = 70, CLEAN_MINUTES = 15, TRAVEL_MIN = 2, TRAVEL_MAX = 40, BLOCK_PENALTY = 10, LEVEL_CUT = 0.07`
  - `paceOf(level): number` = `1 - LEVEL_CUT * (level - 1)`
  - `travelMinutes(a, b, level): integer`, `a`/`b` = `{ block, c, r }`. Selisih kolom + baris, +`BLOCK_PENALTY` kalau beda komplek, dijepit `TRAVEL_MIN..TRAVEL_MAX`, dikali `paceOf`, dibulatkan, minimal 1.
  - `workMinutes(level): integer` = `Math.round(CLEAN_MINUTES * paceOf(level))`
  - `officersTick(s, events): void`, mendorong `{ kind: 'cleaned', plot }`
  - Bentuk tugas di bangunan pos: `job: { plot, type, trip, walk, work }` (`type` = jenis lapak tujuan; `trip` total menit jalan; `walk`, `work` sisa menit). Spec menulis `{ plot, left }`; diperinci supaya posisi di peta bisa dihitung dan bangunan pengganti di petak sama tidak ikut dibersihkan.

Aturan tiap menit, untuk tiap pos `sampah` yang `!st.work || st.next`:
tanpa `job` → pilih lapak makanan `isStall` dengan `kondisi < CLEAN_BELOW` paling rendah yang belum jadi tujuan `job` lain; menit penugasan tidak dihitung. Dengan `job` → batalkan kalau tujuan bukan lagi lapak berjenis `job.type` atau `kondisi >= 100`; selain itu kurangi `walk`, lalu `work`; saat `work` habis, `kondisi = 100`, hapus `job`.

- [ ] **Step 1: Tulis tes yang gagal**

```js
const bersihin = () => {
  const s = r.newState();
  s.money = 1e6;
  r.build(s, 0, 'sampah', { c: 1, r: 1 });
  r.build(s, 1, 'esteh', { c: 5, r: 1 });
  r.finishWork(s);
  s.stalls[1].kondisi = 50;
  return s;
};

test('petugas kebersihan berjalan dulu, baru lapaknya bersih', () => {
  const s = bersihin(), money = s.money;
  r.tick(s, 1);
  assert.deepEqual(s.stalls[0].job, { plot: 1, type: 'esteh', trip: 4, walk: 4, work: 15 });
  r.tick(s, 18);
  assert.equal(s.stalls[1].kondisi, 50);
  assert(r.tick(s, 1).some(e => e.kind === 'cleaned' && e.plot === 1));
  assert.equal(s.stalls[1].kondisi, 100);
  assert.equal(s.stalls[0].job, undefined);
  assert.equal(s.money, money);
});

test('jarak, level, dan komplek menentukan waktu tempuh', () => {
  const a = { block: 0, c: 1, r: 1 };
  assert.equal(r.travelMinutes(a, a, 1), 2);
  assert.equal(r.travelMinutes(a, { block: 1, c: 1, r: 1 }, 1), 10);
  assert.equal(r.travelMinutes(a, { block: 1, c: 40, r: 40 }, 1), 40);
  assert.equal(r.travelMinutes(a, { block: 0, c: 5, r: 1 }, 10), 1);
  assert.equal(r.workMinutes(10), 6);
});

test('dua petugas tidak menuju lapak yang sama', () => {
  const s = bersihin();
  r.build(s, 2, 'sampah', { c: 9, r: 1 });
  r.finishWork(s);
  r.tick(s, 1);
  assert.equal([s.stalls[0].job, s.stalls[2].job].filter(Boolean).length, 1);
});

test('pos baru belum punya petugas, pos yang ditingkatkan tetap bekerja', () => {
  const s = bersihin();
  Object.assign(s.stalls[0], { work: 100, total: 100 });
  r.tick(s, 1);
  assert.equal(s.stalls[0].job, undefined);
  s.stalls[0].next = 2;
  r.tick(s, 1);
  assert.equal(s.stalls[0].job.plot, 1);
});

test('tugas batal kalau lapaknya diganti', () => {
  const s = bersihin();
  r.tick(s, 1);
  r.demolish(s, 1);
  r.build(s, 1, 'gulali', { c: 5, r: 1 });
  r.finishWork(s);
  s.stalls[1].kondisi = 80;
  r.tick(s, 30);
  assert.equal(s.stalls[1].kondisi, 80);
  assert.equal(s.stalls[0].job, undefined);
});

test('tugas petugas ikut tersimpan; yang rusak dibuang tanpa membuang pos', () => {
  const s = bersihin();
  r.tick(s, 3);
  assert.deepEqual(r.load(JSON.stringify(s)), s);
  s.stalls[0].job = { plot: 999, walk: -1 };
  const back = r.load(JSON.stringify(s));
  assert.equal(back.stalls[0].type, 'sampah');
  assert.equal(back.stalls[0].job, undefined);
});

test('petugas tetap bekerja saat game ditutup', () => {
  const s = bersihin();
  r.catchUp(s, r.AWAY_MAX, () => 0.5);
  assert(s.stalls[1].kondisi >= r.CLEAN_BELOW);
});
```

Bila `deepEqual` di tes simpan-muat gagal karena field lain yang bukan bagian tugas ini, periksa dulu apakah itu cacat lama sebelum mengubah `load`.

- [ ] **Step 2:** `node --test rules.test.js` → FAIL (`officersTick` belum ada).
- [ ] **Step 3:** Tulis `officers.js`; panggil `officersTick` di `tick` setelah `advanceWork`. `loadStall` membuang `job` yang bukan di pos `sampah`, atau bernilai bukan bilangan bulat ≥ 0, `walk > trip`, atau `plot` di luar petak. Peringatan "lapak kotor" di `night.js` dilewati untuk lapak yang sedang dituju `job`.
- [ ] **Step 4:** `npm test` → lulus. Tambahkan baris "Petugas keliling" di `docs/fitur.md` (`docs.test.js` mewajibkan nama modul tercatat).
- [ ] **Step 5: Commit** `feat: petugas kebersihan mendatangi lapak kotor`

---

### Task 3: Aturan satpam

**Files:**
- Modify: `src/rules/officers.js`, `src/rules/simulation.js` (saat kejadian dibuat di `tick`), `src/rules/state.js` (validasi `incident`)
- Test: `rules.test.js`

**Interfaces:**
- Consumes: `travelMinutes` (Task 2), `resolve(s, 'satpam', random)` dari `incidents.js`.
- Produces:
  - `sendGuard(s): void` — kalau `s.incident.type === 'copet'` dan ada pos `keamanan` yang bekerja, isi `s.incident.guard = { plot, trip, at: s.time + trip }` dari pos tercepat. Tujuan: `{ block: 0, c: Math.floor(BW / 2), r: BH }`.
  - `officersTick` memanggil `resolve(s, 'satpam')` saat `s.time >= guard.at` dan mendorong `{ kind: 'guard', text }`.

- [ ] **Step 1: Tulis tes yang gagal**

```js
const copet = pos => {
  const s = r.newState();
  if (pos) r.build(s, 0, 'keamanan', { c: 1, r: 1 });
  r.finishWork(s);
  s.time = 19 * 60;
  s.incident = { type: 'copet', until: s.time + r.INCIDENT_MINUTES };
  r.sendGuard(s);
  return s;
};

test('satpam berangkat sendiri dan menangkap copet setelah sampai', () => {
  const s = copet(true), { trip } = s.incident.guard, rep = s.rep;
  assert(trip > 1 && trip <= r.TRAVEL_MAX);
  r.tick(s, trip - 1);
  assert(s.incident);
  assert(r.tick(s, 1).some(e => e.kind === 'guard'));
  assert.equal(s.incident, null);
  assert.equal(s.rep, rep + 0.5);
});

test('tanpa pos keamanan copet tetap menunggu pemain', () => {
  assert.equal(copet(false).incident.guard, undefined);
});

test('pemain memilih duluan: reputasi tidak dihitung dua kali', () => {
  const s = copet(true), rep = s.rep;
  r.resolve(s, 'satpam');
  r.tick(s, 60);
  assert.equal(s.rep, rep + 0.5);
});

test('satpam di jalan ikut tersimpan', () => {
  const s = copet(true);
  assert.deepEqual(r.load(JSON.stringify(s)).incident, s.incident);
});
```

- [ ] **Step 2:** `node --test rules.test.js` → FAIL (`sendGuard` belum ada).
- [ ] **Step 3:** Implementasikan; panggil `sendGuard` di `tick` tepat setelah `s.incident` diisi. `load` membuang `guard` yang rusak tanpa membuang kejadiannya.
- [ ] **Step 4:** `npm test` → lulus. Perbarui baris kejadian di `docs/fitur.md`.
- [ ] **Step 5: Commit** `feat: satpam berangkat sendiri mengejar copet`

---

### Task 4: Petugas terlihat di peta

**Files:**
- Create: `src/game/patrol.js`
- Modify: `src/game/world.js` (gabungkan `patrolMethods`, panggil tiap frame), `src/game/routes.js`, `src/rules/land.js`, `src/ui/core.js` (event `cleaned` dan `guard`), `src/game/scenes.js` (`CAST`), `art/clay/scene.js` (`CAST`), `src/assets/cast.png`, `docs/fitur.md`
- Test: `routes.test.js`

**Interfaces:**
- Consumes: `job`, `incident.guard`, event `cleaned`/`guard` (Task 2–3), `ui.carry`.
- Produces:
  - `pointAlong(points, t): { x, y }` di `routes.js`; `points` = `[{x, y}]`, `t` dijepit 0..1 menurut panjang jalur.
  - `pathBetween(s, b, from, to): [[c, r], ...]` di `land.js`, dari ubin depan ke ubin depan dalam satu komplek, memakai `flood` yang ada.
  - `patrolMethods.patrol(s, carry)` di `patrol.js`.

- [ ] **Step 1: Tulis tes yang gagal** di `routes.test.js`

```js
test('titik di sepanjang jalur mengikuti panjangnya', () => {
  const line = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 30 }];
  assert.deepEqual(pointAlong(line, 0), { x: 0, y: 0 });
  assert.deepEqual(pointAlong(line, 0.5), { x: 10, y: 10 });
  assert.deepEqual(pointAlong(line, 2), { x: 10, y: 30 });
  assert.deepEqual(pointAlong([{ x: 3, y: 4 }], 0.5), { x: 3, y: 4 });
});
```

- [ ] **Step 2:** `node --test routes.test.js` → FAIL.
- [ ] **Step 3:** Implementasikan `pointAlong` dan `pathBetween`; jalankan lagi → lulus.
- [ ] **Step 4: Tambah karakter `bersih`** di akhir `CAST` pada `scenes.js` dan `art/clay/scene.js` (baju kuning, topi hijau, membawa sapu). Render: `python art/clay/render.py 64 cast,penjual` (di latar, butuh GPU) lalu `python art/clay/cast-pack.py`. Indeks karakter lama tidak boleh bergeser.
- [ ] **Step 5: Tulis `patrol.js`.** Satu sprite tetap per pos aktif, di luar gambar ulang `signature`. Jalan: `pointAlong(path, 1 - (job.walk - carry) / job.trip)`; beda komplek lewat `routesFor` (keluar, jalan, masuk). Bekerja: berdiri di depan lapak dengan efek sapuan. Menganggur: di depan pos. Satpam memakai `cast_satpam_` menuju adegan copet. `still` → langsung di tujuan. Event `cleaned` → kilau di lapak; event `guard` → `say(text)` dan `world.answer('copet', null)`.
- [ ] **Step 6:** `npm test` dan `npm run build` → lulus.
- [ ] **Step 7: Cek di browser** dengan `PORT=59999 npx vite` (jangan sambung ke data asli): desktop dan 390 px; petugas berjalan, bekerja, pulang ke pos; 1× dan 12×; muat ulang di tengah jalan.
- [ ] **Step 8: Commit** `feat: petugas berjalan di peta`

---

### Task 5: Teks dan dokumen

**Files:**
- Modify: `src/rules/constants.js` (`effect`), `src/rules/insights.js` (`facilityBenefit`), `src/ui/sheets.js` (lembar fasilitas), `docs/rancangan.md`, spec (status)
- Test: `rules.test.js`

**Interfaces:**
- Consumes: `paceOf` (Task 2).
- Produces: `facilityBenefit('sampah' | 'keamanan', level)` mengembalikan `petugas N% lebih cepat`, `N = Math.round((1 - paceOf(level)) * 100)`.

- [ ] **Step 1: Tulis tes yang gagal**

```js
test('manfaat level pos berpetugas', () => {
  assert.equal(r.facilityBenefit('sampah', 1), 'petugas 0% lebih cepat');
  assert.equal(r.facilityBenefit('keamanan', 5), 'petugas 28% lebih cepat');
});
```

- [ ] **Step 2:** `node --test rules.test.js` → FAIL.
- [ ] **Step 3:** Implementasikan. `effect`: Pos Kebersihan "Petugasnya mendatangi dan membersihkan lapak makanan yang kotor."; Pos Keamanan "Satpamnya berangkat sendiri menangkap copet." Lembar pos menampilkan status ("Menuju <nama lapak>", "Membersihkan <nama lapak>", "Berjaga di pos") dan manfaat level berikutnya di tombol tingkatkan.
- [ ] **Step 4:** `npm test` → lulus; lihat lembar kedua pos di 390 px.
- [ ] **Step 5:** Tambahkan bagian "Petugas keliling" di `docs/rancangan.md`; ubah status spec menjadi "dikerjakan".
- [ ] **Step 6: Commit** `docs: petugas keliling`
