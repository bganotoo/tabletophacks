/** Rail Baron Lookups: thin DOM wiring over railbaron.js, where the tested game
 *  logic lives. One card per player, each with a single main button that is
 *  always the next thing that player does. */

import {
  REGION_NAMES, addPlayer, chartDifferences, chooseRegion, collect, createGame, isStarted, isValidGame, newGame,
  parity, payoff, regionOf, removePlayer, renamePlayer, rollTrip, setAutoReroll, setChart, setCity,
  total,
} from './railbaron.js';
import { REGIONS } from './data.js';
import { RNG } from '../../gen/rng.js';
import { el, clearNode, toast, uid, confirmDialog } from '../../tools/shared/ui.js';
import { createStore } from '../../tools/shared/store.js';
import { gameSlot } from '../../tools/shared/gameslot.js';

const store = createStore(undefined, { onError: (e) => toast(e.message) });
const KEY = 'rail-baron';
const UNDO_MAX = 20;
/** A second tap this soon is a double-tap, not a decision: the button under it
 *  has just changed from "roll" to "collect". */
const DOUBLE_TAP_MS = 500;
const rng = new RNG();

const list = document.getElementById('players');
const addForm = document.getElementById('add-form');
const addName = document.getElementById('add-name');
const addBtn = document.getElementById('add-btn');
const gameActions = document.getElementById('game-actions');
const undoBtn = document.getElementById('undo-btn');
const previousBtn = document.getElementById('previous-btn');
const statusLine = document.getElementById('status');
const chartInputs = [...document.querySelectorAll('input[name="chart"]')];
const autoReroll = document.getElementById('auto-reroll');
const diffList = document.getElementById('chart-diffs');

const slot = gameSlot(store, KEY, { isValid: isValidGame, isStarted, create: createGame, renew: newGame });
let state = slot.opening;
let lastAct = -Infinity;
const undo = [];
/** Players whose edit panel is open, so a redraw keeps it open. */
const editing = new Set();

const money = (n) => `$${n.toLocaleString('en-US')}`;
const find = (id) => state.players.find((p) => p.id === id);

function save(next) {
  state = next;
  slot.save(state);
}

function saveUndoable(next) {
  undo.push(state);
  if (undo.length > UNDO_MAX) undo.shift();
  save(next);
  undoBtn.disabled = false;
}

function commit(next) {
  saveUndoable(next);
  render();
}

/** One of a player's own moves: redraw with their dice tumbling, put focus back
 *  on the card's next button (the old one is gone), and announce the outcome.
 *  @param {string} id @param {(s: object) => object} move */
function act(id, move) {
  const now = performance.now();
  if (now - lastAct < DOUBLE_TAP_MS) return;
  lastAct = now;
  saveUndoable(move(state));
  render(id);
  document.querySelector(`[data-player="${id}"] .rb-main`)?.focus({ preventScroll: true });
  statusLine.textContent = `${find(id).name}: ${summary(find(id))}`;
}

function summary(p) {
  if (p.choosing) return `rolled ${p.roll.regionName}, already there. Pick a region.`;
  if (p.stayed) return `rolled ${p.from}, already there. Lose this turn.`;
  if (p.paid) return `collects ${money(payoff(p.paid.from, p.paid.to, state.chart))} for ${p.paid.from} to ${p.paid.to}.`;
  return p.to ? `${p.from} to ${p.to}.` : `starts in ${p.from}.`;
}

// --- dice ------------------------------------------------------------------

/** Which of the nine grid cells (reading order) hold a pip, per face. */
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function die(value, color) {
  const face = el('span', { class: `rb-die rb-die-${color}`, role: 'img', 'aria-label': `${color} ${value}` });
  for (let i = 0; i < 9; i++) face.append(el('span', { class: PIPS[value].includes(i) ? 'rb-pip' : '' }));
  return face;
}

/** `anim` is '' or the classes that make a freshly rolled row tumble. */
function diceRow(label, dice, result, anim, note = '') {
  return el('div', { class: `rb-roll ${anim}` },
    el('span', { class: 'rb-roll-label' }, label),
    el('span', { class: 'rb-dice' }, die(dice.blue, 'blue'), ...dice.white.map((v) => die(v, 'white'))),
    el('span', { class: 'rb-roll-result' },
      el('span', { class: 'rb-roll-sum' }, `${parity(dice)} ${total(dice)}${note}`), result));
}

