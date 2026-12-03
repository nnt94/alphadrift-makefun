// Alphadrift — input.js: mouse, touch and keyboard play.
// One job: turn a player's gestures into a path of adjacent tiles, and tell
// the game when the path changes or is submitted. The game owns the path;
// this module only reads and writes it through the hooks below.

import { CELL_COUNT, neighbours } from './board.js';

/**
 * Bind play input to the grid element.
 * hooks:
 *   getPath() -> number[]           the path so far
 *   setPath(path)                   replace the path (triggers a re-render)
 *   canPick(index, path) -> bool    is this tile a legal next step?
 *   submit()                        the player pressed Enter / SPELL
 *   clear()                         the player pressed Escape
 *   active() -> bool                is a round in progress right now?
 */
export function bindInput(grid, hooks) {
  let dragging = false;

  function tileIndex(event) {
    const tile = event.target.closest('[data-index]');
    return tile ? Number(tile.dataset.index) : -1;
  }

  function tryPick(index) {
    if (index < 0 || !hooks.active()) return;
    const path = hooks.getPath();
    if (path.includes(index)) return; // a path never revisits a tile
    if (path.length > 0 && !neighbours(path[path.length - 1]).includes(index)) return;
    if (!hooks.canPick(index, path)) return;
    hooks.setPath([...path, index]);
  }

  function startPath(index) {
    if (index < 0 || !hooks.active()) return;
    const path = hooks.getPath();
    if (path.length > 0) {
      // Tapping a tile already on the path rewinds to it; tapping an
      // adjacent tile extends the path — so tap-tap builds a word just
      // as dragging does.
      if (path.includes(index)) {
        hooks.setPath(path.slice(0, path.indexOf(index) + 1));
        dragging = true;
        return;
      }
      const last = path[path.length - 1];
      if (neighbours(last).includes(index) && hooks.canPick(index, path)) {
        hooks.setPath([...path, index]);
        dragging = true;
        return;
      }
    }
    hooks.setPath([index]);
    dragging = true;
  }

  grid.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    startPath(tileIndex(event));
  });
  grid.addEventListener('pointerover', (event) => {
    if (dragging) tryPick(tileIndex(event));
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  // Keyboard play: type a letter to take a matching adjacent tile,
  // Enter to spell the word, Backspace to unpick the last tile,
  // Escape to clear the path.
  window.addEventListener('keydown', (event) => {
    if (!hooks.active()) return;
    const key = event.key;
    if (key === 'Enter') {
      event.preventDefault();
      hooks.submit();
    } else if (key === 'Escape') {
      event.preventDefault();
      hooks.clear();
    } else if (key === 'Backspace') {
      event.preventDefault();
      const path = hooks.getPath();
      if (path.length > 0) hooks.setPath(path.slice(0, -1));
    } else if (/^[a-zA-Z]$/.test(key)) {
      event.preventDefault();
      const letter = key.toUpperCase();
      const path = hooks.getPath();
      const last = path.length === 0 ? -1 : path[path.length - 1];
      const candidates = (last === -1
        ? [...Array(CELL_COUNT).keys()]
        : neighbours(last)
      ).filter((i) => !path.includes(i));
      // The keyboard takes the first matching tile; the game judges the
      // word itself when the player spells it.
      const letters = hooks.getLetters();
      const match = candidates.find((i) => letters[i] === letter);
      if (match !== undefined && hooks.canPick(match, path)) {
        hooks.setPath([...path, match]);
      }
    }
  });
}
