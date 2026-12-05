// Drawing the game: every screen is built from the state in game.js, with plain DOM, so
// what a screenshot shows is exactly what the rules produced. The look is the ransom
// note itself — each letter a cut-out tile with its own magazine font, paper and tilt,
// its point value printed in the corner, spent tiles greyed where they lie in the tray.

import { tileStyle, wordValue, TILE_LOOKS } from './letters.js';
import { NOTES, TRAY_SIZE } from './notes.js';
import {
  PHASE_START, PHASE_PLAY, PHASE_DELIVERED, PHASE_WON, PHASE_LOST,
  currentNote, chosenWord, canSpell, missingLetters, lettersLeft, finalScore,
  getawayBonusAtStake, lettersLaterNotesNeed,
} from './game.js';

/** A small element with a class and, when given, plain text. */
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** An element whose content is one of this file's own static, hand-written HTML strings. */
function rich(tag, cls, html) {
  const node = el(tag, cls);
  node.innerHTML = html;
  return node;
}

/** A decorative tile for a letter: a fixed look picked from the letter and its place. */
function fakeTile(letter, index) {
  return {
    letter,
    look: (letter.charCodeAt(0) + index * 3) % TILE_LOOKS.length,
    tilt: ((letter.charCodeAt(0) * 7 + index * 11) % 9) - 4,
  };
}

/** One cut-out tile element for `tile` (real or decorative), sized by `cls`. */
function tileEl(tile, cls, showValue = true) {
  const node = el('span', `tile ${cls}`);
  const style = tileStyle(tile);
  node.style.fontFamily = style.fontFamily;
  node.style.background = style.background;
  node.style.color = style.color;
  node.style.fontWeight = style.fontWeight;
  node.style.fontStyle = style.fontStyle;
  node.style.transform = style.transform;
  node.append(tile.letter);
  if (showValue) node.append(el('span', 'val', String(wordValue(tile.letter))));
  return node;
}

/** A word spelled in decorative mini tiles, as the option chips and demos show it. */
function wordTiles(word, cls) {
  const wrap = el('span');
  [...word].forEach((letter, index) => wrap.append(tileEl(fakeTile(letter, index), cls, cls !== 'tile--mini')));
  return wrap;
}

/** A headline in big cut-out tiles, the way the start and end screens announce themselves. */
function titleTiles(text, fontSize) {
  const row = el('div', 'title-row');
  [...text].forEach((letter, index) => {
    if (letter === ' ') {
      const gap = el('span');
      gap.style.display = 'inline-block';
      gap.style.width = '26px';
      row.append(gap);
      return;
    }
    const tile = tileEl(fakeTile(letter, index), 'tile--title');
    if (fontSize) tile.style.fontSize = fontSize;
    row.append(tile);
  });
  return row;
}

/** The strip over the paper during play: which note, the score, the letters remaining. */
function hudEl(state) {
  const hud = el('div', 'hud');
  hud.append(el('span', '', `NOTE ${state.round + 1} OF ${NOTES.length}`));
  const score = el('span');
  score.append('SCORE ', el('span', 'gold', String(state.score)));
  hud.append(score);
  const left = el('span');
  left.append('LETTERS LEFT ', el('span', lettersLeft(state) <= 8 ? 'red' : 'gold', String(lettersLeft(state))));
  hud.append(left);
  const bonus = el('span');
  bonus.append('GETAWAY BONUS ', el('span', 'gold', `+${getawayBonusAtStake(state)}`));
  hud.append(bonus);
  return hud;
}

