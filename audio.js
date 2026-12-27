// Suara dan musik disintesis dengan WebAudio, tanpa file aset.
const MUTE = 'lentera-malam-mute';
let audio, muted = localStorage.getItem(MUTE) === '1';

function tone(freq, length, volume = 0.08, type = 'triangle') {
  const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length);
}

function sfx(name) {
  if (muted || !audio) return;
  if (name === 'coin') { tone(988, 0.08, 0.05, 'square'); tone(1319, 0.18, 0.04, 'square'); }
  else tone(name === 'no' ? 150 : 520, 0.1);
}

const isMuted = () => muted;
function toggleMute() {
  muted = !muted;
  localStorage.setItem(MUTE, muted ? '1' : '0');
}

// Browser baru mengizinkan suara setelah ada sentuhan pertama.
window.addEventListener('pointerdown', () => {
  if (audio) return audio.resume();
  audio = new AudioContext();
  const melody = [392, 0, 523, 587, 659, 0, 587, 523, 440, 0, 523, 440, 392, 0, 330, 0];
  let step = 0;
  setInterval(() => {
    const note = melody[step++ % melody.length];
    if (note && !muted && !document.hidden) tone(note, 0.5, 0.03);
  }, 280);
});