// --- cards -----------------------------------------------------------------

function cityBlock(label, city, reveal) {
  return el('div', { class: `rb-stop ${reveal}` },
    el('span', { class: 'rb-stop-label' }, label),
    el('span', { class: `rb-city${city ? '' : ' rb-city-empty'}` }, city ?? '—'),
    el('span', { class: 'rb-region' }, city ? regionOf(city) : ''));
}

function citySelect(p, field, label) {
  const select = el('select', {
    disabled: field === 'to' && !p.from,
    onchange: () => commit(setCity(state, p.id, field, select.value)),
  }, el('option', { value: '' }, '—'));
  for (const [region, cities] of Object.entries(REGIONS)) {
    select.append(el('optgroup', { label: region },
      ...cities.map((c) => el('option', { value: c, selected: c === p[field] }, c))));
  }
  return el('label', { class: 'rb-field' }, el('span', {}, label), select);
}

function editPanel(p) {
  const panel = el('details', { class: 'rb-edit', open: editing.has(p.id) },
    el('summary', {}, p.home ? `Home: ${p.home} · Edit` : 'Edit'),
    citySelect(p, 'home', 'Home'),
    citySelect(p, 'from', 'Current city'),
    citySelect(p, 'to', 'Destination'),
    el('button', { class: 'btn btn-small btn-danger', type: 'button', onclick: () => remove(p.id) }, 'Remove player'));
  panel.addEventListener('toggle', () => (panel.open ? editing.add(p.id) : editing.delete(p.id)));
  return panel;
}

/** The one thing to do next: pick a region, get paid, or roll. */
function nextAction(p, reveal) {
  if (p.choosing) {
    const here = regionOf(p.from);
    return el('div', { class: `rb-pick ${reveal}` },
      el('p', { class: 'rb-note' }, `Already in ${here}. Pick a region:`),
      el('div', { class: 'rb-regions' }, ...REGION_NAMES.map((region, i) =>
        el('button', {
          class: `btn${i ? '' : ' rb-main'}`, type: 'button',
          onclick: () => act(p.id, (s) => chooseRegion(s, p.id, region, rng)),
        }, region === here ? `${region} (stay)` : region))));
  }
  const [label, move] = p.to
    ? ['Collect payout', (s) => collect(s, p.id)]
    : [p.from ? 'Roll destination' : 'Roll home city', (s) => rollTrip(s, p.id, rng)];
  return el('button', { class: 'btn btn-primary rb-main', type: 'button', onclick: () => act(p.id, move) }, label);
}