/** The start screen: the name, the job, the controls and the twist, all on the paper. */
function startScreen() {
  const paper = el('div', 'paper');
  paper.append(titleTiles('RANSOM NOTE'));
  paper.append(el('p', 'tagline', 'THE WORD GAME OF SPELLING UNDER SCARCITY'));

  const howto = el('div', 'howto');
  const job = el('section');
  job.append(el('h2', '', '📌 THE JOB'));
  job.append(rich('p', '', 'Five <b>ransom notes</b> to deliver. Each note’s clue fits <b>two words</b> — pick the one your letters can afford, spell it, and the note is out.'));
  const play = el('section');
  play.append(el('h2', '', '✂️ HOW TO PLAY'));
  play.append(rich('p', '', '<b>Click a letter tile</b> — or type the letter — to paste it onto the note. Click a pasted tile (or press BACKSPACE) to peel it back. <b>ENTER</b> delivers the note.'));
  const twist = el('section');
  twist.append(el('h2', '', '🔥 THE TWIST'));
  twist.append(rich('p', '', 'Every tile is cut out <b>once</b>, and <b>one tray serves all five notes</b>. A letter you spend is <b>gone for good</b> — and letters left over pay +2 each at the end.'));
  howto.append(job, play, twist);
  paper.append(howto);

  const demo = el('div', 'demo-strip');
  demo.append(wordTiles('BANK', 'tile--mini'));
  demo.append(el('span', 'arrow', ' → delivered +10 → '));
  const spent = wordTiles('BANK', 'tile--mini');
  spent.querySelectorAll('.tile').forEach((tile) => tile.classList.add('tile--spent'));
  demo.append(spent);
  demo.append(el('div', 'demo-note', '…and those four letters are gone for the rest of the game.'));
  paper.append(demo);

  const row = el('div', 'btn-row');
  const start = el('button', 'btn', 'START CUTTING ✂');
  start.dataset.action = 'start';
  row.append(start);
  paper.append(row);
  paper.append(el('p', 'keys', 'ENTER starts · the whole game plays with mouse or keyboard · no letter is ever used twice'));
  return paper;
}

/** One option chip: the word in tiles, its price, and whether the tray can still spell it. */
function optionEl(state, note, index) {
  const word = note.options[index];
  const chip = el('div', 'option');
  chip.dataset.action = 'option';
  chip.dataset.option = String(index);
  if (state.chosen === index) chip.classList.add('option--picked');
  chip.append(wordTiles(word, 'tile--mini'));
  chip.append(el('span', 'pts', `= ${wordValue(word)} PTS`));
  if (state.phase === PHASE_DELIVERED) {
    // The note is already out: no spellability verdicts against the tray it just drained.
    if (state.chosen === index) chip.append(el('span', 'pick-hint', '✓ this is the word that went out'));
    return chip;
  }
  const spellable = canSpell(state, word);
  if (!spellable) chip.classList.add('option--blocked');
  if (!spellable) {
    chip.append(el('span', 'missing', `✕ the tray is short of: ${missingLetters(state, word).join(', ')}`));
  } else if (state.chosen === index) {
    chip.append(el('span', 'pick-hint', '✓ spelling this one — paste its letters below'));
  } else {
    chip.append(el('span', 'pick-hint', 'click to spell this one'));
  }
  return chip;
}

/**
 * The call, spelled out under the two options while the note is still open: what the
 * dearer word pays over the cheaper one, the letters that price is paid in, and which
 * of those letters the later notes will beg for. The game's whole decision, readable
 * in one glance — no hidden mechanics.
 */
function calloutEl(state) {
  const [first, second] = currentNote(state).options;
  const dearer = wordValue(first) >= wordValue(second) ? first : second;
  const cheaper = dearer === first ? second : first;
  const extra = wordValue(dearer) - wordValue(cheaper);
  const begged = lettersLaterNotesNeed(state, dearer);
  const beggedLine = begged.length > 0
    ? ` — and <b>${begged.join(', ')}</b> ${begged.length === 1 ? 'is a letter' : 'are letters'} the later notes will beg for`
    : '';
  return rich('p', 'callout',
    `⚖ <b>THE CALL</b> — <b>${dearer}</b> pays <b>${wordValue(dearer)} PTS</b>, ${cheaper} pays ${wordValue(cheaper)}. `
    + `The extra ${extra} ${extra === 1 ? 'point is' : 'points are'} paid in letters: ${dearer} eats <b>${[...dearer].join('·')}</b>${beggedLine}. `
    + 'Spent letters never come back.');
}

