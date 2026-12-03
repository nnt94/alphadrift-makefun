// Alphadrift — shots.js: the screenshot scenes behind ?shot=start|play|end.
// Each one plays the real rules forward from a fresh round, steered by a
// simple autopilot (always spell the best word the board holds), so the
// frame is what a short game really looks like — and the same seed always
// gives the same frame.

import { ROUND_SECONDS } from './config.js';
import { bestUnfoundWord, submitWord } from './board.js';

/** The autopilot's move: the best word on the board not found yet. */
function autopilotMove(round) {
  return bestUnfoundWord(round.letters, round.foundSet);
}

/**
 * Set the game to the named scene (start, play or end; any other name is
 * start). The round is already started; this plays it forward and leaves
 * the state (screen, path, feedback, clock) ready to photograph.
 */
export function stageShot(name, state, renderer, _seed) {
  const round = state.round;
  if (!round) return;
  if (name !== 'play' && name !== 'end') {
    state.screen = 'title';
    state.path = [];
    state.timeLeft = ROUND_SECONDS;
    renderer.setFeedback('info', 'Press START and spell your first word.');
    return;
  }

  // Play: spell three words, then leave a fourth word half-picked, so the
  // frame shows a word in progress, a score, a streak and a drift preview.
  const wordsToPlay = name === 'play' ? 3 : 10_000;
  let played = 0;
  let clock = ROUND_SECONDS;
  while (played < wordsToPlay && clock > 0) {
    const move = autopilotMove(round);
    if (!move) break;
    const result = submitWord(round, move.word);
    if (!result.ok) break;
    played += 1;
    clock -= 4; // a few seconds of thinking per word
    renderer.setFeedback('scored', `${move.word} +${result.points} — the board drifts!`);
  }

  if (name === 'play') {
    const next = autopilotMove(round);
    if (next) {
      // Leave the first three tiles of the next best word selected.
      state.path = next.path.slice(0, 3);
      renderer.setFeedback('info', 'A word in progress — tap SPELL or press Enter.');
    }
    state.screen = 'play';
    state.timeLeft = 64;
    return;
  }

  // End: the clock ran out. Show the results screen.
  state.screen = 'over';
  state.timeLeft = 0;
  state.path = [];
  state.best = Math.max(state.best, round.score);
  renderer.setFeedback('info', 'Time! See how you did.');
}
