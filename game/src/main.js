// Alphadrift — main.js: the game itself.
// Owns the state (title / playing / over), the round clock, and the wiring
// between the board model, the input and the renderer. A staged screenshot
// scene (?shot=...) freezes the clock and plays by autopilot instead.

import { MIN_WORD, LONG_WORD, LONG_WORD_BONUS_SECONDS, ROUND_SECONDS } from './config.js';
import { makeRandom } from './random.js';
import { newRound, submitWord, missWord } from './board.js';
import { bindInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (Math.random() * 2 ** 31) | 0;
const shot = params.get('shot');

const renderer = createRenderer(document);
const { els } = renderer;

const state = {
  screen: 'title', // 'title' | 'play' | 'over'
  round: null,
  path: [],
  timeLeft: ROUND_SECONDS,
  best: 0,
  frozen: false, // a staged screenshot scene: the clock does not run
};

function render() {
  renderer.render(state);
}

/** Begin a fresh round from the seed. */
function startRound() {
  const next = makeRandom(seed + (state.round ? state.round.drifts * 7919 + 13 : 0));
  state.round = newRound(next, seed);
  state.round.secondsLeft = ROUND_SECONDS;
  state.path = [];
  state.timeLeft = ROUND_SECONDS;
  state.screen = 'play';
  state.frozen = false;
  renderer.setFeedback('info', 'Spell a word — tap adjacent letters, then SPELL.');
  render();
}

/** The player spells the word on the current path. */
function submit() {
  const round = state.round;
  if (!round || state.screen !== 'play') return;
  const word = state.path.map((i) => round.letters[i]).join('');
  if (word.length < MIN_WORD) {
    renderer.setFeedback('miss', 'Too short — a word needs at least 3 letters.');
    return;
  }
  const result = submitWord(round, word);
  state.path = [];
  if (!result.ok) {
    missWord(round);
    if (result.reason === 'not-a-word') renderer.setFeedback('miss', `${word} is not in the Wordbook — try another.`);
    else if (result.reason === 'already-found') renderer.setFeedback('miss', `${word} is already found — the drift changed the board, look again.`);
    else renderer.setFeedback('miss', 'Too short — a word needs at least 3 letters.');
    render();
    return;
  }
  let text = `${word} +${result.points} — the board drifts!`;
  if (word.length >= LONG_WORD) {
    state.timeLeft += LONG_WORD_BONUS_SECONDS;
    text += ` Long word: +${LONG_WORD_BONUS_SECONDS}s.`;
  }
  if (round.streak >= 3) text += ` Streak ${round.streak} — keep it going.`;
  renderer.setFeedback('scored', text);
  render();
}

function clearPath() {
  state.path = [];
  render();
}

// ---- wiring ----

bindInput(els.grid, {
  getPath: () => state.path,
  setPath: (path) => { state.path = path; render(); },
  canPick: (_index, path) => path.length < 8,
  getLetters: () => (state.round ? state.round.letters : []),
  submit,
  clear: clearPath,
  active: () => state.screen === 'play' && state.timeLeft > 0,
});

els.spell.addEventListener('click', submit);
els.clear.addEventListener('click', clearPath);
els.startButton.addEventListener('click', startRound);
els.againButton.addEventListener('click', startRound);
window.addEventListener('resize', () => render());

// ---- the round clock ----

window.setInterval(() => {
  if (state.screen !== 'play' || state.frozen || !state.round) return;
  state.timeLeft = Math.max(0, state.timeLeft - 0.1);
  if (state.timeLeft <= 0) {
    state.screen = 'over';
    state.best = Math.max(state.best, state.round.score);
    renderer.setFeedback('info', 'Time! See how you did.');
  }
  render();
}, 100);

// ---- boot ----

if (shot) {
  // A staged scene for screenshots: the autopilot plays real rounds from
  // the seed, so the frame is what the game really looks like.
  startRound();
  stageShot(shot, state, renderer, seed);
  state.frozen = true;
  render();
} else {
  // A fresh title screen over a dealt board, so the game is visible at once.
  const next = makeRandom(seed);
  state.round = newRound(next, seed);
  state.round.secondsLeft = ROUND_SECONDS;
  state.timeLeft = ROUND_SECONDS;
  renderer.setFeedback('info', 'Press START and spell your first word.');
  render();
}