/** The slots the picked word is pasted into: filled tiles and empty underlines. */
function slotsEl(state) {
  const wrap = el('div', 'slots');
  if (state.phase === PHASE_DELIVERED) {
    for (const tileId of state.lastTiles) wrap.append(tileEl(state.tiles[tileId], 'tile--slot'));
    return wrap;
  }
  const word = chosenWord(state);
  if (word === null) {
    wrap.append(el('p', 'feedback', '☝ Pick one of the two words above — then its letters go here.'));
    return wrap;
  }
  for (let i = 0; i < word.length; i += 1) {
    const slot = el('div', 'slot');
    const tileId = state.placed[i];
    if (tileId === undefined) slot.classList.add('slot--empty');
    else {
      const tile = tileEl(state.tiles[tileId], 'tile--slot');
      tile.dataset.action = 'unplace';
      tile.dataset.tile = String(tileId);
      slot.append(tile);
    }
    wrap.append(slot);
  }
  return wrap;
}

/** The tray: every tile the game was cut with, spent ones greyed where they lie. */
function trayEl(state) {
  const wrap = el('div');
  const label = el('p', 'tray-label');
  label.append('YOUR TRAY — ONE TRAY FOR ALL FIVE NOTES · ', el('span', 'warn', 'EVERY LETTER IS SINGLE-USE'));
  wrap.append(label);
  const meter = el('div', 'meter');
  const track = el('div', 'meter-track');
  const fill = el('div', 'meter-fill');
  fill.style.width = `${Math.round((lettersLeft(state) / TRAY_SIZE) * 100)}%`;
  track.append(fill);
  meter.append(track);
  const caption = el('p', 'meter-cap');
  caption.append(
    `GETAWAY METER — ${lettersLeft(state)} OF ${TRAY_SIZE} LETTERS STILL UNSPENT · `,
    el('span', 'gold', `EVERY LETTER LEFT AT THE END PAYS +2 (WORTH +${getawayBonusAtStake(state)} NOW)`),
  );
  meter.append(caption);
  wrap.append(meter);
  const tray = el('div', 'tray');
  for (const tile of state.tiles) {
    const node = tileEl(tile, 'tile--tray');
    if (tile.spent) node.classList.add('tile--spent');
    else if (tile.placed) node.classList.add('tile--away');
    else {
      node.dataset.action = 'place';
      node.dataset.tile = String(tile.id);
    }
    tray.append(node);
  }
  wrap.append(tray);
  return wrap;
}

/** The note in progress (and, with the stamp and its button, the just-delivered note). */
function playScreen(state) {
  const frag = document.createDocumentFragment();
  frag.append(hudEl(state));
  const paper = el('div', 'paper');
  if (state.shake) paper.classList.add('shake');
  const note = currentNote(state);
  const deliveredLine = state.deliveredWords.length > 0 ? ` · DELIVERED: ${state.deliveredWords.join(' · ')}` : '';
  paper.append(el('p', 'note-no', `NOTE ${state.round + 1} OF ${NOTES.length}${deliveredLine}`));
  const word = chosenWord(state);
  const clue = el('p', 'clue');
  clue.append(`${note.clue} `, el('span', 'blank', word === null ? '________' : '_'.repeat(word.length)), '.');
  paper.append(clue);
  paper.append(el('p', 'could-say', 'THE NOTE COULD SAY — PICK ONE:'));
  const options = el('div', 'options');
  note.options.forEach((_, index) => options.append(optionEl(state, note, index)));
  paper.append(options);
  if (state.phase === PHASE_PLAY) paper.append(calloutEl(state));
  paper.append(slotsEl(state));
  paper.append(el('p', `feedback${state.messageKind ? ` feedback--${state.messageKind}` : ''}`, state.message));
  const row = el('div', 'btn-row');
  if (state.phase === PHASE_DELIVERED) {
    const next = el('button', 'btn', 'NEXT NOTE →');
    next.dataset.action = 'next';
    row.append(next);
    paper.append(el('div', 'stamp', `DELIVERED +${state.lastGain}`));
  } else {
    const deliverBtn = el('button', 'btn', 'DELIVER NOTE ➤');
    deliverBtn.dataset.action = 'deliver';
    const clearBtn = el('button', 'btn btn--quiet', 'PEEL ALL OFF');
    clearBtn.dataset.action = 'clear';
    row.append(deliverBtn, document.createTextNode('  '), clearBtn);
  }
  paper.append(row);
  paper.append(el('p', 'keys', 'type a letter to paste it · BACKSPACE peels one back · ENTER delivers · ESC peels all off'));
  paper.append(trayEl(state));
  frag.append(paper);
  return frag;
}

