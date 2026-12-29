// Suara disintesis (tanpa file aset): efek lewat ZzFX, musik latar lewat osilator.
import { ZZFX, zzfx } from 'zzfx';
import { MOODS, noteAt } from './score.js';

const MUTE = 'lentera-malam-mute';
const MUSIC = 'lentera-malam-music';
const audio = ZZFX.audioContext;
let muted = localStorage.getItem(MUTE) === '1';
// Pilihan lama "bisu" mematikan keduanya sampai pemain memilih musik sendiri.
let musicOff = (localStorage.getItem(MUSIC) ?? localStorage.getItem(MUTE)) === '1';

// Parameter ZzFX: volume, acak, frekuensi, attack, sustain, release, bentuk, lengkung, slide, deltaSlide,
// pitchJump, pitchJumpTime, ulang, noise, modulasi, bitCrush, delay, sustainVolume, decay, tremolo.
// Lembut: sinus, naik pelan, nada pentatonik, supaya senada dengan musiknya.
const SOUNDS = {
  tap:   [0.25, 0, 392, 0.01, 0.01, 0.08, 0, 1],
  no:    [0.3, 0, 196, 0.02, 0.05, 0.2, 0, 1, -1],
  coin:  [0.25, 0, 659, 0.01, 0.03, 0.3, 0, 1, 0, 0, 220, 0.07],
  built: [0.35, 0, 330, 0.04, 0.15, 0.5, 0, 1, 0, 0, 165, 0.12],
  alert: [0.4, 0, 523, 0.03, 0.12, 0.35, 0, 1, 0, 0, -131, 0.14],
  fanfare: [0.45, 0, 392, 0.06, 0.4, 0.9, 0, 1, 0, 0, 131, 0.18],
};

// Volume 0..100 dari geser di lembar Kelola; 50 = bawaan, 100 = dua kali lipat.
const VOLUME = { music: 'lentera-malam-vol-music', sfx: 'lentera-malam-vol-sfx' };
const stored = key => { const n = Number(localStorage.getItem(VOLUME[key]) ?? 50); return n >= 0 && n <= 100 ? n : 50; };
const volume = { music: stored('music'), sfx: stored('sfx') };
export const volumeOf = key => volume[key];
export function setVolume(key, value) {
  volume[key] = value;
  localStorage.setItem(VOLUME[key], value);
}

export function sfx(name) {
  if (muted || audio.state !== 'running' || !volume.sfx) return;
  const [level, ...rest] = SOUNDS[name] ?? SOUNDS.tap;
  zzfx(level * volume.sfx / 50, ...rest);
}

// Sumber suara buatan yang lewat saringan, ikut tombol dan geser volume efek.
function burst(type, freq, { at = 0, length, level, filter = 900, attack = 0.02, glide = freq }) {
  const osc = audio.createOscillator(), band = audio.createBiquadFilter(), gain = audio.createGain(), t = audio.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.linearRampToValueAtTime(glide, t + length);
  band.frequency.value = filter;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(level * volume.sfx / 50, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(band).connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length);
}
// Satu nada, untuk mini game Irama Pengamen.
export const tone = freq => { if (audible()) burst('triangle', freq, { length: 0.45, level: 0.16, filter: 2200, attack: 0.01 }); };

const audible = () => !muted && audio.state === 'running' && volume.sfx > 0 && !document.hidden;

// Mesin dibuat sebagai deretan letupan: tiap letupan getaran knalpot yang cepat mati ditambah desis,
// dari kiri ke kanan (dir -1 sebaliknya). Contoh suaranya dipilih pemilik.
function motor({ length, rpm, body, ring, decay, hiss, jitter, cut, level }, dir, out) {
  const rate = audio.sampleRate, buf = audio.createBuffer(2, rate * length, rate), mono = new Float32Array(buf.length);
  let next = 0, peak = 0;
  while (next < buf.length) {
    const f = rpm(next / buf.length) * (1 + (Math.random() - 0.5) * jitter), amp = 0.8 + Math.random() * 0.4;
    for (let i = 0; i < rate * decay * 5 && next + i < buf.length; i++) {
      const s = i / rate, env = Math.exp(-s / decay) * Math.min(1, s / 0.0015);
      mono[next + i] += amp * env * (Math.sin(2 * Math.PI * body * s) + 0.5 * Math.sin(2 * Math.PI * ring * s) + hiss * (Math.random() * 2 - 1));
    }
    next += Math.round(rate / f);
  }
  for (const v of mono) peak = Math.max(peak, Math.abs(v));
  const [near, far] = dir < 0 ? [buf.getChannelData(1), buf.getChannelData(0)] : [buf.getChannelData(0), buf.getChannelData(1)];
  for (let i = 0; i < mono.length; i++) {
    const u = i / mono.length, v = (mono[i] / peak) * Math.sin(Math.PI * u) ** 2.2;
    near[i] = v * Math.cos(u * Math.PI / 2);
    far[i] = v * Math.sin(u * Math.PI / 2);
  }
  const src = audio.createBufferSource(), gain = audio.createGain(), low = audio.createBiquadFilter();
  src.buffer = buf;
  low.type = 'lowpass';
  low.frequency.value = cut;
  gain.gain.value = level * out;
  src.connect(low).connect(gain).connect(audio.destination);
  src.start();
}
// Nada turun setelah lewat.
const passing = (from, to) => u => (u < 0.45 ? from : u > 0.6 ? to : from + (to - from) * (u - 0.45) / 0.15);

