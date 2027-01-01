/** Five Crowns Score Sheet: thin DOM wiring over fivecrowns.js, where the tested
 *  rules live. One device keeps score for the table, like the printed pad.
 *
 *  Typing saves on every keystroke and only refreshes what is around the
 *  fields. Rebuilding on `change` would swallow the click that ended the edit. */

import * as F from './fivecrowns.js';
import { el, clearNode, toast, uid, confirmDialog } from '../../tools/shared/ui.js';
import { createStore } from '../../tools/shared/store.js';
import { gameSlot } from '../../tools/shared/gameslot.js';

const store = createStore(undefined, { onError: (e) => toast(e.message) });
const KEY = 'five-crowns';
const UNDO_MAX = 100;

const byId = (id) => document.getElementById(id);
const roundView = byId('round');
const result = byId('result');
const sheet = byId('sheet');
const undoBtn = byId('undo-btn');
const endBtn = byId('end-btn');
const newBtn = byId('new-btn');
const addBtn = byId('add-btn');
const previousBtn = byId('previous-btn');
const statusLine = byId('status');

const slot = gameSlot(store, KEY, {
  isValid: F.isValidGame, isStarted: F.isStarted, create: () => F.createGame([uid(), uid()]), renew: F.newGame,
});
let state = slot.opening;
const undo = [];
/** An earlier round opened from the score sheet, or null for the one being played. */
let opened = null;
/** The field being typed in. One visit to a field is one step to undo. */
let typing = null;

const shown = () => opened ?? state.rounds.length - 1;
const fieldFor = (key) => document.querySelector(`[data-key="${key}"]`);

function save(next) {
  state = next;
  slot.save(state);
}

function remember() {
  undo.push(state);
  if (undo.length > UNDO_MAX) undo.shift();
}

/** @param {object} next @param {string} [message] for screen readers */
function commit(next, message = '') {
  if (next === state) return;
  remember();
  save(next);
  opened = null;
  render();
  statusLine.textContent = message;
}

function type(key, next) {
  if (next === state) return;
  if (typing !== key) remember();
  typing = key;
  save(next);
  refresh();
}

// --- the round -------------------------------------------------------------

function nameField(player) {
  const key = `name:${player.id}`;
  const input = el('input', {
    type: 'text', class: 'quiet-input fc-name', value: player.name, 'aria-label': 'Player name', autocomplete: 'off',
    spellcheck: 'false', 'data-key': key,
  });
  input.addEventListener('focus', () => { typing = null; input.select(); });
  input.addEventListener('input', () => type(key, F.renamePlayer(state, player.id, input.value)));
  input.addEventListener('blur', () => { input.value = state.players.find((p) => p.id === player.id).name; });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  return input;
}

/** Enter goes to the next empty score, then to the button that moves on. */
function nextField(seat) {
  const count = state.players.length;
  for (let i = 1; i < count; i++) {
    const next = (seat + i) % count;
    if (state.rounds[shown()][next] === null) return fieldFor(`score:${next}`);
  }
  return roundView.querySelector('.fc-next');
}

function scoreField(seat) {
  const key = `score:${seat}`;
  const index = shown();
  const input = el('input', {
    type: 'text', class: 'fc-score', inputmode: 'numeric', enterkeyhint: 'next', autocomplete: 'off', maxlength: 3,
    value: state.rounds[index][seat] ?? '', 'data-key': key,
  });
  input.addEventListener('focus', () => { typing = null; input.select(); });
  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '');
    const score = F.parseScore(input.value);
    if (score !== undefined) type(key, F.setScore(state, index, seat, score));
  });
  // An earlier round's score cannot be left blank.
  input.addEventListener('blur', () => { input.value = state.rounds[index]?.[seat] ?? ''; });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    nextField(seat).focus();
  });
  return input;
}

function dealerMark(player, dealer, seats) {
  const deals = player === dealer;
  if (!seats) return deals ? el('span', { class: 'fc-dealer' }, 'Dealer') : '';
  return el('button', {
    class: `fc-dealer${deals ? '' : ' fc-not-dealer'}`, type: 'button', 'data-key': `dealer:${player.id}`, 'aria-pressed': String(deals),
    onclick: () => commit(F.setDealer(state, player.id), `${currentName(player.id)} deals first.`),
  }, deals ? 'Dealer' : 'Make dealer');
}

