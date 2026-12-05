// The rules of RANSOM NOTE as a state machine with no DOM in it, so the whole game can
// be played start to finish by a test script as well as by the page.
//
// One tray of letter tiles serves all five notes. A tile is placed on the note being
// written, and delivering the note spends its tiles for good: they never come back.
// Each note fits two words; the player picks one, spells it from what the tray still
// holds, and is paid the word's letter values. If a note arrives that the tray can no
// longer spell either way, the trail has gone cold and the game is lost. Letters left
// unspent at the end pay a getaway bonus.

import { makeRng, shuffled, wordValue, TILE_LOOKS } from './letters.js';
import { NOTES, buildTrayLetters } from './notes.js';

export const PHASE_START = 'start';
export const PHASE_PLAY = 'play';
export const PHASE_DELIVERED = 'delivered';
export const PHASE_WON = 'won';
export const PHASE_LOST = 'lost';

/** Points each unspent tile pays at the end of a won game. */
export const GETAWAY_BONUS_PER_TILE = 2;

/**
 * A fresh game: the tray is cut and shuffled by `seed`, every tile with its own magazine
 * look and tilt. Nothing is spent, no note is open, the phase is the start screen.
 */
export function createGame(seed) {
  const rng = makeRng(seed);
  const tiles = shuffled(buildTrayLetters(), rng).map((letter, index) => ({
    id: index,
    letter,
    look: Math.floor(rng() * TILE_LOOKS.length),
    tilt: rng() * 10 - 5,
    spent: false,
    placed: false,
  }));
  return {
    seed,
    tiles,
    round: 0,
    score: 0,
    bonus: 0,
    phase: PHASE_START,
    chosen: null,
    placed: [],
    message: '',
    messageKind: '',
    shake: false,
    lastWord: '',
    lastGain: 0,
    lastTiles: [],
    deliveredWords: [],
    lostNote: null,
  };
}

/** The note currently being written. */
export function currentNote(state) {
  return NOTES[state.round];
}

/** Tiles the tray still holds: neither spent on an earlier note nor placed on this one. */
export function freeTiles(state) {
  return state.tiles.filter((tile) => !tile.spent && !tile.placed);
}

/** How many tiles are still unspent, placed ones included: the count the tray counts down. */
export function lettersLeft(state) {
  return state.tiles.filter((tile) => !tile.spent).length;
}

/** Letter counts of everything the tray can still offer (placed tiles count: they can be peeled back). */
function unspentCounts(state) {
  const counts = {};
  for (const tile of state.tiles) {
    if (!tile.spent) counts[tile.letter] = (counts[tile.letter] ?? 0) + 1;
  }
  return counts;
}

/** The letters `word` needs that the tray no longer holds, in order, repeats included. */
export function missingLetters(state, word) {
  const counts = unspentCounts(state);
  const missing = [];
  for (const letter of word) {
    if ((counts[letter] ?? 0) > 0) counts[letter] -= 1;
    else missing.push(letter);
  }
  return missing;
}

/** Whether the tray can still spell `word` at all. */
export function canSpell(state, word) {
  return missingLetters(state, word).length === 0;
}

/** Open the first note. */
export function startGame(state) {
  state.phase = PHASE_PLAY;
  state.message = 'Pick the word this note should say, then paste its letters from the tray.';
  state.messageKind = '';
  return state;
}

/**
 * Pick which of the note's two words to spell. Any tiles already pasted slide back to
 * the tray first: changing your mind costs nothing, only delivering spends letters.
 */
export function chooseOption(state, optionIndex) {
  if (state.phase !== PHASE_PLAY) return state;
  clearPlaced(state);
  state.chosen = optionIndex;
  const word = currentNote(state).options[optionIndex];
  state.message = canSpell(state, word)
    ? `Spelling ${word}: click its letters in the tray, or type them.`
    : `${word} cannot be spelled — the tray is short of ${missingLetters(state, word).join(', ')}.`;
  state.messageKind = canSpell(state, word) ? '' : 'bad';
  return state;
}

/** The word the player has picked for this note, or null before they pick. */
export function chosenWord(state) {
  return state.chosen === null ? null : currentNote(state).options[state.chosen];
}

/** Paste one tile onto the note. Refused when no word is picked or the note is full. */
export function placeTile(state, tileId) {
  if (state.phase !== PHASE_PLAY || state.chosen === null) return false;
  const word = chosenWord(state);
  if (state.placed.length >= word.length) return false;
  const tile = state.tiles[tileId];
  if (tile === undefined || tile.spent || tile.placed) return false;
  tile.placed = true;
  state.placed.push(tileId);
  return true;
}

/** Paste the first free tile showing `letter` — the keyboard's way of placing. */
export function placeLetter(state, letter) {
  const tile = freeTiles(state).find((candidate) => candidate.letter === letter.toUpperCase());
  return tile === undefined ? false : placeTile(state, tile.id);
}

