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