function nameInput(p) {
  const input = el('input', {
    type: 'text', class: 'rb-name', value: p.name, 'aria-label': 'Player name', autocomplete: 'off', spellcheck: 'false',
  });
  // No redraw: a click on another button is often what ends the edit, and
  // rebuilding the page under it would swallow that click.
  input.addEventListener('change', () => {
    saveUndoable(renamePlayer(state, p.id, input.value));
    input.value = find(p.id).name;
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  return input;
}

/** The payout, and what the other chart would pay when that is different. */
function paidBlock({ from, to }) {
  const amount = payoff(from, to, state.chart);
  const [label, other] = state.chart === 'corrected'
    ? ['Printed', payoff(from, to)]
    : ['Corrected', payoff(from, to, 'corrected')];
  const block = el('div', { class: 'rb-paid' },
    el('strong', {}, money(amount)), el('span', {}, `${from} → ${to}`));
  if (other !== amount) block.append(el('span', { class: 'rb-paid-other' }, `${label} chart: ${money(other)}`));
  return block;
}

function card(p, rolled) {
  const fresh = rolled && p.roll !== null;
  // After a region pick only the city dice are new. Otherwise the city dice
  // wait for the region dice, and the outcome waits for the last of them.
  const second = fresh && !p.roll.chosen && p.roll.city ? 'rb-late' : '';
  const reveal = fresh ? `rb-reveal ${second}` : '';

  const node = el('li', { class: 'rb-card', 'data-player': p.id }, nameInput(p),
    el('div', { class: 'rb-trip' },
      cityBlock('Current city', p.from, p.to || p.choosing || p.stayed ? '' : reveal),
      el('span', { class: 'rb-arrow', 'aria-hidden': 'true' }, '→'),
      cityBlock('Destination', p.to, p.to ? reveal : '')));

  if (p.roll) {
    const { region, city, regionName, chosen, rerolls } = p.roll;
    const note = rerolls ? ` · rerolled${rerolls > 1 ? ` ${rerolls}×` : ''}` : '';
    const rows = el('div', { class: 'rb-rolls' },
      diceRow('Region', region, chosen ? `Picked ${regionName}` : regionName, fresh && !chosen ? 'rb-fresh' : '', note));
    if (city) rows.append(diceRow('City', city, p.to ?? p.from, fresh ? `rb-fresh ${second}` : ''));
    node.append(rows);
  }
  if (p.stayed) {
    node.append(el('p', { class: `rb-note ${reveal}` }, `Already in ${p.from}. Lose this turn, then roll again.`));
  }
  if (p.paid) {
    node.append(paidBlock(p.paid));
  }
  node.append(nextAction(p, reveal), editPanel(p));
  return node;
}

/** @param {string|null} [rolled] id of the player whose dice should tumble */
function render(rolled = null) {
  clearNode(list);
  for (const p of state.players) list.append(card(p, p.id === rolled));
  gameActions.hidden = !state.players.length && !undo.length;
  undoBtn.disabled = !undo.length;
  previousBtn.hidden = !slot.previous(state);
  addBtn.classList.toggle('btn-primary', !state.players.length);
  for (const input of chartInputs) input.checked = input.value === (state.chart ?? 'printed');
  autoReroll.checked = Boolean(state.autoReroll);
}

// --- chart differences -----------------------------------------------------

function diffTable(caption, rows) {
  const body = el('tbody', {});
  for (const { from, to, printed, corrected } of rows) {
    body.append(el('tr', {},
      el('th', { scope: 'row' }, `${from} – ${to}`),
      el('td', {}, money(printed)),
      el('td', {}, money(corrected)),
      el('td', { class: corrected > printed ? 'rb-up' : 'rb-down' },
        `${corrected > printed ? '+' : '−'}${money(Math.abs(corrected - printed))}`)));
  }
  return el('table', { class: 'rb-diffs' }, el('caption', {}, `${caption} (${rows.length})`),
    el('thead', {}, el('tr', {}, ...['Trip', 'Printed', 'Corrected', 'Change'].map((h) => el('th', { scope: 'col' }, h)))),
    body);
}

/** Most differences share one cause, so they get a table of their own, listed
 *  by the other city. */
function renderDifferences() {
  const all = chartDifferences();
  const hub = 'San Diego';
  const isHub = (d) => d.from === hub || d.to === hub;
  document.getElementById('chart-diff-count').textContent = String(all.length);
  diffList.append(
    diffTable('Assorted trips', all.filter((d) => !isHub(d))),
    diffTable('San Diego trips', all.filter(isHub).map((d) => (d.from === hub ? d : { ...d, from: hub, to: d.from }))));
}

// --- wiring ----------------------------------------------------------------

async function remove(id) {
  const question = `Remove ${find(id).name}?`;
  if (await confirmDialog(question, { confirmText: 'Remove', danger: true })) commit(removePlayer(state, id));
}

addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  commit(addPlayer(state, { id: uid(), name: addName.value }));
  addName.value = '';
  addName.focus();
});

for (const input of chartInputs) {
  input.addEventListener('change', () => commit(setChart(state, input.value)));
}

autoReroll.addEventListener('change', () => commit(setAutoReroll(state, autoReroll.checked)));

undoBtn.addEventListener('click', () => {
  save(undo.pop());
  render();
  statusLine.textContent = 'Undone.';
});

previousBtn.addEventListener('click', () => {
  save(slot.reload());
  undo.length = 0;
  render();
  statusLine.textContent = 'Previous game reloaded.';
});

document.getElementById('new-btn').addEventListener('click', async () => {
  const question = 'Start a new game? Players stay, but their cities are cleared.';
  if (await confirmDialog(question, { confirmText: 'New game', danger: true })) commit(slot.renew(state));
});

renderDifferences();
render();
