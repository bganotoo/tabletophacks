/** Wizard Score Sheet: thin DOM wiring over wizard.js, where the tested rules live.
 *  One device keeps score for the table, like the printed pad. */

import * as W from './wizard.js';
import { el, clearNode, toast, uid, confirmDialog, promptDialog } from '../../tools/shared/ui.js';
import { createStore } from '../../tools/shared/store.js';
import { groupSource } from '../../tools/shared/gamepresets.js';
import { nameList, savedPicker } from '../../tools/shared/roster.js';

const store = createStore(undefined, { onError: (e) => toast(e.message) });
const KEY = 'wizard';
const UNDO_MAX = 100;
const groups = groupSource(store, uid);

const byId = (id) => document.getElementById(id);
const setupView = byId('setup');
const handView = byId('hand');
const result = byId('result');
const sheet = byId('sheet');
const actions = byId('actions');
const undoBtn = byId('undo-btn');
const endBtn = byId('end-btn');
const statusLine = byId('status');

const saved = store.get(KEY, null);
let state = W.isValidGame(saved) ? saved : null;
const undo = [];
/** The entry tapped to change it, or null to follow the bidding order. */
let picked = null;
/** An earlier hand being corrected, on a copy until it is saved. */
let fix = null;

const signed = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;

function save(next) {
  state = next;
  store.set(KEY, state);
}

/** @param {object} next @param {string} [message] for screen readers */
function commit(next, message = '') {
  if (next === state) return;
  if (state) undo.push(state);
  if (undo.length > UNDO_MAX) undo.shift();
  save(next);
  picked = null;
  render();
  statusLine.textContent = message;
}

// --- setup -----------------------------------------------------------------

/** Who is playing, starting from the last game's players. The last game is kept
 *  until the new one starts, and Undo brings it back even then.
 *  @param {string} [backText] the button that returns to it */
function openSetup(backText = 'Cancel') {
  const last = state;
  const hint = el('p', { class: 'setup-hint', role: 'status' });
  const start = el('button', { class: 'btn btn-primary', type: 'button' }, 'Start game');
  const saveGroup = el('button', { class: 'btn btn-small', type: 'button' }, 'Save as group');

  const roster = nameList({
    items: last?.players ?? [],
    placeholder: 'Player name',
    onBlankEnter: () => start.focus(),
    onChange: () => {
      const n = roster.count();
      const fits = n >= W.MIN_PLAYERS && n <= W.MAX_PLAYERS;
      start.disabled = !fits;
      hint.textContent = fits ? `${n} players, ${W.handCount(n)} hands` : `Wizard takes ${W.MIN_PLAYERS} to ${W.MAX_PLAYERS} players.`;
      saveGroup.hidden = !roster.get().length;
    },
  });
  const picker = savedPicker({
    label: 'Use a saved group…',
    source: groups,
    onPick: (group) => { roster.set(group.players.map((name) => ({ name }))); start.focus(); },
  });
  saveGroup.addEventListener('click', async () => {
    roster.take();
    const name = await promptDialog('Name this group', { confirmText: 'Save' });
    if (name) picker.refresh(groups.save(name, roster.get().map((p) => p.name)));
  });
  start.addEventListener('click', () => {
    roster.take();
    const players = roster.get().map(({ id = uid(), name }) => ({ id, name }));
    closeSetup();
    commit(W.createGame(players), 'Game started.');
  });

  clearNode(setupView).append(
    el('h2', { class: 'setup-title', id: 'setup-heading' }, 'Who is playing?'),
    el('p', { class: 'setup-hint' }, 'Add players in the order they sit, going left, starting with the first dealer.'),
    picker.node, ...roster.nodes, saveGroup,
    hint,
    el('div', { class: 'setup-actions' },
      last ? el('button', { class: 'btn', type: 'button', onclick: () => { closeSetup(); render(); } }, backText) : '', start),
  );
  roster.paint();
  setupView.hidden = false;
  for (const node of [handView, result, sheet, actions]) node.hidden = true;
}

function closeSetup() {
  setupView.hidden = true;
  clearNode(setupView);
}

// --- the hand --------------------------------------------------------------

const COLUMNS = { bids: 'bid', took: 'tricks' };

/** The hand on screen: the one being corrected, else the one being played. */
const shown = () => {
  const index = fix ? fix.index : state.hands.length - 1;
  return { index, hand: fix ? fix.hand : state.hands[index] };
};