const currentName = (id) => state.players.find((p) => p.id === id).name;

function seatButtons(player, seat) {
  return el('div', { class: 'fc-seat' },
    el('button', {
      class: 'btn', type: 'button', 'data-key': `up:${player.id}`, 'data-label': 'Move % up', disabled: seat === 0,
      onclick: () => commit(F.moveUp(state, player.id), `${currentName(player.id)} moved up.`),
    }, '↑'),
    el('button', {
      class: 'btn btn-danger', type: 'button', 'data-label': 'Remove %', disabled: state.players.length <= F.MIN_PLAYERS,
      onclick: () => {
        const name = currentName(player.id);
        commit(F.removePlayer(state, player.id), `${name} removed.`);
        toast(`${name} removed. Undo brings them back.`);
        roundView.focus({ preventScroll: true });
      },
    }, '✕'));
}

function goOn() {
  const last = F.isLastRound(state.rounds.length - 1);
  commit(F.nextRound(state), last ? 'Game over.' : '');
  const view = last ? result : roundView;
  view.focus({ preventScroll: true });
  view.scrollIntoView({ block: 'nearest' });
}

function closeOpened() {
  opened = null;
  render();
  (state.over ? result : roundView).focus();
}

function renderRound() {
  roundView.hidden = state.over && opened === null;
  clearNode(roundView);
  if (roundView.hidden) return;
  const index = shown();
  const dealer = F.dealerOf(state, index);
  const seats = F.canChangeSeats(state);
  roundView.append(
    el('div', { class: 'fc-head' },
      el('div', { class: 'fc-card', 'aria-hidden': 'true' }, F.wildRank(index), el('small', {}, 'wild')),
      el('div', {},
        el('h2', { id: 'round-heading' }, opened === null ? `Round ${index + 1}` : `Correct round ${index + 1}`,
          el('span', { class: 'fc-note' }, ` of ${F.ROUNDS}`)),
        el('p', {}, `${F.cardsIn(index)} cards each, ${F.wildName(index)} are wild`),
        el('p', { class: 'fc-deals' }))),
    el('table', { class: 'fc-table' },
      el('thead', {}, el('tr', {},
        el('th', { scope: 'col' }, 'Player'), el('th', { scope: 'col' }, 'Score'),
        seats ? el('td', {}) : el('th', { scope: 'col' }, 'Total'))),
      el('tbody', {}, ...state.players.map((player, seat) => el('tr', {},
        el('td', {}, nameField(player), dealerMark(player, dealer, seats)),
        el('td', {}, scoreField(seat)),
        el('td', { class: 'fc-total' }, seats ? seatButtons(player, seat) : ''))))),
    el('p', { class: 'fc-note fc-check', role: 'status' }),
    opened === null
      ? el('button', { class: 'btn btn-primary fc-next', type: 'button', onclick: goOn },
        F.isLastRound(index) ? 'Finish game' : `Start round ${index + 2}`)
      : el('button', { class: 'btn btn-primary fc-next', type: 'button', onclick: closeOpened },
        state.over ? 'Back to the results' : `Back to round ${state.rounds.length}`));
}

/** Everything in the round that follows from what is typed. */
function refreshRound() {
  if (roundView.hidden) return;
  const index = shown();
  const round = state.rounds[index];
  const scores = F.totals(state, index + 1);
  const seats = F.canChangeSeats(state);
  roundView.querySelector('.fc-deals').textContent = `${F.dealerOf(state, index).name} ${opened === null ? 'deals' : 'dealt'}`;
  roundView.querySelectorAll('tbody tr').forEach((row, seat) => {
    const { name } = state.players[seat];
    row.querySelector('.fc-score').setAttribute('aria-label', `${name}, score for round ${index + 1}`);
    if (!seats) row.querySelector('.fc-total').textContent = String(scores[seat]);
    row.querySelector('button.fc-dealer')?.setAttribute('aria-label', `Dealer: ${name}`);
    for (const button of row.querySelectorAll('[data-label]')) {
      button.setAttribute('aria-label', button.dataset.label.replace('%', () => name));
    }
  });
  const check = F.nobodyOut(round) ? 'Nobody has a 0. Whoever went out should.' : '';
  const checkLine = roundView.querySelector('.fc-check');
  if (checkLine.textContent !== check) checkLine.textContent = check;
  if (opened === null) roundView.querySelector('.fc-next').disabled = !F.isComplete(round);
}

