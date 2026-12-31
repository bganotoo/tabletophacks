/** Form pieces for saying who is playing: an editable list of names, and a menu
 *  of saved ones. Styled by the `.setup-` rules in tools.css. DOM only. */

import { el, clearNode, confirmDialog } from './ui.js';

/**
 * An editable, ordered list of names: type, Enter, type, Enter. Rows can be
 * renamed in place, moved up or down, and removed. Items keep any `id` they came with.
 */
export function nameList({ items = [], placeholder, onChange, onBlankEnter }) {
  let entries = items.map((item) => ({ ...item }));
  const input = el('input', {
    type: 'text', class: 'setup-input', placeholder, 'aria-label': placeholder,
    autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'next',
  });
  const list = el('ol', { class: 'setup-list' });
  const form = el('form', { class: 'setup-add' }, input, el('button', { class: 'btn', type: 'submit' }, 'Add'));

  const paint = () => {
    clearNode(list);
    entries.forEach((entry, i) => {
      const name = el('input', {
        type: 'text', class: 'quiet-input', value: entry.name, 'aria-label': `Name ${i + 1}`,
        autocomplete: 'off', spellcheck: 'false',
      });
      name.addEventListener('change', () => {
        entry.name = name.value.trim() || entry.name;
        name.value = entry.name;
      });
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); input.focus(); } });
      const last = entries.length - 1;
      /** Focus stays on the arrow, or its opposite once the entry is at an end. */
      const move = (by) => {
        entries.splice(i + by, 0, ...entries.splice(i, 1));
        paint();
        const [up, down] = list.children[i + by].querySelectorAll('.setup-move');
        const [arrow, other] = by < 0 ? [up, down] : [down, up];
        (arrow.disabled ? other : arrow).focus();
      };
      const arrow = (by, label, symbol, disabled) => el('button', {
        class: 'btn btn-small setup-move', type: 'button', 'aria-label': `Move ${entry.name} ${label}`, disabled, onclick: () => move(by),
      }, symbol);
      const drop = () => { entries.splice(i, 1); paint(); input.focus(); };
      list.append(el('li', {},
        name,
        arrow(-1, 'up', '↑', i === 0),
        arrow(1, 'down', '↓', i === last),
        el('button', { class: 'btn btn-small', type: 'button', 'aria-label': `Remove ${entry.name}`, onclick: drop }, '✕'),
      ));
    });
    list.hidden = !entries.length;
    onChange();
  };
  /** Move the typed name into the list. @returns {boolean} false when blank */
  const take = () => {
    const name = input.value.trim();
    input.value = '';
    if (!name) return false;
    entries.push({ name });
    paint();
    list.lastElementChild.scrollIntoView({ block: 'nearest' });
    return true;
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (take() || !entries.length || !onBlankEnter) input.focus();
    else onBlankEnter();
  });
  input.addEventListener('input', () => onChange());

  return {
    nodes: [form, list],
    paint,
    take,
    focus: () => input.focus(),
    /** A name typed but not yet added is enough to continue. */
    ready: () => entries.length > 0 || input.value.trim() !== '',
    /** How many there are, with a name typed but not yet added. */
    count: () => entries.length + (input.value.trim() ? 1 : 0),
    get: () => entries.map((entry) => ({ ...entry })),
    set: (next) => { entries = next.map((entry) => ({ ...entry })); paint(); },
  };
}

/** "Load a saved thing" menu with a delete button for the user's own entries.
 *  @param {{ builtin?: () => object[], saved: () => object[], remove: (id: string) => void }} source */
export function savedPicker({ label, builtinLabel = '', savedLabel = '', source, onPick }) {
  const select = el('select', { 'aria-label': label });
  const remove = el('button', { class: 'btn btn-small', type: 'button' }, 'Delete');
  const node = el('div', { class: 'setup-saved' }, select, remove);
  const option = (entry, value) => el('option', { value }, entry.name);
  const chosen = () => {
    const [kind, key] = [select.value.slice(0, 1), select.value.slice(1)];
    if (kind === 'b') return source.builtin()[Number(key)];
    return source.saved().find((e) => e.id === key);
  };
  const refresh = (selectedId = null) => {
    const builtin = source.builtin?.() ?? [];
    const saved = source.saved();
    clearNode(select);
    select.append(el('option', { value: '' }, label));
    const mine = saved.map((e) => option(e, `s${e.id}`));
    if (builtin.length) {
      select.append(el('optgroup', { label: builtinLabel }, ...builtin.map((e, i) => option(e, `b${i}`))));
      if (mine.length) select.append(el('optgroup', { label: savedLabel }, ...mine));
    } else select.append(...mine);
    select.value = selectedId ? `s${selectedId}` : '';
    remove.hidden = !selectedId;
    node.hidden = !builtin.length && !saved.length;
  };
  select.addEventListener('change', () => {
    remove.hidden = !select.value.startsWith('s');
    const entry = chosen();
    if (entry) onPick(entry);
  });
  remove.addEventListener('click', async () => {
    const entry = chosen();
    if (!entry || !(await confirmDialog(`Delete “${entry.name}”?`, { confirmText: 'Delete', danger: true }))) return;
    source.remove(entry.id);
    refresh();
  });
  refresh();
  return { node, refresh };
}