function change(hand, message) {
  if (!fix) return commit(W.putHand(state, state.hands.length - 1, hand), message);
  fix = { ...fix, hand };
  picked = null;
  render();
  statusLine.textContent = message;
}

function enterNumber({ column, seat }, value) {
  const { index, hand } = shown();
  const next = W.enter(hand, index, column, seat, value);
  const { name } = state.players[seat];
  change(next, column === 'bids' ? `${name} bid ${value}.` : `${name} took ${value}.`);
}

async function rename(player) {
  const name = await promptDialog('Player name', { value: player.name, confirmText: 'Save' });
  if (name) commit(W.renamePlayer(state, player.id, name), `Renamed to ${name}.`);
}

function entryTable(hand, index, active) {
  const dealer = W.dealerOf(state, index);
  const points = W.pointsIn(hand, index);
  const hands = state.hands.map((h, i) => (i === index ? hand : h));
  const scores = W.totals({ ...state, hands }, index + 1);
  const cell = (column, seat) => {
    const value = hand[column][seat];
    const isActive = active?.column === column && active.seat === seat;
    return el('td', {}, el('button', {
      class: `wz-cell${isActive ? ' wz-active' : ''}`, type: 'button', 'data-key': `${column}:${seat}`,
      'aria-label': `${state.players[seat].name}, ${COLUMNS[column]}: ${value ?? 'not entered'}`,
      'aria-pressed': String(isActive),
      onclick: () => { picked = { column, seat }; render(); },
    }, value === null ? '' : String(value)));
  };
  return el('table', { class: 'wz-table' },
    el('thead', {}, el('tr', {}, ...['Player', 'Bid', 'Tricks', 'Score'].map((label) => el('th', { scope: 'col' }, label)))),
    el('tbody', {}, ...state.players.map((player, seat) => el('tr', {},
      el('th', { scope: 'row' },
        el('button', { class: 'wz-name', type: 'button', 'data-key': `name:${seat}`, title: 'Rename', onclick: () => rename(player) }, player.name),
        seat === dealer ? el('span', { class: 'wz-dealer' }, 'Dealer') : ''),
      cell('bids', seat), cell('took', seat),
      el('td', { class: 'wz-score' }, el('strong', {}, signed(scores[seat]).replace('+', '')),
        points ? delta(points[seat]) : '')))));
}

const delta = (points) => el('span', { class: points > 0 ? 'wz-made' : 'wz-missed' }, signed(points));

function balanceText(hand, index) {
  const tricks = count(W.cardsIn(index), 'trick');
  const total = W.bidBalance(hand, index) + W.cardsIn(index);
  if (!W.bidsIn(hand)) return `${total} bid so far for ${tricks}`;
  const off = W.bidBalance(hand, index);
  return `${total} bid for ${tricks}: ${off === 0 ? 'even' : `${Math.abs(off)} ${off > 0 ? 'over' : 'under'}`}`;
}

/** The numbers for one entry. */
function padNode(hand, index, entry) {
  const { name } = state.players[entry.seat];
  const bidding = entry.column === 'bids';
  const label = bidding ? `${name} bids` : `${name} took`;
  return el('div', { class: 'wz-pad' },
    el('p', { class: 'wz-ask' }, label),
    el('div', { class: 'wz-numbers', role: 'group', 'aria-label': label },
      ...Array.from({ length: W.cardsIn(index) + 1 }, (_, n) => el('button', {
        class: 'wz-number', type: 'button', 'data-key': `number:${n}`, 'aria-pressed': String(hand[entry.column][entry.seat] === n),
        onclick: () => enterNumber(entry, n),
      }, String(n)))));
}

function warningNode(hand, index) {
  const off = W.tricksOff(hand, index);
  if (!off) return '';
  const cards = W.cardsIn(index);
  return el('p', { class: 'wz-warning', role: 'alert' }, `That is ${count(cards + off, 'trick')}, but ${cards} ${cards === 1 ? 'was' : 'were'} played. Tap a number above to change it.`);
}

