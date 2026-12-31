/** 20 Express Score Sheet: thin DOM wiring over twentyexpress.js, where the tested
 *  rules live. A lone player gets just their train; more get a tab each. */

import {
  CARS, TILES, WILD, addBoard, canDraw, carPosition, copiesLeft, createGame, drawTile, isFresh, isOver, isStarted, isValidGame,
  latestCar, newGame, pendingTile, placeTile, points, removeBoard, renameBoard, score, seriesOf, standings,
  tileAt, waiting,
} from './twentyexpress.js';
import { el, clearNode, toast, uid, confirmDialog } from '../../tools/shared/ui.js';
import { createStore } from '../../tools/shared/store.js';
import { gameSlot } from '../../tools/shared/gameslot.js';

const store = createStore(undefined, { onError: (e) => toast(e.message) });
const KEY = '20-express';
const UNDO_MAX = 100;

const byId = (id) => document.getElementById(id);
const tabs = byId('tabs');
const sheet = byId('board');
const result = byId('result');
const undoBtn = byId('undo-btn');
const newBtn = byId('new-btn');
const previousBtn = byId('previous-btn');
const statusLine = byId('status');

const slot = gameSlot(store, KEY, {
  isValid: isValidGame, isStarted, create: () => addBoard(createGame(), { id: uid() }), renew: newGame,
});
let state = slot.opening;
let active = state.boards[0].id;
const undo = [];

const board = (id) => state.boards.find((b) => b.id === id);
const spoken = (tile) => (tile === WILD ? 'Wild' : String(tile));
const pts = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;

function star() {
  const span = el('span', { class: 'tx-star', 'aria-hidden': 'true' });
  span.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.7l-6.4 3.6 1.6-7.1L1.8 9.4 9 8.6z"/></svg>';
  return span;
}
const face = (tile) => (tile === WILD ? star() : String(tile));

function save(next) {
  state = next;
  slot.save(state);
}

/** @param {object} next @param {string} [message] for screen readers */
function commit(next, message = '') {
  if (next === state) return;
  undo.push(state);
  if (undo.length > UNDO_MAX) undo.shift();
  save(next);
  render();
  statusLine.textContent = message;
}

// --- a train ---------------------------------------------------------------

function tapCar(id, car) {
  const next = placeTile(state, id, car);
  if (next === state) {
    toast(canDraw(state) ? 'Tap the number drawn first.' : promptText());
    return;
  }
  const after = next.boards.find((b) => b.id === id);
  const placed = after.cars[car] !== null;
  const total = isOver(next) ? ` ${pts(score(next, after))}.` : '';
  commit(next, `${spoken(placed ? tileAt(next, after, car) : pendingTile(next, after))} ${placed ? 'placed in' : 'taken from'} car ${car + 1}.${total}`);
}

function carNode(b, car, series, tint) {
  const tile = tileAt(state, b, car);
  const latest = car === latestCar(b);
  const open = tile === null && pendingTile(state, b) !== null;
  const { row, column, from, to } = carPosition(car);
  const band = series
    ? ` tx-tint-${tint % 2}${car === series.start ? ` tx-first-${from}` : ''}${car === series.end ? ` tx-last-${to}` : ''}` : '';
  const slot = el('div', {
    class: `tx-slot${car < CARS - 1 ? ` tx-to-${to}` : ''}${band}`, style: `grid-area: ${row} / ${column}`,
  },
    el('button', {
      class: `tx-car${tile === null ? '' : ' tx-filled'}${open ? ' tx-open' : ''}${latest ? ' tx-latest' : ''}`,
      type: 'button',
      'data-key': `${b.id}:car:${car}`,
      'aria-label': `Car ${car + 1}, ${tile === null ? 'empty' : spoken(tile)}${latest ? ', tap to take back' : ''}`,
      disabled: isOver(state) ? !latest : tile !== null && !latest,
      onclick: () => tapCar(b.id, car),
    }, tile === null ? '' : face(tile)));
  if (series && car === series.end) slot.append(el('span', { class: 'tx-pts', 'aria-hidden': 'true' }, `+${series.points}`));
  return slot;
}

const LOCO = '<svg viewBox="0 0 48 30" fill="currentColor"><path d="M2 3h15v4h-2v6h12V6h-2V2h9v4h-2v7h6a6 6 0 0 1 6 6v3h2l1 3H2z"/><circle cx="10" cy="25.5" r="4"/><circle cx="23" cy="25.5" r="4"/><circle cx="35" cy="25.5" r="4"/></svg>';

function engine() {
  const span = el('span', { class: 'tx-loco', 'aria-hidden': 'true' });
  span.innerHTML = LOCO;
  return span;
}

function summary(b, scoring) {
  const total = scoring.reduce((sum, s) => sum + s.points, 0);
  const sum = scoring.length > 1 ? `${scoring.map((s) => s.points).join(' + ')} =` : '';
  return el('p', { class: 'tx-summary' }, el('span', { class: 'tx-sum' }, sum),
    el('strong', {}, String(total)), el('span', {}, total === 1 ? 'point' : 'points'));
}