/** Peel one pasted tile back to the tray. */
export function unplaceTile(state, tileId) {
  const at = state.placed.indexOf(tileId);
  if (at === -1) return false;
  state.placed.splice(at, 1);
  state.tiles[tileId].placed = false;
  return true;
}

/** Peel the last pasted tile back — the backspace key's job. */
export function unplaceLast(state) {
  if (state.placed.length === 0) return false;
  return unplaceTile(state, state.placed[state.placed.length - 1]);
}

/** Peel every pasted tile back to the tray. */
export function clearPlaced(state) {
  for (const tileId of state.placed) state.tiles[tileId].placed = false;
  state.placed = [];
  return state;
}

/** The word currently pasted on the note, letter by letter. */
export function placedWord(state) {
  return state.placed.map((tileId) => state.tiles[tileId].letter).join('');
}

/**
 * Deliver the note. The pasted word must be the picked word exactly: then its tiles are
 * spent for good, its letter values are paid, and the game moves to the delivered stamp
 * (or, after the last note, to the getaway, with the bonus for letters left unspent).
 * Anything else is refused with the reason on the message line; a wrong word keeps its
 * tiles pasted so the player can peel and fix it.
 */
export function deliver(state) {
  if (state.phase !== PHASE_PLAY || state.chosen === null) return false;
  const word = chosenWord(state);
  const pasted = placedWord(state);
  if (pasted.length < word.length) {
    state.message = `The note is unfinished — ${word.length - pasted.length} more letter${word.length - pasted.length === 1 ? '' : 's'} to paste.`;
    state.messageKind = 'bad';
    state.shake = true;
    return false;
  }
  if (pasted !== word) {
    state.message = `That spells ${pasted} — this note has to say ${word}. Peel the wrong letters off and try again.`;
    state.messageKind = 'bad';
    state.shake = true;
    return false;
  }
  state.lastTiles = state.placed.slice();
  for (const tileId of state.placed) {
    state.tiles[tileId].spent = true;
    state.tiles[tileId].placed = false;
  }
  state.placed = [];
  state.lastWord = word;
  state.lastGain = wordValue(word);
  state.score += state.lastGain;
  state.deliveredWords.push(word);
  if (state.round === NOTES.length - 1) {
    state.bonus = lettersLeft(state) * GETAWAY_BONUS_PER_TILE;
    state.phase = PHASE_WON;
    state.message = '';
  } else {
    state.phase = PHASE_DELIVERED;
    state.message = `${word} is out. ${lettersLeft(state)} letters left in the tray for ${NOTES.length - state.round - 1} more note${NOTES.length - state.round - 1 === 1 ? '' : 's'}.`;
    state.messageKind = 'good';
  }
  return true;
}

/**
 * Move to the next note after a delivery. This is where the trail can go cold: if the
 * fresh note fits neither of its words with what the tray still holds, the game is lost
 * and `lostNote` remembers the note and the letters it died wanting.
 */
export function nextRound(state) {
  if (state.phase !== PHASE_DELIVERED) return state;
  state.round += 1;
  state.chosen = null;
  state.placed = [];
  state.lastWord = '';
  state.lastGain = 0;
  state.lastTiles = [];
  const note = currentNote(state);
  const spellable = note.options.some((word) => canSpell(state, word));
  if (!spellable) {
    state.phase = PHASE_LOST;
    state.lostNote = {
      round: state.round,
      options: note.options,
      missing: note.options.map((word) => missingLetters(state, word)),
    };
    state.message = '';
  } else {
    state.phase = PHASE_PLAY;
    state.message = 'Pick the word this note should say, then paste its letters from the tray.';
    state.messageKind = '';
  }
  return state;
}

/** The final score of a won game: the notes' pay plus the getaway bonus. */
export function finalScore(state) {
  return state.score + state.bonus;
}

/**
 * The getaway bonus riding on the tray right now: every tile still unspent, priced at
 * the bonus rate. It shrinks with every letter spent, which is the stake the player is
 * really playing for on each note — the HUD and the tray meter both show it live.
 */
export function getawayBonusAtStake(state) {
  return lettersLeft(state) * GETAWAY_BONUS_PER_TILE;
}

/**
 * The letters of `word` (each once, in the word's own order) that at least one later
 * note could ask for: spelling this word spends letters the rest of the game may beg
 * for, and this is the list that proves it.
 */
export function lettersLaterNotesNeed(state, word) {
  const later = new Set();
  for (let round = state.round + 1; round < NOTES.length; round += 1) {
    for (const option of NOTES[round].options) {
      for (const letter of option) later.add(letter);
    }
  }
  return [...new Set(word)].filter((letter) => later.has(letter));
}
