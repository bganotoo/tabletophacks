/** Qwixx Score Sheet: thin DOM wiring over qwixx.js, where the tested rules live.
 *  A lone player gets just their board. With more, a narrow screen shows one
 *  board at a time behind tabs, and a wide one shows them side by side. */

import {
  COLORS, MARKS_TO_LOCK, MAX_PENALTIES, NUMBERS, addBoard, blocked, createGame, hasLock, isLocked, isMarked,
  isStarted, isValidGame, lastNumber, lockHolder, newGame, outcome, points, removeBoard, renameBoard, score,
  setEnded, standings, toggleClosed, toggleMark, togglePenalty,
} from './qwixx.js';
import { el, clearNode, toast, uid, confirmDialog } from '../../tools/shared/ui.js';
import { createStore } from '../../tools/shared/store.js';
import { gameSlot } from '../../tools/shared/gameslot.js';

const store = createStore(undefined, { onError: (e) => toast(e.message) });
const KEY = 'qwixx';
const UNDO_MAX = 50;

const byId = (id) => document.getElementById(id);
const tabs = byId('tabs');
const boards = byId('boards');
const result = byId('result');
const undoBtn = byId('undo-btn');
const endBtn = byId('end-btn');
const newBtn = byId('new-btn');
const previousBtn = byId('previous-btn');
const statusLine = byId('status');

const NAMES = { red: 'Red', yellow: 'Yellow', green: 'Green', blue: 'Blue' };
const REASONS = { locks: 'Two rows are locked.', penalties: 'Someone took a fourth penalty.', called: 'You ended the game.' };

const slot = gameSlot(store, KEY, {
  isValid: isValidGame, isStarted, create: () => addBoard(createGame(), { id: uid() }), renew: newGame,
});
let state = slot.opening;
let active = state.boards[0].id;
const undo = [];

const minus = (n) => String(n).replace('-', '−');

function save(next) {
  state = next;
  slot.save(state);
}

/** @param {object} next @param {string} [message] for screen readers */
function commit(next, message = '') {
  if (next === state) return;
  const wasOver = outcome(state);
  undo.push(state);
  if (undo.length > UNDO_MAX) undo.shift();
  save(next);
  render();
  const over = outcome(state);
  statusLine.textContent = message;
  // The result can be below the fold on a phone.
  if (over && !wasOver) toast(`Game over. ${REASONS[over]} Scores are below the board.`);
}

// --- a board ---------------------------------------------------------------

function cellLabel(color, n, marked, why) {
  if (marked) return `${NAMES[color]} ${n}`;
  const note = { skipped: ', passed', locked: ', row locked', 'too-few': `, needs ${MARKS_TO_LOCK} marks first` }[why] ?? '';
  return `${NAMES[color]} ${n}${note}`;
}

function tapNumber(id, color, n) {
  if (blocked(state, id, color, n) === 'too-few') {
    toast(`Mark ${MARKS_TO_LOCK} ${color} numbers before the ${n}.`);
    return;
  }
  const next = toggleMark(state, id, color, n);
  const board = next.boards.find((b) => b.id === id);
  const lock = hasLock(board, color) ? ` ${NAMES[color]} row locked.` : '';
  commit(next, `${NAMES[color]} ${n} ${isMarked(board, color, n) ? 'marked' : 'unmarked'}.${lock}`);
}

function numberCell(board, color, n) {
  const marked = isMarked(board, color, n);
  const why = blocked(state, board.id, color, n);
  return el('button', {
    class: `qx-cell${marked ? ' qx-marked' : why ? ` qx-${why}` : ''}`,
    type: 'button',
    'data-key': `${board.id}:${color}:${n}`,
    'aria-label': cellLabel(color, n, marked, why),
    'aria-pressed': String(marked),
    'aria-disabled': why === 'too-few' ? 'true' : null,
    disabled: Boolean(why) && why !== 'too-few',
    onclick: () => tapNumber(board.id, color, n),
  }, String(n));
}

