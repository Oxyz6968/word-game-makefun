// Boot: build the game, draw it, and connect the controls. Every action a player can
// take lands here as a call into game.js, after which the page is drawn again from the
// new state — the renderer never keeps a second copy of anything.
//
// ?seed=N fixes the tray's shuffle. ?shot=start|play|delivered|end (with &seed=N) stages
// that screenshot scene instead of a fresh game and sets window.__shotReady once it has
// been painted.

import {
  createGame, startGame, chooseOption, placeTile, placeLetter, unplaceTile,
  unplaceLast, clearPlaced, deliver, nextRound,
  PHASE_START, PHASE_PLAY, PHASE_DELIVERED,
} from './game.js';
import { renderApp } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = params.has('seed') ? Number(params.get('seed')) : null;

let state = shotName !== null
  ? stageShot(shotName, seed ?? 1)
  : createGame(seed ?? (Date.now() % 2147483647));

const root = document.getElementById('app');

/** Draw the game as it now stands. */
function rerender() {
  renderApp(root, state);
}

/** A fresh tray and the first note: the restart every end screen offers. */
function restart() {
  state = createGame((Math.random() * 2147483647) | 0);
  startGame(state);
  rerender();
}

/** Run one named control action (a button, a tile, an option chip) against the game. */
function doAction(name, data) {
  if (name !== 'deliver') state.shake = false;
  switch (name) {
    case 'start': startGame(state); break;
    case 'restart': restart(); return;
    case 'option': chooseOption(state, Number(data.option)); break;
    case 'place': placeTile(state, Number(data.tile)); break;
    case 'unplace': unplaceTile(state, Number(data.tile)); break;
    case 'clear': clearPlaced(state); break;
    case 'next': nextRound(state); break;
    case 'deliver':
      if (!deliver(state)) {
        rerender();
        setTimeout(() => { state.shake = false; rerender(); }, 450);
        return;
      }
      break;
    default: return;
  }
  rerender();
}

/** Enter: the one main action of whichever screen is showing. */
function doEnter() {
  if (state.phase === PHASE_START) doAction('start');
  else if (state.phase === PHASE_PLAY) doAction('deliver');
  else if (state.phase === PHASE_DELIVERED) doAction('next');
  else doAction('restart');
}

attachInput({
  action: doAction,
  letter: (letter) => { if (placeLetter(state, letter)) rerender(); },
  backspace: () => { if (unplaceLast(state)) rerender(); },
  enter: doEnter,
  escape: () => { clearPlaced(state); rerender(); },
});

rerender();
requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