// --- the rest of the page --------------------------------------------------

function renderResult() {
  result.hidden = !state.over;
  clearNode(result);
  if (!state.over) return;
  const rows = F.standings(state);
  const winners = rows.filter((r) => r.place === 1).map((r) => r.player.name);
  const played = state.rounds.length;
  result.append(
    el('p', { class: 'fc-note' }, played === F.ROUNDS ? 'Final scores' : `Final scores after ${played} ${played === 1 ? 'round' : 'rounds'}`),
    el('h2', { id: 'result-heading' }, winners.length === 1 ? `${winners[0]} wins` : `Tie: ${winners.join(', ')}`),
    el('ol', { class: 'fc-standings' }, ...rows.map((r) => el('li', { class: r.place === 1 ? 'fc-winner' : '' },
      el('span', { class: 'fc-place' }, String(r.place)), el('span', { class: 'fc-who' }, r.player.name),
      el('strong', {}, String(r.score))))));
}

function openRound(index) {
  opened = index;
  render();
  roundView.scrollIntoView({ block: 'start' });
  fieldFor('score:0').focus({ preventScroll: true });
}

function renderSheet() {
  const done = state.over ? state.rounds : state.rounds.slice(0, -1);
  sheet.hidden = !done.length;
  clearNode(sheet);
  if (!done.length) return;
  sheet.append(
    el('h2', { id: 'sheet-heading' }, 'Score sheet'),
    el('p', { class: 'fc-note' }, 'Running totals, with each round’s score. Tap a round to correct it.'),
    el('div', { class: 'fc-scroll' }, el('table', { style: `min-width: ${3 + state.players.length * 2.8}rem` },
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Round'), ...state.players.map((p) => el('th', { scope: 'col' }, p.name)))),
      el('tbody', {}, ...done.map((round, index) => {
        const scores = F.totals(state, index + 1);
        return el('tr', { class: opened === index ? 'fc-open' : '' },
          el('th', { scope: 'row' }, el('button', {
            class: 'btn', type: 'button', 'data-key': `open:${index}`, 'aria-label': `Correct round ${index + 1}`, onclick: () => openRound(index),
          }, String(index + 1))),
          ...round.map((score, seat) => el('td', {}, el('strong', {}, String(scores[seat])), ' ',
            el('span', { class: score === 0 ? 'fc-out' : 'fc-added' }, `+${score}`))));
      })))));
}

/** Update everything but the fields themselves. */
function refresh() {
  refreshRound();
  renderResult();
  renderSheet();
  undoBtn.disabled = !undo.length;
  addBtn.hidden = !F.canChangeSeats(state);
  addBtn.disabled = state.players.length >= F.MAX_PLAYERS;
  endBtn.hidden = state.over;
  endBtn.disabled = !F.canEnd(state);
  newBtn.disabled = !F.isStarted(state);
  previousBtn.hidden = !slot.previous(state);
}

function render() {
  const key = document.activeElement?.dataset?.key;
  typing = null;
  renderRound();
  refresh();
  if (key) fieldFor(key)?.focus({ preventScroll: true });
}

addBtn.addEventListener('click', () => {
  const id = uid();
  commit(F.addPlayer(state, id), 'Player added.');
  fieldFor(`name:${id}`).focus();
});

undoBtn.addEventListener('click', () => {
  save(undo.pop());
  opened = null;
  render();
  statusLine.textContent = 'Undone.';
});

endBtn.addEventListener('click', async () => {
  if (await confirmDialog('End the game now? A round without every score does not count.', { confirmText: 'End game' })) {
    commit(F.endGame(state), 'Game over.');
    result.focus({ preventScroll: true });
    result.scrollIntoView({ block: 'nearest' });
  }
});

previousBtn.addEventListener('click', () => {
  save(slot.reload());
  undo.length = 0;
  opened = null;
  render();
  statusLine.textContent = 'Previous game reloaded.';
});

newBtn.addEventListener('click', async () => {
  // A finished game has nothing left to lose, and Undo still brings it back.
  if (state.over || await confirmDialog('Start a new game? Every score is cleared.', { confirmText: 'New game', danger: true })) {
    commit(slot.renew(state), 'New game.');
    roundView.scrollIntoView({ block: 'nearest' });
  }
});

render();
