# alphadrift-makefun

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/nnt94/alphadrift-makefun/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/nnt94/alphadrift-makefun/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Alphadrift** — the word game where the alphabet moves. Spell words on a 5×5 letter grid; every word you score shifts *every* letter on the board one step forward in the alphabet (A→B … Z→A). The board you planned on is gone and a new one arrives — so you play two boards at once: the one in front of you and the one coming next, shown live in the "After the next drift" preview. Two minutes, a 3,014-word Wordbook, streak multipliers, and +5 seconds for a 7+ letter word.

## The wordplay at its heart

Most word games give you a fixed board to mine. Alphadrift makes the board itself move: each scored word *drifts* the alphabet, so words appear and disappear with every move. The skill is not just spotting words — it is spotting the words that are *about to exist*. The drift preview turns that into a real decision: take the safe word now, or set up the bigger word that arrives after the drift?

## Rules

- Tap adjacent letters (up, down, sideways or diagonal — never twice the same tile) to build a word of 3–8 letters, then press **SPELL** or Enter.
- The word must be in the Wordbook (3,014 common English words, in `game/src/words.js`). A word not in the book, or one already found this round, scores nothing and breaks your streak.
- Scoring: Scrabble-style letter values + a length bonus, multiplied by your streak (×1.1 per streak step, up to ×2.0). A 7+ letter word earns +5 seconds.
- One round lasts 2:00. Vowels are tinted teal; every tile shows its point value.

## Controls

- **Mouse / touch:** tap tiles to pick them, or drag across them; **SPELL** submits, **Clear** unpicks.
- **Keyboard:** type a letter to take a matching adjacent tile, **Enter** to spell, **Backspace** to unpick the last tile, **Esc** to clear the path.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, no install. The game is plain static files under `game/` (ES modules, no libraries).

Screenshot scenes: `?shot=start|play|end&seed=1` stages a deterministic scene (the autopilot plays real rounds from the seed) — see `shots.json`.

## Layout

- `game/index.html` — the page and all styling
- `game/src/config.js` — tuning: grid, timer, letter values, scoring, the drift
- `game/src/words.js` — the Wordbook: 3,014 words, 3–8 letters
- `game/src/board.js` — board dealing (words planted so boards always play), the path solver, the drift, scoring
- `game/src/input.js` — mouse, touch and keyboard play
- `game/src/render.js` — the board, the path line, the panels, the overlays
- `game/src/shots.js` — the `?shot=` scenes and their autopilot
- `game/src/main.js` — the game: state, clock, wiring
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes `dossier.json`
- `screenshots/` — 1-start, 2-play, 3-end, taken from the game itself

---

<sub>Entered on [make.fun](https://make.fun/?ref=nnt-20&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
