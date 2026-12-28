// Suara disintesis (tanpa file aset): efek lewat ZzFX, musik latar lewat osilator.
import { ZZFX, zzfx } from 'zzfx';
import { noteAt, tempo } from './score.js';

const MUTE = 'lentera-malam-mute';
const MUSIC = 'lentera-malam-music';
const audio = ZZFX.audioContext;
let muted = localStorage.getItem(MUTE) === '1';
// Pilihan lama "bisu" mematikan keduanya sampai pemain memilih musik sendiri.
let musicOff = (localStorage.getItem(MUSIC) ?? localStorage.getItem(MUTE)) === '1';
let night = false;

// Parameter ZzFX: volume, acak, frekuensi, attack, sustain, release, bentuk, lengkung, slide, deltaSlide,
// pitchJump, pitchJumpTime, ulang, noise, modulasi, bitCrush, delay, sustainVolume, decay, tremolo.
const SOUNDS = {
  tap:   [0.5, 0, 520, 0, 0.02, 0.06, 1, 1.5],
  no:    [0.6, 0, 150, 0.01, 0.05, 0.15, 2, 1, -3],
  coin:  [0.5, 0, 988, 0, 0.04, 0.2, 1, 1.8, 0, 0, 330, 0.06],
  built: [0.6, 0, 392, 0.02, 0.15, 0.3, 1, 1.5, 0, 0, 196, 0.09, 0.09],
  alert: [0.7, 0, 660, 0.02, 0.1, 0.2, 2, 1, 0, 0, -220, 0.1, 0.15],
  fanfare: [0.8, 0, 523, 0.03, 0.5, 0.6, 1, 1.4, 0, 0, 262, 0.12, 0.12, 0, 0, 0, 0.1],
};

export function sfx(name) {
  if (!muted && audio.state === 'running') zzfx(...(SOUNDS[name] ?? SOUNDS.tap));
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
export const setNight = value => { night = value; };

function note(freq, length, volume) {
  const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length);
}

let step = 0;
function play() {
  if (!musicOff && !document.hidden) {
    const { melody, bass } = noteAt(step++, night);
    if (melody) note(melody, 0.5, 0.03);
    if (bass) note(bass, 1.6, 0.04);
  }
  setTimeout(play, tempo(night));
}

// Browser baru mengizinkan suara setelah ada sentuhan pertama.
let playing = false;
window.addEventListener('pointerdown', () => {
  audio.resume();
  if (playing) return;
  playing = true;
  play();
});