function boardHeader(b) {
  const input = el('input', {
    type: 'text', class: 'tx-name', value: b.name, 'aria-label': 'Player name', autocomplete: 'off',
    spellcheck: 'false', 'data-key': `${b.id}:name`,
  });
  // The click that ends an edit is often on another button, so redraw only
  // the tabs: rebuilding the board here would swallow it.
  input.addEventListener('change', () => {
    const next = renameBoard(state, b.id, input.value);
    if (next !== state) {
      undo.push(state);
      save(next);
      renderTabs();
      renderResult();
      undoBtn.disabled = false;
    }
    input.value = board(b.id).name;
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  return el('div', { class: 'tx-board-head' }, input,
    el('button', {
      class: 'btn btn-small btn-danger', type: 'button', 'aria-label': `Remove ${b.name}`, onclick: () => remove(b.id),
    }, 'Remove'));
}

function renderBoard() {
  const b = board(active);
  // Nothing is scored or marked until every car is full.
  const over = isOver(state);
  const scoring = over ? seriesOf(state, b).filter((s) => s.length > 1) : [];
  clearNode(sheet).append(
    ...(state.boards.length > 1 ? [boardHeader(b)] : []),
    el('div', { class: 'tx-train', role: 'group', 'aria-label': `${b.name}'s train` },
      ...Array.from({ length: CARS }, (_, car) => {
        const series = scoring.find((s) => car >= s.start && car <= s.end);
        return carNode(b, car, series, scoring.indexOf(series));
      }),
      el('div', { class: 'tx-middle' }, promptNode(b), bagNode()),
      engine(), over ? summary(b, scoring) : ''));
}

// --- page ------------------------------------------------------------------

function renderTabs() {
  clearNode(tabs);
  if (state.boards.length < 2) return;
  const over = isOver(state);
  for (const b of state.boards) {
    const due = pendingTile(state, b) !== null;
    tabs.append(el('button', {
      class: `btn tx-tab${due ? ' tx-due' : ''}`, type: 'button', 'data-key': `${b.id}:tab`,
      'aria-pressed': String(b.id === active), 'aria-label': `${b.name}${over ? `, ${pts(score(state, b))}` : ''}${due ? ', still to place' : ''}`,
      onclick: () => { active = b.id; render(); },
    }, el('span', { class: 'tx-tab-name' }, b.name),
      over ? el('span', { class: 'tx-tab-score' }, String(score(state, b))) : ''));
  }
}

function promptText() {
  if (isOver(state)) return 'Every car is full.';
  const due = waiting(state);
  if (!due.length) return 'Tap the number drawn.';
  return state.boards.length === 1 ? 'Tap a car.' : `Still to place: ${due.map((b) => b.name).join(', ')}`;
}

/** The tile this train has to place, or the latest one, faded, when it has none. */
function promptNode(b) {
  const due = pendingTile(state, b);
  const tile = due ?? state.drawn.at(-1) ?? null;
  const current = el('div', { class: `tx-current${tile === null ? ' tx-none' : due === null ? ' tx-placed' : ''}` },
    tile === null ? '' : face(tile));
  if (tile === WILD) current.append(el('span', { class: 'tx-status' }, 'Wild'));
  return el('div', { class: 'tx-prompt' }, current, el('div', { class: 'tx-prompt-text' },
    el('p', { class: 'tx-turn' }, `${state.drawn.length} of ${CARS} tiles`), el('p', { class: 'tx-ask' }, promptText())));
}

function bagNode() {
  const fresh = isFresh(state);
  const latest = fresh ? state.drawn.at(-1) : null;
  const live = fresh || canDraw(state);
  return el('div', { class: 'tx-bag', role: 'group', 'aria-label': 'Number drawn' }, ...TILES.map((tile) => {
    const left = copiesLeft(state, tile);
    return el('button', {
      class: `tx-tile${left ? '' : ' tx-gone'}${tile === latest ? ' tx-latest' : ''}`,
      type: 'button',
      'data-key': `tile:${tile}`,
      'aria-label': `${spoken(tile)}, ${left} left`,
      disabled: tile !== latest && (!live || !left),
      onclick: () => { if (tile !== latest) commit(drawTile(state, tile), `${spoken(tile)} drawn.`); },
    }, face(tile), left > 1 ? el('span', { class: 'tx-copies', 'aria-hidden': 'true' }, `×${left}`) : '');
  }));
}

function renderResult() {
  clearNode(result);
  if (!isOver(state)) return;
  const rows = standings(state);
  const winners = rows.filter((r) => r.place === 1).map((r) => r.board.name);
  const headline = rows.length === 1 ? `Final score: ${rows[0].score}`
    : winners.length === 1 ? `${winners[0]} wins`
      : `Tie: ${winners.join(', ')}`;
  result.append(el('h2', { id: 'result-heading' }, headline));
  if (rows.length > 1) {
    result.append(el('ol', { class: 'tx-standings' }, ...rows.map((r) => el('li', {},
      el('span', { class: 'tx-place' }, String(r.place)), el('span', { class: 'tx-who' }, r.board.name),
      el('strong', {}, String(r.score))))));
  }
}

function render() {
  const focused = document.activeElement?.dataset?.key;
  if (!board(active)) active = state.boards[0].id;
  renderTabs();
  renderBoard();
  renderResult();
  undoBtn.disabled = !undo.length;
  newBtn.disabled = !isStarted(state);
  previousBtn.hidden = !slot.previous(state);
  if (focused) document.querySelector(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
}

async function remove(id) {
  const { name } = board(id);
  if (await confirmDialog(`Remove ${name}?`, { confirmText: 'Remove', danger: true })) {
    commit(removeBoard(state, id), `${name} removed.`);
  }
}

byId('add-btn').addEventListener('click', () => {
  const id = uid();
  active = id;
  commit(addBoard(state, { id }), 'Player added.');
  const input = document.querySelector(`[data-key="${id}:name"]`);
  input.focus();
  input.select();
});

undoBtn.addEventListener('click', () => {
  save(undo.pop());
  render();
  statusLine.textContent = 'Undone.';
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
  if (isOver(state) || await confirmDialog('Start a new game? Every train is emptied.', { confirmText: 'New game', danger: true })) {
    commit(slot.renew(state), 'New game.');
  }
});

render();