function padlock(shut) {
  const span = el('span', { class: 'qx-padlock', 'aria-hidden': 'true' });
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
    <rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor"/><path d="${shut ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V7a4 4 0 0 1 7.5-2'}"/></svg>`;
  return span;
}

function lockCell(board, color) {
  const mine = hasLock(board, color);
  const holder = lockHolder(state, color);
  const locked = isLocked(state, color);
  const label = mine ? `${NAMES[color]} lock, marked`
    : holder ? `${NAMES[color]} row locked by ${holder.name}`
      : locked ? `${NAMES[color]} row locked by another player`
        : `Lock ${color} row for another player`;
  return el('button', {
    class: `qx-cell qx-lock${mine ? ' qx-marked' : locked ? ' qx-shut' : ''}`,
    type: 'button',
    'data-key': `${board.id}:${color}:lock`,
    'aria-label': label,
    'aria-pressed': String(locked),
    title: label,
    disabled: Boolean(holder),
    onclick: () => commit(toggleClosed(state, color), `${NAMES[color]} row ${locked ? 'reopened' : 'locked'}.`),
  }, padlock(locked));
}

function penaltyRow(board) {
  return el('div', { class: 'qx-penalties', role: 'group', 'aria-label': 'Penalties' },
    el('span', { class: 'qx-penalty-label' }, 'Penalties', el('small', {}, '−5 each')),
    ...Array.from({ length: MAX_PENALTIES }, (_, i) => el('button', {
      class: `qx-cell qx-penalty${i < board.penalties ? ' qx-marked' : ''}`,
      type: 'button',
      'data-key': `${board.id}:penalty:${i}`,
      'aria-label': `Penalty ${i + 1}`,
      'aria-pressed': String(i < board.penalties),
      onclick: () => {
        const next = togglePenalty(state, board.id, i);
        const count = next.boards.find((b) => b.id === board.id).penalties;
        commit(next, `${count} ${count === 1 ? 'penalty' : 'penalties'}.`);
      },
    })));
}

function scoreStrip(board) {
  const s = score(board);
  const part = (key, label) => el('div', { class: `qx-part qx-part-${key}` }, el('dt', {}, label), el('dd', {}, minus(s[key])));
  return el('dl', { class: 'qx-score' },
    ...COLORS.map((c) => part(c, NAMES[c])), part('penalties', 'Penalty'), part('total', 'Total'));
}

function boardHeader(board) {
  const input = el('input', {
    type: 'text', class: 'qx-name', value: board.name, 'aria-label': 'Player name', autocomplete: 'off',
    spellcheck: 'false', 'data-key': `${board.id}:name`,
  });
  // The click that ends an edit is often on another button, so redraw only
  // the tabs: rebuilding the boards here would swallow it.
  input.addEventListener('change', () => {
    const next = renameBoard(state, board.id, input.value);
    if (next !== state) {
      undo.push(state);
      save(next);
      renderTabs();
      renderResult();
      undoBtn.disabled = false;
    }
    input.value = state.boards.find((b) => b.id === board.id).name;
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  return el('div', { class: 'qx-board-head' }, input,
    el('button', {
      class: 'btn btn-small btn-danger', type: 'button', 'aria-label': `Remove ${board.name}`, onclick: () => remove(board.id),
    }, 'Remove'));
}

function boardNode(board) {
  const node = el('section', {
    class: `qx-board${board.id === active ? ' qx-active' : ''}`, 'aria-label': board.name,
  });
  if (state.boards.length > 1) node.append(boardHeader(board));
  for (const color of COLORS) {
    node.append(el('div', {
      class: `qx-row qx-${color}${isLocked(state, color) ? ' qx-row-locked' : ''}`, role: 'group', 'aria-label': `${NAMES[color]} row`,
    }, ...NUMBERS[color].map((n) => numberCell(board, color, n)), lockCell(board, color)));
  }
  node.append(penaltyRow(board), scoreStrip(board));
  return node;
}

// --- page ------------------------------------------------------------------

function renderTabs() {
  clearNode(tabs);
  if (state.boards.length < 2) return;
  for (const board of state.boards) {
    tabs.append(el('button', {
      class: 'btn qx-tab', type: 'button', 'data-key': `${board.id}:tab`, 'aria-pressed': String(board.id === active),
      onclick: () => { active = board.id; render(); },
    }, el('span', { class: 'qx-tab-name' }, board.name), el('span', { class: 'qx-tab-score' }, minus(score(board).total))));
  }
}

function renderResult() {
  clearNode(result);
  const over = outcome(state);
  if (!over) return;
  const rows = standings(state);
  const winners = rows.filter((r) => r.place === 1).map((r) => r.board.name);
  const headline = rows.length === 1 ? `Final score: ${minus(rows[0].score.total)}`
    : winners.length === 1 ? `${winners[0]} wins`
      : `Tie: ${winners.join(', ')}`;
  result.append(el('p', { class: 'qx-over' }, `Game over. ${REASONS[over]}`), el('h2', { id: 'result-heading' }, headline));
  if (rows.length > 1) {
    result.append(el('ol', { class: 'qx-standings' }, ...rows.map((r) => el('li', {},
      el('span', { class: 'qx-place' }, String(r.place)), el('span', { class: 'qx-who' }, r.board.name),
      el('strong', {}, minus(r.score.total))))));
  }
  if (over === 'called') {
    result.append(el('button', {
      class: 'btn', type: 'button', onclick: () => { commit(setEnded(state, false), 'Game resumed.'); endBtn.focus(); },
    }, 'Keep playing'));
  }
}

function render() {
  const focused = document.activeElement?.dataset?.key;
  if (!state.boards.some((b) => b.id === active)) active = state.boards[0].id;
  renderTabs();
  boards.classList.toggle('qx-many', state.boards.length > 1);
  clearNode(boards).append(...state.boards.map(boardNode));
  renderResult();
  undoBtn.disabled = !undo.length;
  endBtn.disabled = !isStarted(state) || Boolean(outcome(state));
  newBtn.disabled = !isStarted(state);
  previousBtn.hidden = !slot.previous(state);
  if (focused) document.querySelector(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
}

async function remove(id) {
  const { name } = state.boards.find((b) => b.id === id);
  if (await confirmDialog(`Remove ${name}?`, { confirmText: 'Remove', danger: true })) {
    commit(removeBoard(state, id), `${name} removed.`);
  }
}

byId('add-btn').addEventListener('click', () => {
  const id = uid();
  active = id;
  commit(addBoard(state, { id }), 'Board added.');
  const input = document.querySelector(`[data-key="${id}:name"]`);
  input.focus();
  input.select();
});

undoBtn.addEventListener('click', () => {
  save(undo.pop());
  render();
  statusLine.textContent = 'Undone.';
});

endBtn.addEventListener('click', () => {
  commit(setEnded(state, true));
  result.focus({ preventScroll: true });
  result.scrollIntoView({ block: 'nearest' });
});

previousBtn.addEventListener('click', () => {
  save(slot.reload());
  undo.length = 0;
  active = state.boards[0].id;
  render();
  statusLine.textContent = 'Previous game reloaded.';
});

newBtn.addEventListener('click', async () => {
  // A finished game has nothing left to lose, and Undo still brings it back.
  if (outcome(state) || await confirmDialog('Start a new game? Every board is cleared.', { confirmText: 'New game', danger: true })) {
    commit(slot.renew(state), 'New game.');
  }
});

for (const [label, value] of [['Marks', (n) => n], ['Points', points]]) {
  byId('points').append(el('tr', {}, el('th', { scope: 'row' }, label),
    ...Array.from({ length: 12 }, (_, i) => el('td', {}, String(value(i + 1))))));
}

render();