/** The getaway screen: every note out, the score counted line by line. */
function wonScreen(state) {
  const paper = el('div', 'paper');
  paper.append(titleTiles('CLEAN GETAWAY', '48px'));
  paper.append(el('p', 'end-words', 'All five notes delivered — and the tray never saw you coming.'));
  const table = el('div', 'score-table');
  for (const word of state.deliveredWords) {
    const row = el('div', 'row');
    const label = el('span', 'row-word');
    label.append(wordTiles(word, 'tile--mini'), document.createTextNode(' delivered'));
    row.append(label, el('span', '', `+${wordValue(word)}`));
    table.append(row);
  }
  const leftRow = el('div', 'row');
  leftRow.append(
    el('span', '', `Letters left unspent: ${lettersLeft(state)} × 2`),
    el('span', '', `+${state.bonus}`),
  );
  table.append(leftRow);
  const total = el('div', 'row total');
  total.append(el('span', '', 'TOTAL'), el('span', '', String(finalScore(state))));
  table.append(total);
  paper.append(table);
  const row = el('div', 'btn-row');
  const again = el('button', 'btn', 'CUT ANOTHER SET OF NOTES');
  again.dataset.action = 'restart';
  row.append(again);
  paper.append(row);
  return paper;
}

/** The cold-trail screen: which note could no longer be spelled, and what it died wanting. */
function lostScreen(state) {
  const paper = el('div', 'paper');
  paper.append(titleTiles('CAUGHT!', '52px'));
  paper.append(el('p', 'end-words', 'THE TRAIL WENT COLD'));
  const lost = state.lostNote;
  if (lost !== null) {
    const [first, second] = lost.options;
    const missing = [...new Set([...lost.missing[0], ...lost.missing[1]])].join(', ');
    paper.append(el('p', 'lost-why',
      `Note ${lost.round + 1} had to say ${first} or ${second}, but the tray had run out of ${missing}. `
      + 'The letters spent on the earlier notes were the very ones it needed.'));
  }
  const table = el('div', 'score-table');
  const row = el('div', 'row total');
  row.append(
    el('span', '', `Delivered ${state.deliveredWords.length} of ${NOTES.length} notes`),
    el('span', '', `${state.score} PTS`),
  );
  table.append(row);
  paper.append(table);
  const btnRow = el('div', 'btn-row');
  const again = el('button', 'btn', 'TRY AGAIN — FRESH TRAY');
  again.dataset.action = 'restart';
  btnRow.append(again);
  paper.append(btnRow);
  return paper;
}

/**
 * Draw the whole game into `root` from `state`, and mirror the message line into the
 * screen-reader status. A full redraw each time: the game is small, and a screenshot
 * always shows one whole, consistent state.
 */
export function renderApp(root, state) {
  root.replaceChildren();
  if (state.phase === PHASE_START) root.append(startScreen());
  else if (state.phase === PHASE_PLAY || state.phase === PHASE_DELIVERED) root.append(playScreen(state));
  else if (state.phase === PHASE_WON) root.append(wonScreen(state));
  else if (state.phase === PHASE_LOST) root.append(lostScreen(state));
  const status = document.getElementById('status');
  if (status !== null) {
    status.textContent = state.phase === PHASE_START
      ? 'Ransom Note. Five notes, one shared tray of single-use letters. Press Enter to start.'
      : state.message || `Note ${state.round + 1} of ${NOTES.length}. Score ${state.score}.`;
  }
}
