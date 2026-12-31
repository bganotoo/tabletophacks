/** Smash Up Randomizer: thin DOM wiring over smashup.js, where the tested logic
 *  lives. Two screens on one page: the pairings, and #settings. */

import {
  DIFFICULTIES, PLAYER_COUNTS, balance, dealLineups, enabledFactions, faction, newDeal, readState, rollNames, setAllSets,
  setupFor, toggleFaction, toggleSet,
} from './smashup.js';
import { SETS } from './data.js';
import { pairNames } from './names.js';
import { RNG } from '../../gen/rng.js';
import { el, clearNode, toast } from '../../tools/shared/ui.js';
import { createStore } from '../../tools/shared/store.js';

const store = createStore(undefined, { onError: (e) => toast(e.message) });
const KEY = 'smashup';
const newSeed = () => new RNG().int(0, 0xffffffff);

const byId = (id) => document.getElementById(id);
const dealView = byId('deal-view');
const settingsView = byId('settings-view');
const options = byId('options');
const pairList = byId('pairs');
const setupNote = byId('setup-note');
const setList = byId('sets');
const previousBtn = byId('previous-btn');
const playerInputs = [...document.querySelectorAll('input[name="players"]')];

const saved = store.get(KEY, null);
/** The line-ups from the last visit, until they are reloaded. */
let previous = saved && readState(saved, newSeed());
let state = previous ? newDeal(previous, newSeed()) : readState(null, newSeed());
let lineups = [];

function save(next) {
  state = next;
  store.set(KEY, state);
}

// --- pairings --------------------------------------------------------------

/** Five pips, for difficulty and power alike. */
function meter(label, value, text) {
  const pips = el('span', { class: 'su-pips', 'aria-hidden': 'true' });
  for (let i = 1; i <= 5; i++) {
    pips.append(el('span', { class: value >= i ? 'su-full' : value >= i - 0.5 ? 'su-half' : '' }));
  }
  return el('div', { class: 'su-meter' }, el('dt', {}, label), el('dd', {}, pips, text));
}

/** The name, its alternatives, and a button that swaps both in place. */
function nameBlock(pair) {
  const heading = el('h2', { class: 'su-name' });
  const others = el('p', { class: 'su-alts' });
  const show = () => {
    const [name, ...rest] = pairNames(pair.key, state.seed, state.rolls[pair.key]);
    heading.textContent = name;
    others.textContent = `or ${rest.join(', ')}`;
  };
  show();
  const label = `New names for ${pair.factions.map((f) => f.name).join(' and ')}`;
  return el('div', { class: 'su-naming' },
    el('div', { 'aria-live': 'polite' }, heading, others),
    el('button', {
      class: 'btn su-refresh', type: 'button', title: 'New names', 'aria-label': label,
      onclick: () => { save(rollNames(state, pair.key)); show(); },
    }, '↻'));
}

function pairCard(pair) {
  const [a, b] = pair.factions;
  return el('li', { class: 'su-card' },
    nameBlock(pair),
    el('p', { class: 'su-factions' }, a.name, el('span', {}, ' + '), b.name),
    el('dl', { class: 'su-meters' },
      meter('Difficulty', pair.difficulty, DIFFICULTIES[pair.difficulty]),
      meter('Power', pair.power / 2, `${pair.power.toFixed(1)} of 10`)),
    el('h3', {}, 'Strategy'),
    ...pair.combos.map((text) => el('p', {}, text)),
    el('p', { class: 'su-caution' }, el('strong', {}, 'Watch out: '), pair.caution),
    el('h3', {}, 'Each half'),
    ...pair.factions.map((f) => el('p', {}, el('strong', {}, `${f.name}: `), f.plan)));
}

function showOption(index) {
  const chosen = Math.min(index, lineups.length - 1);
  [...options.children].forEach((node, i) => node.setAttribute('aria-pressed', String(i === chosen)));
  clearNode(pairList);
  clearNode(setupNote);
  if (chosen < 0) return;
  pairList.append(...lineups[chosen].pairs.map(pairCard));
  const decks = setupFor(lineups[chosen]);
  if (decks.length) setupNote.append(`This line-up also needs ${decks.join(' and ')}.`);
}

