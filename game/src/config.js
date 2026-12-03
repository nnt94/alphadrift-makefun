// Alphadrift — the word game where the alphabet moves.
// config.js: every number the game tunes by lives here, in one place.

export const GRID = 5; // the board is GRID x GRID letters
export const MIN_WORD = 3; // a word must be at least this long
export const MAX_WORD = 8; // ... and at most this long
export const ROUND_SECONDS = 120; // one round lasts this long
export const LONG_WORD_BONUS_SECONDS = 5; // extra time for a 7+ letter word
export const LONG_WORD = 7; // a word this long or longer earns bonus time

// Scrabble-style letter values: rare letters are worth more.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// How often each letter shows up in the filler of a fresh board, in the
// rough shape of English letter frequency (vowel-rich, so words appear).
export const FILLER_LETTERS =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

// A word scores its letters plus a length bonus, then the streak multiplies.
export function wordScore(word, streak) {
  let base = 0;
  for (const letter of word) base += LETTER_VALUES[letter] ?? 1;
  const lengthBonus = (word.length - MIN_WORD + 1) * 5;
  const streakMultiplier = 1 + Math.min(streak, 10) * 0.1;
  return Math.round((base + lengthBonus) * streakMultiplier);
}

/** One step forward in the alphabet, wrapping Z back to A. */
export function driftLetter(letter) {
  return letter === 'Z' ? 'A' : String.fromCharCode(letter.charCodeAt(0) + 1);
}

/** The board one drift from now: every letter shifted one step forward. */
export function driftedBoard(letters) {
  return letters.map(driftLetter);
}