const MOTORS = {
  bebek: { length: 3.4, rpm: passing(27, 22), body: 92, ring: 210, decay: 0.022, hiss: 0.35, jitter: 0.08, cut: 1400, level: 0.55 },
  duatak: { length: 3, rpm: passing(72, 60), body: 180, ring: 520, decay: 0.008, hiss: 0.5, jitter: 0.12, cut: 2600, level: 0.3 },
  sport: { length: 3.6, rpm: u => (u < 0.35 ? 24 + u * 90 : u < 0.42 ? 36 : 38 + (u - 0.42) * 30), body: 105, ring: 260, decay: 0.018, hiss: 0.4, jitter: 0.06, cut: 1800, level: 0.45 },
  matic: { length: 3, rpm: passing(34, 29), body: 100, ring: 230, decay: 0.018, hiss: 0.25, jitter: 0.06, cut: 1100, level: 0.3 },
};
const QUIET = 0.35; // contoh dinilai sendirian; di game harus di bawah musik dan efek

function horn() {
  for (const at of [0.9, 1.15]) {
    for (const freq of [415, 523]) burst('square', freq, { at, length: 0.16, level: 0.025, filter: 1500, attack: 0.01 });
  }
}

let lastEngine = 0;
export function engine(kind, dir = 1) {
  if (!audible() || audio.currentTime - lastEngine < 2.5) return;
  lastEngine = audio.currentTime;
  const out = QUIET * volume.sfx / 50;
  if (kind === 'mobil') {
    for (const freq of [58, 60]) burst('sawtooth', freq, { length: 2.6, level: 0.05, filter: 260, attack: 1.1, glide: freq * 0.82 });
    return;
  }
  motor(MOTORS[kind] ?? MOTORS.bebek, dir, out); // kurir dan motor lama berbunyi seperti bebek
  if (kind === 'matic') horn();
}

// Celoteh beberapa suku kata; pitch membedakan orangnya.
let lastVoice = 0;
export function voice(pitch = 1) {
  if (!audible() || audio.currentTime - lastVoice < 0.6) return;
  lastVoice = audio.currentTime;
  const syllables = 3 + Math.floor(Math.random() * 4);
  for (let n = 0; n < syllables; n++) {
    const freq = 210 * pitch * (0.85 + Math.random() * 0.4);
    burst('triangle', freq, { at: n * 0.11, length: 0.1, level: 0.05, filter: 700 + Math.random() * 900, glide: freq * (0.9 + Math.random() * 0.25) });
  }
}

export const isMuted = () => muted;
export function toggleMute() {
  localStorage.setItem(MUSIC, musicOff ? '1' : '0'); // supaya mematikan efek tidak ikut mengubah musik
  muted = !muted;
  localStorage.setItem(MUTE, muted ? '1' : '0');
}

export const isMusicOff = () => musicOff;
export function toggleMusic() {
  musicOff = !musicOff;
  localStorage.setItem(MUSIC, musicOff ? '1' : '0');
}
// Satu saluran per suasana, supaya pergantian lagu memudar halus dan tidak bertumpuk.
let mood = 'day', step = 0, timer, bus;
function fresh() {
  bus = audio.createGain();
  bus.connect(audio.destination);
}

export function setMood(next) {
  if (next === mood) return;
  mood = next;
  step = 0;
  if (!bus) return; // musik belum mulai
  bus.gain.setValueAtTime(1, audio.currentTime);
  bus.gain.linearRampToValueAtTime(0, audio.currentTime + 1.2);
  fresh();
  clearTimeout(timer);
  play();
}

// Nada yang naik dan memudar pelan, tanpa ketukan tajam. triangle + lowpass memberi bunyi yang lebih hangat.
function note(freq, attack, length, level, type = 'sine') {
  const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(level * volume.music / 50, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  let out = osc;
  if (type !== 'sine') {
    const filter = audio.createBiquadFilter();
    filter.frequency.value = 1200;
    out = osc.connect(filter);
  }
  out.connect(gain).connect(bus);
  osc.start(t);
  osc.stop(t + length);
}

function play() {
  const tempo = MOODS[mood].step;
  if (!musicOff && volume.music && !document.hidden) {
    const { melody, pad, bass, pluck } = noteAt(step++, mood), phrase = tempo * 16 / 1000;
    // Akor melewati awal frasa berikutnya sedikit supaya menyambung.
    pad.forEach(freq => note(freq, 1.5, phrase + 2, 0.006));
    if (melody) note(melody, 0.06, 2.8, 0.012);
    if (pluck) note(pluck * 2, 0.02, 0.9, 0.006, 'triangle');
    if (bass) note(bass, 0.1, Math.min(phrase, 2.5), 0.014, 'triangle');
  }
  timer = setTimeout(play, tempo);
}

// Browser baru mengizinkan suara setelah ada sentuhan pertama.
let playing = false;
window.addEventListener('pointerdown', () => {
  audio.resume();
  if (playing) return;
  playing = true;
  fresh();
  play();
});
