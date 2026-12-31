/** The Game Tracker's setup dialog: who is playing, then what they are playing.
 *  DOM only. It returns the answers; app.js turns them into a game. */

import { el, toast, promptDialog } from '../shared/ui.js';
import { nameList, savedPicker } from '../shared/roster.js';
import { configFor } from '../shared/gamepresets.js';
import { cleanConfig, presetConfig, LIMITS, TrackerError } from '../shared/gametracker.js';

/**
 * @param {object} options
 * @param {{ name: string }[]|null} options.players starting roster; null edits
 *   the setup of a game already under way, which skips the first step
 * @param {string} options.name the game's name
 * @param {object} options.config categories may carry ids, which come back
 * @param {boolean} options.canCancel false when there is no game to go back to
 * @param {string} [options.cancelText]
 * @param {{ groups: object, presets: object }} options.library each with
 *   `saved()`, `save(name, value) → id`, `remove(id)`, and maybe `builtin()`
 * @param {() => string} options.makeId
 * @returns {Promise<{ name: string, players: { name: string }[]|null, config: object }|null>}
 */
export function setupDialog({ players, name, config, canCancel, cancelText = 'Cancel', library, makeId }) {
  return new Promise((resolve) => {
    const editing = players === null;
    let step = editing ? 'game' : 'players';
    let result = null;
    const title = el('h2', { class: 'setup-title', id: 'setup-title' });
    const dialog = el('dialog', { class: 'dialog setup', 'aria-labelledby': 'setup-title' }, title);
    /** Answer at once rather than on the `close` event, which a busy browser
     *  can deliver late, leaving a gap with neither dialog nor game. */
    const finish = (answer) => {
      result = answer;
      dialog.close();
      dialog.remove();
      resolve(answer);
    };
    const cancelButton = () =>
      el('button', { class: 'btn', type: 'button', hidden: !canCancel, onclick: () => dialog.close() }, cancelText);

    // Step 1: who is playing.
    const next = el('button', { class: 'btn btn-primary', type: 'button', onclick: () => { roster.take(); show('game'); } }, 'Next');
    const saveGroup = el('button', { class: 'btn btn-small', type: 'button' }, 'Save as group');
    const roster = nameList({
      items: players ?? [],
      placeholder: 'Player or team name',
      onChange: () => {
        next.disabled = !roster.ready();
        saveGroup.hidden = !roster.get().length;
      },
      onBlankEnter: () => show('game'),
    });
    const groups = savedPicker({
      label: 'Use a saved group…',
      source: library.groups,
      onPick: (group) => { roster.set(group.players.map((p) => ({ name: p }))); next.focus(); },
    });
    saveGroup.addEventListener('click', async () => {
      roster.take();
      const groupName = await promptDialog('Name this group', { confirmText: 'Save' });
      if (groupName) groups.refresh(library.groups.save(groupName, roster.get().map((p) => p.name)));
    });
    const playersStep = el('div', {},
      el('p', { class: 'setup-hint' }, 'Add them in turn order.'),
      groups.node, ...roster.nodes, saveGroup,
      el('div', { class: 'setup-actions' }, cancelButton(), next),
    );

    // Step 2: how the game is played.
    const start = el('button', { class: 'btn btn-primary', type: 'submit', form: 'setup-fields' }, editing ? 'Save changes' : 'Start game');
    const categories = nameList({
      placeholder: 'Add a score category',
      onChange: () => { start.disabled = !categories.ready(); },
    });
    const number = (max, placeholder) =>
      el('input', { type: 'number', min: 1, max, step: 1, inputmode: 'numeric', placeholder });
    const gameName = el('input', { type: 'text', autocomplete: 'off', spellcheck: 'false' });
    const rounds = number(LIMITS.rounds, 'No limit');
    const target = number(LIMITS.target, 'No target');
    const turns = number(LIMITS.turns, '1');
    const seconds = number(LIMITS.turnSeconds, 'No limit');
    const lowWins = el('input', { type: 'checkbox' });
    const rotateFirst = el('input', { type: 'checkbox' });
    const field = (label, control) => el('label', { class: 'setup-field' }, el('span', {}, label), control);

    const fill = (from) => {
      categories.set(from.categories.map((c) => (typeof c === 'string' ? { name: c } : c)));
      rounds.value = from.rounds ?? '';
      target.value = from.target ?? '';
      turns.value = from.turns ?? 1;
      seconds.value = from.turnSeconds ?? '';
      lowWins.checked = Boolean(from.lowWins);
      rotateFirst.checked = Boolean(from.rotateFirst);
    };
    /** The last preset picked, and the rounds it filled in. */
    let picked = null;
    const pickedRounds = () => String(configFor(picked.preset, roster.get().length).rounds ?? '');
    /** Follow a change of players, unless the rounds were edited since. */
    const refreshRounds = () => {
      if (!picked || rounds.value !== picked.rounds) return;
      picked.rounds = pickedRounds();
      rounds.value = picked.rounds;
    };
    /** The form as a valid config, or null after saying what is wrong. */
    const read = () => {
      categories.take();
      try {
        return cleanConfig({
          categories: categories.get(), turns: turns.value, rounds: rounds.value,
          target: target.value, turnSeconds: seconds.value,
          lowWins: lowWins.checked, rotateFirst: rotateFirst.checked,
        }, makeId);
      } catch (err) {
        if (!(err instanceof TrackerError)) throw err;
        toast(err.message);
        return null;
      }
    };
    const fields = el('form', { class: 'setup-fields', id: 'setup-fields' },
      field('Game name', gameName),
      field('Rounds', rounds), field('Play to (points)', target),
      field('Turns per round', turns), field('Seconds per turn', seconds),
      el('label', { class: 'setup-check' }, lowWins, 'Lowest score wins'),
      el('label', { class: 'setup-check' }, rotateFirst, 'First player rotates each round'),
    );
    fields.addEventListener('submit', (e) => {
      e.preventDefault();
      const answer = read();
      if (!answer) return;
      finish({ name: gameName.value.trim() || name, players: editing ? null : roster.get(), config: answer });
    });
    const presets = savedPicker({
      label: 'Use a preset…', builtinLabel: 'Popular games', savedLabel: 'Your presets',
      source: library.presets,
      onPick: (preset) => {
        fill(preset.config);
        picked = { preset, rounds: rounds.value };
        refreshRounds();
        gameName.value = preset.name;
        start.focus();
      },
    });
    const savePreset = el('button', { class: 'btn btn-small', type: 'button' }, 'Save as preset');
    savePreset.addEventListener('click', async () => {
      const answer = read();
      if (!answer) return;
      const presetName = await promptDialog('Name this preset', { value: gameName.value, confirmText: 'Save' });
      if (presetName) presets.refresh(library.presets.save(presetName, presetConfig(answer)));
    });
    const gameStep = el('div', {},
      // Mid-game, a preset would swap out the categories scores are filed under.
      ...(editing ? [] : [presets.node]),
      fields,
      el('h3', { class: 'setup-subtitle' }, 'Score categories'),
      ...categories.nodes, savePreset,
      el('div', { class: 'setup-actions' },
        editing ? cancelButton() : el('button', { class: 'btn', type: 'button', onclick: () => show('players') }, 'Back'),
        start),
    );
    dialog.append(playersStep, gameStep);

    function show(which) {
      step = which;
      playersStep.hidden = which !== 'players';
      gameStep.hidden = which !== 'game';
      title.textContent = editing ? 'Game setup' : which === 'players' ? 'Who is playing?' : 'What are you playing?';
      dialog.scrollTop = 0;
      if (which === 'game') refreshRounds();
      if (which === 'players') roster.focus();
      else start.focus({ preventScroll: true });
    }

    dialog.addEventListener('cancel', (e) => {
      if (step === 'game' && !editing) {
        e.preventDefault();
        show('players');
      } else if (!canCancel) e.preventDefault();
    });
    dialog.addEventListener('close', () => {
      // Browsers let a repeated Esc or back gesture override preventDefault.
      if (result) return;
      if (!canCancel) {
        dialog.showModal();
        show(step);
        return;
      }
      dialog.remove();
      resolve(null);
    });

    gameName.value = name;
    fill(config);
    roster.paint();
    document.body.append(dialog);
    dialog.showModal();
    show(step);
  });
}