function renderDeal() {
  const pool = enabledFactions(state);
  for (const input of playerInputs) input.checked = Number(input.value) === state.players;
  byId('pool-count').textContent = ` (${pool.length})`;
  lineups = dealLineups(pool, state.players, new RNG(state.seed));
  clearNode(options);
  options.append(...lineups.map((lineup, i) =>
    el('button', {
      class: 'su-option', type: 'button',
      onclick: () => { save({ ...state, option: i }); showOption(i); },
    }, el('strong', {}, `Option ${i + 1}`), el('span', {}, balance(lineup.gap)))));
  showOption(state.option);
  // Other factions would deal other line-ups from the same seed.
  previousBtn.hidden = !previous || state.sets !== previous.sets || state.off !== previous.off;
  byId('deal-btn').disabled = !lineups.length;
  if (!lineups.length) {
    const need = state.players * 2;
    pairList.append(el('li', { class: 'su-card' },
      el('h2', { class: 'su-name' }, 'Not enough factions'),
      el('p', {}, `${state.players} players need ${need} factions, and ${pool.length} ${pool.length === 1 ? 'is' : 'are'} switched on.`),
      el('a', { class: 'btn btn-primary', href: '#settings' }, 'Choose sets and factions')));
  }
}

const deal = (changes = {}) => {
  save(newDeal(state, newSeed(), changes));
  renderDeal();
};

// --- settings --------------------------------------------------------------

/** Checkboxes are built once and then only updated, so focus stays put. */
const setBoxes = new Map();
const factionBoxes = [];

function checkbox(label, onToggle) {
  const input = el('input', { type: 'checkbox', onchange: () => { save(onToggle(input.checked)); syncSettings(); } });
  return { input, label: el('label', { class: 'su-check' }, input, el('span', {}, label)) };
}

function buildSettings() {
  for (const set of SETS) {
    const box = checkbox(set.name, (on) => toggleSet(state, set.id, on));
    box.label.append(el('span', { class: 'su-year' }, String(set.year)));
    setBoxes.set(set.id, box.input);
    const members = set.factions.map((id) => {
      const member = checkbox(faction(id).name, (on) => toggleFaction(state, id, on));
      factionBoxes.push({ id, set: set.id, input: member.input });
      return member.label;
    });
    setList.append(el('div', { class: 'su-set', role: 'group', 'aria-label': set.name },
      box.label, el('div', { class: 'su-members' }, ...members)));
  }
}

function syncSettings() {
  for (const [id, input] of setBoxes) input.checked = state.sets.includes(id);
  for (const { id, set, input } of factionBoxes) {
    input.disabled = !state.sets.includes(set);
    input.checked = !input.disabled && !state.off.includes(id);
  }
  const count = enabledFactions(state).length;
  byId('settings-count').textContent = `${count} ${count === 1 ? 'faction' : 'factions'} in play`;
}

// --- wiring ----------------------------------------------------------------

function route({ focus = true } = {}) {
  const settings = location.hash === '#settings';
  dealView.hidden = settings;
  settingsView.hidden = !settings;
  if (settings) syncSettings();
  else renderDeal();
  if (!focus) return;
  window.scrollTo(0, 0);
  (settings ? byId('settings-heading') : byId('deal-btn')).focus({ preventScroll: true });
}

for (const input of playerInputs) {
  input.addEventListener('change', () => {
    const players = Number(input.value);
    if (PLAYER_COUNTS.includes(players)) deal({ players });
  });
}
byId('deal-btn').addEventListener('click', () => deal());
previousBtn.addEventListener('click', () => {
  save(previous);
  previous = null;
  renderDeal();
  byId('deal-btn').focus({ preventScroll: true });
});
byId('all-sets-btn').addEventListener('click', () => { save(setAllSets(state, true)); syncSettings(); });
byId('base-only-btn').addEventListener('click', () => { save(setAllSets(state, false)); syncSettings(); });
byId('enable-all-btn').addEventListener('click', () => { save({ ...state, off: [] }); syncSettings(); });
window.addEventListener('hashchange', () => route());

buildSettings();
// Save the deal at once: it may be played without another tap here.
save(state);
route({ focus: false });
