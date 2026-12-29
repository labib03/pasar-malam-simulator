// Dialog mini game: perkenalan, permainan, lalu hasil. Permainannya di src/ui/games/, hadiahnya di src/rules/minigames.js.
import { sfx } from '../audio.js';
import { finishGame } from '../rules/incidents.js';
import { GAMES, PRIZES, gameLevel, gameOf, gradeOf, practiceGame, startGame } from '../rules/minigames.js';
import { $ } from './dom.js';
import { art } from './icons.js';
import { aim } from './games/aim.js';
import { timing } from './games/timing.js';
import { mind } from './games/mind.js';
import { trouble } from './games/trouble.js';

const PLAYS = { ...aim, ...timing, ...mind, ...trouble };

export const minigameMethods = {
  playGame() {
    const id = gameOf(this.state), game = GAMES[id], type = this.state.incident?.type, d = $('minigame');
    if (!game || d.open) return;
    const stage = $('game-stage'), controls = $('game-controls');
    let run = null, playing = false;

    const page = (text, ...nodes) => {
      run?.abort();
      run = null;
      $('game-hint').textContent = text;
      stage.replaceChildren(...nodes);
      controls.replaceChildren();
    };

    // Dicatat sekali saat permainan berakhir, sebelum hasilnya ditampilkan: menutup dialog tidak membuangnya.
    const settle = points => {
      playing = false;
      const done = finishGame(this.state, points);
      if (done) this.world.answer?.(type, done.id);
      this.save();
      return done;
    };

    const result = (points, done) => {
      const box = document.createElement('div'), title = document.createElement('strong');
      box.className = 'game-result';
      if (!game.incident) {
        const grade = gradeOf(points), stars = document.createElement('div');
        stars.className = 'game-stars';
        stars.setAttribute('aria-hidden', 'true');
        stars.append(...PRIZES.slice(1).map((_, n) => Object.assign(art('star', 44), { className: n < grade ? 'art on' : 'art' })));
        title.textContent = PRIZES[grade].name;
        box.append(stars, title);
      } else {
        title.textContent = done ? 'Berhasil!' : 'Belum berhasil';
        box.append(title);
      }
      page(done?.text ?? 'Masalahnya belum selesai. Pilih cara lain di kartu kejadian.', box);
      sfx(done && (game.incident || points >= 0.7) ? 'fanfare' : done ? 'coin' : 'no');
      this.button(controls, 'Kembali ke pasar', () => d.close(), 'primary').focus();
    };

    const play = practice => {
      page('');
      run = new AbortController();
      const { signal } = run;
      let over = false;
      PLAYS[id]({
        stage, controls, signal, level: gameLevel(this.state),
        hint: text => { if (!signal.aborted) $('game-hint').textContent = text; },
        finish: points => {
          if (over || signal.aborted) return;
          over = true;
          const done = practice ? null : settle(points);
          setTimeout(() => { if (!signal.aborted) practice ? intro('Latihan selesai. Sekarang yang sungguhan.') : result(points, done); }, 900);
        },
      });
      this.button(controls, practice ? 'Selesai latihan' : 'Menyerah', () => {
        if (over) return;
        if (practice) intro();
        else if (window.confirm('Menyerah? Kesempatan malam ini tidak bisa diulang.')) result(0, settle(0));
      }, 'quit');
      // Jangan mulai dari "Menyerah": Enter yang tidak sengaja akan membuang kesempatan.
      (controls.querySelector('button:not(.quit)') ?? stage.querySelector('button'))?.focus({ preventScroll: true });
    };

    const intro = (lead = '') => {
      const box = document.createElement('div');
      box.className = 'game-intro';
      const line = text => box.append(Object.assign(document.createElement('p'), { textContent: text }));
      line(game.how);
      line(game.incident ? 'Berhasil: masalah selesai tanpa biaya. Gagal: pilihan biasa masih ada.' : `Skor sempurna: ${game.perfect}.`);
      line('Jam pasar berhenti selama kamu bermain. Kesempatannya satu kali.');
      page(lead, box);
      const start = this.button(controls, 'Mulai', () => {
        if (!startGame(this.state)) return d.close();
        playing = true;
        this.save();
        play(false);
      }, 'primary');
      if (!this.state.minigame.kenal.includes(id)) this.button(controls, 'Latihan sekali', () => { if (practiceGame(this.state)) play(true); });
      this.button(controls, 'Nanti dulu', () => d.close());
      start.focus();
    };

    $('game-title').textContent = game.name;
    // Esc saat bermain tidak boleh membuang satu-satunya kesempatan.
    d.oncancel = e => { if (playing) e.preventDefault(); };
    d.onkeydown = e => e.stopPropagation(); // panah tidak ikut menggeser peta
    d.onclose = () => {
      run?.abort();
      if (playing) settle(0);
      stage.replaceChildren();
      this.render();
    };
    d.showModal();
    intro();
  },
};
