// The five ransom notes, and the one tray of cut-out letters they are all spelled from.
//
// Every note's clue fits TWO words. The words differ in the letters they eat and the
// points they pay, and the tray holds barely enough for one careful path through all
// five notes: spend a letter on an early note and a later note may find its tray short.
// That is the whole game — spelling under scarcity.

/**
 * The notes, in order. `clue` is read aloud on the note (the trailing blank is where the
 * word goes); `options` are the two words that fit it, cheapest plan first.
 */
export const NOTES = [
  {
    clue: 'Leave the money where the river splits, tucked inside a',
    options: ['BANK', 'VAULT'],
  },
  {
    clue: 'No names, no faces, no prints. Whatever you do, wear a',
    options: ['MASK', 'HOOD'],
  },
  {
    clue: 'The drop happens on the dot, while the whole town sleeps, at',
    options: ['NOON', 'DUSK'],
  },
  {
    clue: 'Carry it in something with a lock and a handle — carry it in a',
    options: ['CASE', 'CHEST'],
  },
  {
    clue: 'And sign the note with no name at all. Sign it only as a',
    options: ['GHOST', 'SHADOW'],
  },
];

/**
 * How many of each letter the tray is cut with, for the whole game. The counts are tuned
 * so more than one path through the five notes can win, but a greedy path — always the
 * dearest word, or letters spent without a thought for the next note — runs dry before
 * the last note. The decoy letters (a V, an L, an M, a W, a spare N) are the ones the
 * road not taken would have needed.
 */
export const TRAY_COUNTS = {
  A: 2, B: 1, C: 1, D: 2, E: 1, G: 1, H: 2, K: 2, L: 1, M: 1,
  N: 2, O: 3, S: 3, T: 2, U: 2, V: 1, W: 1,
};

/** The tray as a flat list of letters, before the game's seeded shuffle lays it out. */
export function buildTrayLetters() {
  const letters = [];
  for (const letter of Object.keys(TRAY_COUNTS)) {
    for (let i = 0; i < TRAY_COUNTS[letter]; i += 1) letters.push(letter);
  }
  return letters;
}

/** How many tiles the whole game starts with (28): the number the tray label counts down. */
export const TRAY_SIZE = buildTrayLetters().length;
