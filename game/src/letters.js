// The cut-out letters themselves: what each one is worth, how the tray gets shuffled,
// and the mismatched magazine looks that make a word read as a ransom note.
//
// A tile's point value is printed on its corner, so the price of every word is visible
// before it is spelled: common letters are cheap, rare letters are dear, and the dear
// ones are exactly the ones a later note may beg for.

/** Point value of every letter, common 1 up to the rare Q and Z at 10. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** The value printed on one letter's tile. */
export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 1;
}

/** The value of a whole word: the sum of its letters, which is what delivering it pays. */
export function wordValue(word) {
  let total = 0;
  for (const letter of word) total += letterValue(letter);
  return total;
}

/**
 * A small seeded random generator (mulberry32): the same seed always lays out the same
 * tray, so a game — and every screenshot of it — can be replayed exactly.
 */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffled copy of `items`, dealt by `rng`; the tray is dealt once, at the game's start. */
export function shuffled(items, rng) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const held = out[i];
    out[i] = out[j];
    out[j] = held;
  }
  return out;
}

/**
 * The magazine looks a tile can be cut from: a font stack, a paper colour and an ink
 * colour. Only generic font families are named, so the page never fetches a font and
 * still looks cut-up on any machine; size, case and tilt vary per tile on top of these.
 */
export const TILE_LOOKS = [
  { font: "Georgia, 'Times New Roman', serif", paper: '#f7f2df', ink: '#20242c', bold: true, italic: false },
  { font: "'Arial Black', 'Liberation Sans', sans-serif", paper: '#ffd94d', ink: '#1d1d1d', bold: true, italic: false },
  { font: "'Courier New', 'Liberation Mono', monospace", paper: '#ffffff', ink: '#b3202c', bold: true, italic: false },
  { font: "Impact, 'Arial Narrow Bold', sans-serif", paper: '#20242c', ink: '#f5f0e1', bold: false, italic: false },
  { font: "'Comic Sans MS', 'Comic Neue', cursive", paper: '#bfe3ff', ink: '#173a5e', bold: true, italic: false },
  { font: "'Palatino Linotype', 'Book Antiqua', Georgia, serif", paper: '#ffe9ec', ink: '#6e1423', bold: false, italic: true },
  { font: "Verdana, 'Liberation Sans', sans-serif", paper: '#d9f2c2', ink: '#24471c', bold: true, italic: false },
  { font: "'Trebuchet MS', 'Liberation Sans', sans-serif", paper: '#2e5e8c', ink: '#ffffff', bold: true, italic: false },
  { font: "'Lucida Console', Monaco, monospace", paper: '#f3d9a4', ink: '#4a2f10', bold: true, italic: false },
  { font: "Georgia, 'Times New Roman', serif", paper: '#e3dcf7', ink: '#3d2b63', bold: false, italic: false },
  { font: "'Arial Black', 'Liberation Sans', sans-serif", paper: '#ff5da2', ink: '#2b0a1a', bold: true, italic: false },
  { font: "Impact, 'Arial Narrow Bold', sans-serif", paper: '#141414', ink: '#ffd94d', bold: false, italic: false },
];

/** The inline style of one tile: its look, a tilt of a few degrees, a touch of size jitter. */
export function tileStyle(tile) {
  const look = TILE_LOOKS[tile.look % TILE_LOOKS.length];
  return {
    fontFamily: look.font,
    background: look.paper,
    color: look.ink,
    fontWeight: look.bold ? 'bold' : 'normal',
    fontStyle: look.italic ? 'italic' : 'normal',
    transform: `rotate(${tile.tilt.toFixed(1)}deg)`,
  };
}
