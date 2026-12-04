// The screenshot scenes behind ?shot=start|play|delivered|end (with &seed=N). Each one
// plays the real rules forward through game.js — the same calls a player's clicks make —
// so the frame is a true state of the game, and the same seed always gives the same
// frame: start is the how-to-play paper, play is note 2 half-pasted with note 1's letters
// already gone from the tray, delivered is the moment note 2 goes out under its stamp,
// and end is the getaway after the intended path BANK · HOOD · DUSK · CASE · GHOST.

import { createGame, startGame, chooseOption, placeLetter, deliver, nextRound, currentNote } from './game.js';

/** Pick `word` for the current note and paste all its letters, as a sure-handed player would. */
function spellWord(state, word) {
  chooseOption(state, currentNote(state).options.indexOf(word));
  for (const letter of word) placeLetter(state, letter);
}

/** Spell `word` and deliver its note. */
function deliverWord(state, word) {
  spellWord(state, word);
  deliver(state);
}

/** Set the game to the named scene and return its state (any other name is the start). */
export function stageShot(name, seed) {
  const state = createGame(seed);
  if (name !== 'play' && name !== 'delivered' && name !== 'end') return state;
  startGame(state);
  deliverWord(state, 'BANK');
  nextRound(state);
  if (name === 'play') {
    chooseOption(state, 1); // HOOD: the word this note is being spelled into
    placeLetter(state, 'H');
    placeLetter(state, 'O');
    state.message = 'Note 1 is out: BANK, +10 — and its B, A, N and K are gone for good.';
    state.messageKind = 'good';
    return state;
  }
  deliverWord(state, 'HOOD');
  if (name === 'delivered') return state;
  nextRound(state);
  deliverWord(state, 'DUSK');
  nextRound(state);
  deliverWord(state, 'CASE');
  nextRound(state);
  deliverWord(state, 'GHOST');
  return state;
}
