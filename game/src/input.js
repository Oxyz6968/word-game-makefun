// Mouse and keyboard input: clicks on anything the renderer marked with a data-action,
// and the keys the how-to-play promises — a letter pastes it, backspace peels one back,
// Enter does the screen's main action, Escape peels everything off. This file only
// translates events into the handler calls main.js gave it; the rules live in game.js.

/**
 * Wire the controls. `handlers` is { action(name, dataset), letter(ch), backspace(),
 * enter(), escape() }. A key pressed while a button holds focus is left to that button's
 * own click, so Enter never fires an action twice.
 */
export function attachInput(handlers) {
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (target === null) return;
    handlers.action(target.dataset.action, target.dataset);
    if (target instanceof HTMLElement) target.blur();
  });
  document.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLElement && event.target.closest('button') !== null) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      handlers.enter();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      handlers.backspace();
    } else if (event.key === 'Escape') {
      handlers.escape();
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      handlers.letter(event.key.toUpperCase());
    }
  });
}
