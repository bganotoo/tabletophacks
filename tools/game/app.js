/** Game Tracker: thin DOM wiring over tools/shared/gametracker.js. Structural
 *  changes call render(); a score edit or clock tick only calls paint(), so
 *  typing across the grid is never interrupted by a rebuild. */

import * as T from '../shared/gametracker.js';
import { BUILTIN_PRESETS, saveNamed, removeSaved, loadGroups, loadPresets } from '../shared/gamepresets.js';
import { migrateLegacy } from '../shared/gamelegacy.js';
import { el, clearNode, toast, uid, confirmDialog } from '../shared/ui.js';
import { createStore } from '../shared/store.js';
import { showStorageNoticeOnce } from '../shared/notices.js';
import { setupDialog } from './setup.js';

const store = createStore(undefined, { onError: (e) => toast(e.message) });
const KEY = 'game';
const PRESETS_KEY = 'game-presets';
const GROUPS_KEY = 'game-groups';
const SOUND_KEY = 'game-sound';

const $ = (id) => document.getElementById(id);

let presets = loadPresets(store.get(PRESETS_KEY, null));
let groups = loadGroups(store.get(GROUPS_KEY, null));
let book = T.loadBook(store.get(KEY, null));
adoptLegacy();

const game = () => T.activeGame(book);

/** Bring over anything the old Score Tracker and Game Timer saved. The old
 *  keys go only once their contents are safely written under the new ones. */
function adoptLegacy() {
  const old = migrateLegacy({ score: store.get('score', null), timer: store.get('timer', null) }, uid);
  if (!old.moved.length) return;
  const nextBook = {
    activeId: openId(book) ?? old.activeId,
    games: [...old.games, ...book.games],
  };
  const nextPresets = old.presets.reduce(saveNamedApart, presets);
  if (old.games.length && !store.set(KEY, nextBook)) return;
  if (old.presets.length && !store.set(PRESETS_KEY, nextPresets)) return;
  if (old.moved.includes('timer') && store.get('timer-sound', true) === false) store.set(SOUND_KEY, false);
  for (const key of old.moved) store.remove(key);
  if (old.moved.includes('timer')) store.remove('timer-sound');
  book = nextBook;
  presets = nextPresets;
}

function openId(b) {
  return T.activeGame(b)?.id ?? null;
}

/** Add a preset without replacing one that happens to share its name. */
function saveNamedApart(list, preset) {
  const taken = new Set(list.map((p) => p.name.toLowerCase()));
  let name = preset.name;
  for (let n = 2; taken.has(name.toLowerCase()); n += 1) name = `${preset.name} (${n})`;
  return saveNamed(list, { ...preset, name });
}

// --- state changes ---------------------------------------------------------

/** Run a transition, persist it, and repaint. Returns false if it was refused. */
function commit(fn, { structural = true } = {}) {
  try {
    book = fn(book);
  } catch (err) {
    if (!(err instanceof T.TrackerError)) throw err;
    toast(err.message);
    if (structural) render(); // put a rejected edit's old text back
    return false;
  }
  if (store.set(KEY, book)) showStorageNoticeOnce(store);
  wasExpired = isExpired();
  if (structural) render();
  else paint();
  return true;
}

const play = (fn, options) => commit((b) => T.updateActive(b, fn), options);

const library = {
  groups: {
    saved: () => groups,
    save(name, players) {
      groups = saveNamed(groups, { id: uid(), name, players });
      store.set(GROUPS_KEY, groups);
      return groups.find((g) => g.name === name).id;
    },
    remove(id) {
      groups = removeSaved(groups, id);
      store.set(GROUPS_KEY, groups);
    },
  },
  presets: {
    builtin: () => BUILTIN_PRESETS.map((p) => ({ ...p, config: { ...T.DEFAULT_CONFIG, ...p.config } })),
    saved: () => presets,
    save(name, config) {
      presets = saveNamed(presets, { id: uid(), name, config });
      store.set(PRESETS_KEY, presets);
      return presets.find((p) => p.name === name).id;
    },
    remove(id) {
      presets = removeSaved(presets, id);
      store.set(PRESETS_KEY, presets);
    },
  },
};

/** Set up a new game, starting from the open one's players and rules so a
 *  rematch is two taps. */
async function newGame() {
  const last = game();
  const answer = await setupDialog({
    players: last ? last.players.map((p) => ({ name: p.name })) : [],
    name: T.nextGameName(book),
    config: last ? T.presetConfig(last) : T.DEFAULT_CONFIG,
    canCancel: Boolean(last),
    library,
    makeId: uid,
  });
  if (!answer) return;
  const players = answer.players.map((p) => ({ id: uid(), name: p.name }));
  const created = T.createGame({ id: uid(), name: answer.name, players, config: answer.config });
  commit((b) => T.addGame(b, created, Date.now()));
}