function renderHand() {
  handView.hidden = state.over && !fix;
  clearNode(handView);
  if (handView.hidden) return;
  const { index, hand } = shown();
  const active = picked ?? W.nextEntry(state, index, hand);
  const cards = W.cardsIn(index);
  handView.append(
    el('div', { class: 'wz-head' },
      el('h2', { id: 'hand-heading' }, fix ? `Correct hand ${cards}` : `Hand ${cards}`,
        fix ? '' : el('span', { class: 'wz-note' }, ` of ${W.handCount(state.players.length)}`)),
      el('p', { class: 'wz-note' }, balanceText(hand, index))),
    entryTable(hand, index, active),
    warningNode(hand, index),
    active ? padNode(hand, index, active) : '');
  if (fix) {
    handView.append(el('div', { class: 'setup-actions' },
      el('button', { class: 'btn', type: 'button', onclick: () => { fix = null; picked = null; render(); } }, 'Cancel'),
      el('button', {
        class: 'btn btn-primary', type: 'button', disabled: !W.isComplete(hand, index), 'data-next': '',
        onclick: () => {
          const next = W.putHand(state, index, hand);
          fix = null;
          commit(next, `Hand ${cards} corrected.`);
        },
      }, 'Save')));
  } else if (!active && W.isComplete(hand, index)) {
    const last = W.isLastHand(state, index);
    handView.append(el('button', {
      class: 'btn btn-primary wz-next', type: 'button', 'data-next': '',
      onclick: () => commit(W.nextHand(state), last ? 'Game over.' : `Hand ${cards + 1}.`),
    }, last ? 'Finish game' : `Deal hand ${cards + 1}`));
  }
}

// --- the rest of the page --------------------------------------------------

function renderResult() {
  result.hidden = !state.over;
  clearNode(result);
  if (!state.over) return;
  const rows = W.standings(state);
  const winners = rows.filter((r) => r.place === 1).map((r) => r.player.name);
  result.append(
    el('h2', { id: 'result-heading' }, winners.length === 1 ? `${winners[0]} wins` : `Tie: ${winners.join(', ')}`),
    el('ol', { class: 'wz-standings' }, ...rows.map((r) => el('li', {},
      el('span', { class: 'wz-place' }, String(r.place)), el('span', { class: 'wz-who' }, r.player.name),
      el('strong', {}, signed(r.score).replace('+', ''))))));
}

function openFix(index) {
  fix = { index, hand: state.hands[index] };
  picked = null;
  render();
  handView.scrollIntoView({ block: 'start' });
  handView.querySelector('.wz-cell').focus({ preventScroll: true });
}

function renderSheet() {
  const done = state.over ? state.hands : state.hands.slice(0, -1);
  sheet.hidden = !done.length;
  clearNode(sheet);
  if (!done.length) return;
  sheet.append(
    el('h2', { id: 'sheet-heading' }, 'Score sheet'),
    el('p', { class: 'wz-note' }, 'Tap a hand to correct it.'),
    el('div', { class: 'wz-scroll' }, el('table', {},
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Hand'), ...state.players.map((p) => el('th', { scope: 'col' }, p.name)))),
      el('tbody', {}, ...done.map((hand, index) => {
        const points = W.pointsIn(hand, index);
        const scores = W.totals(state, index + 1);
        return el('tr', { class: fix?.index === index ? 'wz-fixing' : '' },
          el('th', { scope: 'row' }, el('button', {
            class: 'btn', type: 'button', 'data-key': `fix:${index}`, 'aria-label': `Correct hand ${index + 1}`, onclick: () => openFix(index),
          }, String(index + 1))),
          ...points.map((p, seat) => el('td', {}, el('strong', {}, signed(scores[seat]).replace('+', '')), ' ', delta(p))));
      })))));
}

function render() {
  if (!state) return openSetup();
  const focused = document.activeElement?.dataset;
  const key = focused?.key;
  const follow = key !== undefined || focused?.next !== undefined;
  renderResult();
  renderHand();
  renderSheet();
  actions.hidden = Boolean(fix);
  undoBtn.disabled = !undo.length;
  endBtn.hidden = state.over;
  endBtn.disabled = !W.canEnd(state);
  if (!follow) return;
  // The numbers give way to the next step, and back again.
  const target = (key && document.querySelector(`[data-key="${key}"]:enabled`)) ||
    handView.querySelector('[data-next]:enabled, .wz-number:enabled');
  target?.focus({ preventScroll: true });
}

undoBtn.addEventListener('click', () => {
  save(undo.pop());
  picked = null;
  render();
  statusLine.textContent = 'Undone.';
});

endBtn.addEventListener('click', async () => {
  if (await confirmDialog('End the game now? A hand still being played does not count.', { confirmText: 'End game' })) {
    commit(W.endGame(state), 'Game over.');
  }
});

byId('new-btn').addEventListener('click', () => openSetup());

// Landing here means a new game; the last one is a tap away.
openSetup('Reload previous game');
