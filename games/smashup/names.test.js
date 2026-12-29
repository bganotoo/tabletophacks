import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTIONS } from './data.js';
import { SPECIALS, WORDS } from './words.js';
import { NAMES_SHOWN, pairNames } from './names.js';
import { pairKey } from './smashup.js';

const IDS = FACTIONS.map((f) => f.id);
const KEYS = IDS.flatMap((a, i) => IDS.slice(i + 1).map((b) => pairKey(a, b)));
const rolls = (key, seed, count) => Array.from({ length: count }, (_, roll) => pairNames(key, seed, roll));

test('every faction has a full set of single words', () => {
  assert.deepEqual(Object.keys(WORDS).sort(), [...IDS].sort());
  for (const [id, words] of Object.entries(WORDS)) {
    assert.deepEqual(Object.keys(words), ['pre', 'suf', 'adj', 'noun', 'thing', 'verb'], id);
    for (const [kind, list] of Object.entries(words)) {
      const entries = list.split(' ');
      assert.ok(entries.length >= 2, `${id} ${kind}`);
      assert.equal(new Set(entries).size, entries.length, `${id} ${kind}`);
      const shape = kind === 'suf' ? /^[b-df-hj-np-tv-z][a-z]+$/ : /^[A-Z][A-Za-z’-]+$/;
      for (const word of entries) assert.match(word, shape, `${id} ${kind}`);
    }
  }
});

test('hand-picked names are short and use real, sorted pairs', () => {
  for (const [key, name] of Object.entries(SPECIALS)) {
    assert.ok(KEYS.includes(key), key);
    assert.ok(name.split(' ').length <= 3, name);
    assert.ok(rolls(key, 1, 12).flat().includes(name), `${name} is never offered`);
  }
});

test('every pair offers different, clean names on every refresh', () => {
  for (const key of KEYS) {
    const names = rolls(key, 1, 12).flat();
    assert.equal(names.length, 12 * NAMES_SHOWN, key);
    assert.equal(new Set(names).size, names.length, key);
    for (const name of names) assert.doesNotMatch(name, /[~{}]|undefined|\s{2}/, key);
  }
});

test('one-word names lead', () => {
  const headings = KEYS.map((key) => pairNames(key, 1)[0]);
  const single = headings.filter((name) => !name.includes(' '));
  assert.ok(single.length > headings.length * 0.55, `${single.length} of ${headings.length}`);
});

test('ninjas and dinosaurs can be Ninjasaurs', () => {
  assert.ok([1, 2, 3].some((seed) => rolls('dinosaurs+ninjas', seed, 12).flat().includes('Ninjasaurs')));
});

test('names repeat for the same seed, change with it, and survive any roll count', () => {
  assert.deepEqual(pairNames('ninjas+robots', 5, 2), pairNames('ninjas+robots', 5, 2));
  assert.notDeepEqual(pairNames('ninjas+robots', 5), pairNames('ninjas+robots', 6));
  assert.equal(pairNames('ninjas+robots', 5, Number.MAX_SAFE_INTEGER).length, NAMES_SHOWN);
});

test('no blend spells something rude across the join', () => {
  const rude = /spook|boob|cock|dick|fuc|cunt|slut|porn|sex|coon|fag|nigg|shit|piss|rape(?!n)|nazi|jew/i;
  for (const a of IDS) {
    for (const b of IDS) {
      if (a === b) continue;
      for (const pre of WORDS[a].pre.split(' ')) {
        for (const suf of WORDS[b].suf.split(' ')) assert.doesNotMatch(pre + suf, rude);
      }
    }
  }
});