async function editSetup() {
  const before = game();
  const answer = await setupDialog({
    players: null, name: before.name, config: before, canCancel: true, library, makeId: uid,
  });
  if (!answer) return;
  let lost;
  try {
    lost = T.scoresLost(before, T.updateSetup(before, answer));
  } catch (err) {
    if (!(err instanceof T.TrackerError)) throw err;
    return toast(err.message);
  }
  const question = `This removes ${lost} score${lost === 1 ? '' : 's'} already entered. Continue?`;
  if (lost && !(await confirmDialog(question, { confirmText: 'Remove', danger: true }))) return;
  play((g) => T.updateSetup(g, answer));
}

// --- rendering -------------------------------------------------------------

/** Score inputs by "player|round.turn|category". The current turn's inputs
 *  appear both in the turn panel and in the grid, so each key holds a list. */
let scoreInputs = new Map();
let playerNodes = new Map();

function scoreInput(g, player, slot, category) {
  const key = `${player.id}|${slot.round}.${slot.turn}|${category.id}`;
  const input = el('input', {
    type: 'number', step: 'any', class: 'gt-score',
    'aria-label': `${player.name}, ${slotLabel(g, slot)}, ${category.name}`,
    value: T.getScore(g, player.id, slot, category.id) ?? '',
  });
  // Live, not on blur: totals follow the typing and nothing typed is lost.
  input.addEventListener('input', () => {
    play((now) => T.setScore(now, player.id, slot, category.id, input.value), { structural: false });
    for (const twin of scoreInputs.get(key)) if (twin !== input) twin.value = input.value;
  });
  scoreInputs.set(key, [...(scoreInputs.get(key) ?? []), input]);
  return input;
}

function slotLabel(g, { round, turn }) {
  return g.turns > 1 ? `Round ${round}, turn ${turn}` : `Round ${round}`;
}

function render() {
  const g = game();
  $('play').hidden = !g;
  if (!g) return;
  scoreInputs = new Map();
  playerNodes = new Map();

  const select = $('game-select');
  clearNode(select);
  for (const each of book.games) select.append(el('option', { value: each.id }, each.name));
  select.value = g.id;

  const slot = { round: g.round, turn: g.turn };
  const active = g.players[g.activeIndex];
  $('round').textContent = g.rounds ? `Round ${g.round} of ${g.rounds}` : `Round ${g.round}`;
  $('target').textContent = g.target === null ? '' : `Playing to ${g.target}`;
  $('target').hidden = g.target === null;
  $('turn').textContent = g.turns > 1 ? `Turn ${g.turn} of ${g.turns}` : '';
  $('turn').hidden = g.turns === 1;

  const entry = $('turn-scores');
  clearNode(entry);
  if (!g.over) {
    for (const c of g.categories) {
      entry.append(el('label', { class: 'gt-entry' }, el('span', {}, c.name), scoreInput(g, active, slot, c)));
    }
  }
  for (const id of ['readout', 'readout-label', 'end-turn', 'toggle', 'reset-clock', 'end-round']) $(id).hidden = g.over;
  $('toggle').textContent = g.running ? 'Pause clock' : 'Start clock';
  $('back').disabled = !T.canGoBack(g);

  clearNode($('grid')).append(scoreTable(g));
  paint();
  const current = $('grid').querySelector('.gt-now');
  if (current) {
    const [wrap, sticky] = [$('grid'), $('grid').querySelector('.gt-player')];
    if (current.offsetLeft + current.offsetWidth > wrap.scrollLeft + wrap.clientWidth ||
        current.offsetLeft - sticky.offsetWidth < wrap.scrollLeft) {
      wrap.scrollLeft = current.offsetLeft - sticky.offsetWidth;
    }
  }
}

/** One row per player; one column per category for each round and turn so far. */
function scoreTable(g) {
  const slots = T.slots(g);
  const isNow = (s) => !g.over && s.round === g.round && s.turn === g.turn;
  const named = g.categories.length > 1 || g.categories[0].name !== T.DEFAULT_CONFIG.categories[0];
  const top = el('tr', {}, el('th', { class: 'gt-player', rowspan: named ? 2 : 1, scope: 'col' }, 'Player'));
  for (const s of slots) {
    top.append(el('th', { colspan: g.categories.length, scope: 'colgroup', class: isNow(s) ? 'gt-now' : '' }, slotLabel(g, s)));
  }
  const head = el('thead', {}, top);
  if (named) {
    const row = el('tr', {});
    for (const s of slots) {
      for (const c of g.categories) row.append(el('th', { scope: 'col', class: isNow(s) ? 'gt-now gt-cat' : 'gt-cat' }, c.name));
    }
    head.append(row);
  }
  const body = el('tbody', {});
  g.players.forEach((p, i) => {
    const row = el('tr', { class: i === g.activeIndex && !g.over ? 'gt-active' : '' }, playerCell(g, p, i));
    for (const s of slots) {
      for (const c of g.categories) row.append(el('td', { class: isNow(s) ? 'gt-now' : '' }, scoreInput(g, p, s, c)));
    }
    body.append(row);
  });
  return el('table', { class: 'gt-table' }, head, body);
}

