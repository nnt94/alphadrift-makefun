// Alphadrift — board.js: the board itself.
// A board is 25 letters in a 5x5 grid. It is dealt so words are always there
// to find: a few real words are planted along wandering paths, then the rest
// is filled with frequency-weighted letters. After every scored word the
// whole board drifts one letter forward (A -> B, ... Z -> A), and a solver
// that walks every path proves words exist before and after the drift.

import { GRID, MIN_WORD, MAX_WORD, FILLER_LETTERS, LETTER_VALUES, driftedBoard, wordScore } from './config.js';
import { WORD_SET, WORDS_BY_LENGTH } from './words.js';
import { intBetween, pick } from './random.js';

export const CELL_COUNT = GRID * GRID;

/** The 8 neighbours of a cell (row, col), inside the grid. */
export function neighbours(index) {
  const row = Math.floor(index / GRID);
  const col = index % GRID;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < GRID && c >= 0 && c < GRID) out.push(r * GRID + c);
    }
  }
  return out;
}

// ---- the Wordbook as a trie, so the solver can prune dead paths early ----

function buildTrie() {
  const root = { word: false, next: new Map() };
  for (const word of WORD_SET) {
    let node = root;
    for (const letter of word) {
      if (!node.next.has(letter)) node.next.set(letter, { word: false, next: new Map() });
      node = node.next.get(letter);
    }
    node.word = true;
  }
  return root;
}
export const TRIE = buildTrie();

/**
 * Every word of `letters` a path of adjacent tiles spells, longest first.
 * A path never revisits a tile. `limit` caps how many are returned.
 */
export function findWords(letters, limit = 400) {
  const found = new Map(); // word -> first path found
  const walk = (index, node, path, used) => {
    if (found.size >= limit) return;
    const letter = letters[index];
    const child = node.next.get(letter);
    if (!child) return;
    path.push(index);
    used.add(index);
    if (child.word && path.length >= MIN_WORD) {
      const word = path.map((i) => letters[i]).join('');
      if (!found.has(word)) found.set(word, [...path]);
    }
    if (path.length < MAX_WORD) {
      for (const next of neighbours(index)) {
        if (!used.has(next)) walk(next, child, path, used);
      }
    }
    path.pop();
    used.delete(index);
  };
  for (let index = 0; index < letters.length; index += 1) walk(index, TRIE, [], new Set());
  return [...found.entries()]
    .map(([word, path]) => ({ word, path, score: word.length }))
    .sort((a, b) => b.word.length - a.word.length || b.word.localeCompare(a.word));
}

/** The best-scoring word on the board (by length, then letter values). */
export function bestWord(letters) {
  return bestUnfoundWord(letters, new Set());
}

/** The best-scoring word on the board that is not in `foundSet`. */
export function bestUnfoundWord(letters, foundSet) {
  let best = null;
  for (const hit of findWords(letters, 60)) {
    if (foundSet.has(hit.word)) continue;
    const value = hit.word.split('').reduce((sum, l) => sum + (LETTER_VALUES[l] ?? 1), 0);
    if (!best || value > best.value) best = { ...hit, value };
  }
  return best;
}

// ---- dealing a board ----

/** A wandering path of `length` adjacent cells, starting at `start`. */
function wanderPath(next, start, length) {
  const path = [start];
  const used = new Set([start]);
  while (path.length < length) {
    const options = neighbours(path[path.length - 1]).filter((i) => !used.has(i));
    if (options.length === 0) return null;
    const step = pick(next, options);
    path.push(step);
    used.add(step);
  }
  return path;
}

/** Plant `word` on the board along a wandering path; false if it fits nowhere. */
function plantWord(next, letters, word) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const start = intBetween(next, 0, CELL_COUNT - 1);
    const path = wanderPath(next, start, word.length);
    if (!path) continue;
    // A planted letter may only overwrite a matching letter (or an empty cell).
    if (path.some((cell, i) => letters[cell] !== null && letters[cell] !== word[i])) continue;
    path.forEach((cell, i) => { letters[cell] = word[i]; });
    return true;
  }
  return false;
}

/**
 * Deal a fresh board from `next`. Plants several real words, fills the rest
 * with frequency-weighted letters, and re-deals until both the board and the
 * board one drift ahead hold a healthy crop of words (so the drift never
 * strands the player on a dead board).
 */
export function dealBoard(next) {
  const plantedLengths = [5, 5, 4, 4, 4, 3, 3, 3];
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const letters = new Array(CELL_COUNT).fill(null);
    for (const length of plantedLengths) {
      const pool = WORDS_BY_LENGTH.get(length) ?? [];
      if (pool.length > 0) plantWord(next, letters, pick(next, pool));
    }
    for (let i = 0; i < CELL_COUNT; i += 1) {
      if (letters[i] === null) letters[i] = pick(next, FILLER_LETTERS.split(''));
    }
    const now = findWords(letters, 60).length;
    const after = findWords(driftedBoard(letters), 60).length;
    if (now >= 12 && after >= 8) return letters;
  }
  // Extremely unlikely fallback: the last deal, whatever it holds.
  const letters = new Array(CELL_COUNT).fill(null);
  for (let i = 0; i < CELL_COUNT; i += 1) letters[i] = pick(next, FILLER_LETTERS.split(''));
  return letters;
}

// ---- one round of play ----

/** A fresh round: board, score, found words, streak, clock. */
export function newRound(next, seed) {
  return {
    seed,
    letters: dealBoard(next),
    score: 0,
    streak: 0,
    bestStreak: 0,
    found: [], // { word, path, points } in the order found
    foundSet: new Set(),
    attempts: 0,
    validAttempts: 0,
    drifts: 0,
    secondsLeft: 0, // set by the caller (the round clock owns it)
    over: false,
  };
}

/**
 * Judge a submitted word. Returns { ok, points, reason } and, when it
 * scores, updates the round and drifts the board.
 * Reasons: 'too-short' | 'not-a-word' | 'already-found' | 'scored'.
 */
export function submitWord(round, word) {
  round.attempts += 1;
  if (word.length < MIN_WORD) return { ok: false, points: 0, reason: 'too-short' };
  if (!WORD_SET.has(word)) return { ok: false, points: 0, reason: 'not-a-word' };
  if (round.foundSet.has(word)) return { ok: false, points: 0, reason: 'already-found' };
  round.validAttempts += 1;
  round.streak += 1;
  round.bestStreak = Math.max(round.bestStreak, round.streak);
  const points = wordScore(word, round.streak);
  round.score += points;
  round.found.push({ word, points });
  round.foundSet.add(word);
  round.letters = driftedBoard(round.letters);
  round.drifts += 1;
  return { ok: true, points, reason: 'scored' };
}

/** A missed word breaks the streak. */
export function missWord(round) {
  round.streak = 0;
}