function playerCell(g, p, i) {
  const name = el('input', {
    type: 'text', class: 'quiet-input', value: p.name, 'aria-label': 'Player name', autocomplete: 'off', spellcheck: 'false',
  });
  name.addEventListener('change', () => play((now) => T.renamePlayer(now, p.id, name.value)));
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });
  const total = el('span', { class: 'gt-total', title: 'Total score' });
  const time = el('span', { class: 'gt-time', title: 'Total time on turns' });
  const cell = el('th', { class: 'gt-player', scope: 'row' },
    el('div', { class: 'gt-player-line' }, name, total),
    el('div', { class: 'gt-player-line' }, time,
      el('button', { class: 'btn btn-small', 'aria-label': `Move ${p.name} up`, disabled: i === 0, onclick: () => play((now) => T.movePlayer(now, p.id, -1)) }, '↑'),
      el('button', { class: 'btn btn-small', 'aria-label': `Move ${p.name} down`, disabled: i === g.players.length - 1, onclick: () => play((now) => T.movePlayer(now, p.id, 1)) }, '↓'),
      el('button', { class: 'btn btn-small btn-danger', 'aria-label': `Remove ${p.name}`, disabled: g.players.length === 1, onclick: () => dropPlayer(p) }, '✕'),
    ),
  );
  playerNodes.set(p.id, { cell, total, time });
  return cell;
}

async function dropPlayer(p) {
  const hasScores = Object.keys(game().scores[p.id] ?? {}).length > 0;
  if (hasScores && !(await confirmDialog(`Remove ${p.name} and their scores?`, { confirmText: 'Remove', danger: true }))) return;
  play((g) => T.removePlayer(g, p.id));
}

const nameTheWinners = new Intl.ListFormat('en', { type: 'conjunction' });

/** Refresh totals, leaders, and clocks in place. Safe to run on a timer. */
function paint() {
  const g = game();
  if (!g) return;
  const now = Date.now();
  const leading = T.leaders(g);
  for (const p of g.players) {
    const nodes = playerNodes.get(p.id);
    nodes.total.textContent = String(T.playerTotal(g, p.id));
    nodes.time.textContent = T.formatClock(T.playerTotalMs(g, p.id, now));
    nodes.cell.classList.toggle('gt-leader', leading.includes(p));
  }

  // Here, not in render(): typing a score can reach the target.
  $('end-round').textContent = T.isLastRound(g) ? 'Finish game' : 'Next round';

  const names = nameTheWinners.format(leading.map((p) => p.name));
  $('active-name').textContent = !g.over
    ? g.players[g.activeIndex].name
    : leading.length === 0 ? 'Game over' : leading.length === 1 ? `${names} wins!` : `${names} tie!`;

  const remaining = T.turnRemainingMs(g, now);
  $('readout').textContent = remaining === null ? T.formatClock(T.turnElapsedMs(g, now)) : T.formatCountdown(remaining);
  $('readout-label').textContent = remaining === null ? 'elapsed' : 'remaining';

  const expired = isExpired();
  $('turn-panel').classList.toggle('over', expired);
  if (expired && !wasExpired && g.running && $('sound').checked) beep();
  wasExpired = expired;
}

/** Expired as of the last paint, so the beep marks the moment, not every tick
 *  after it, and a reload into an expired turn stays quiet. */
let wasExpired = isExpired();
function isExpired() {
  const g = game();
  return Boolean(g) && T.isExpired(g, Date.now());
}

let audioCtx = null;
function beep() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, audioCtx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.36);
  } catch {
    /* audio unavailable — the red panel still shows it */
  }
}

// --- wiring ----------------------------------------------------------------

$('turn-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const typing = $('turn-scores').contains(document.activeElement);
  play((g) => T.endTurn(g, Date.now()));
  // Keep a keyboard scorer typing; don't pop a phone's keypad for a tapper.
  if (typing) $('turn-scores').querySelector('input')?.focus();
});
$('back').addEventListener('click', () => play((g) => T.goBack(g, Date.now())));
$('toggle').addEventListener('click', () => play((g) => T.toggleClock(g, Date.now())));
$('reset-clock').addEventListener('click', () => play((g) => T.resetClock(g, Date.now())));
$('end-round').addEventListener('click', () => play((g) => T.endRound(g, Date.now())));

$('game-select').addEventListener('change', (e) => commit((b) => T.selectGame(b, e.target.value, Date.now())));
$('new-game').addEventListener('click', newGame);
$('edit-setup').addEventListener('click', editSetup);
$('delete-game').addEventListener('click', async () => {
  if (!(await confirmDialog(`Delete “${game().name}” and its scores?`, { confirmText: 'Delete', danger: true }))) return;
  commit((b) => T.removeGame(b, b.activeId));
  if (!game()) newGame();
});

$('add-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('add-name');
  if (!input.value.trim()) return;
  play((g) => T.addPlayer(g, { id: uid(), name: input.value }));
  input.value = '';
  input.focus();
});

$('sound').checked = store.get(SOUND_KEY, true) !== false;
$('sound').addEventListener('change', () => store.set(SOUND_KEY, $('sound').checked));

render();
setInterval(paint, 250);
if (!game()) newGame();
