// TASK-CORPUS-ES-RECONCILE. Run from the repository root with
// OL_UD_ES_DIR=/path/to/UD_Spanish-GSD node --test tests/corpus-es-reconcile.test.mjs
// Only Boolean observations leave the parser. See docs/CORPUS-INTELLIGENCE.md.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';

const lower = text => text.toLocaleLowerCase('es');
const manifest = JSON.parse(readFileSync('corpora/derived/ud-es-gsd.json', 'utf8'));

function inspect(text, seen = new Set()) {
  let prev;
  for (const line of text.split(/\r?\n/)) {
    if (!line) { prev = undefined; continue; }
    if (line.startsWith('#')) continue;
    const [id, form, lemma, pos, , features] = line.split('\t');
    if (!/^\d+$/.test(id)) continue; // Ignore range headers and empty nodes.
    if (!pos || pos === '_' || pos === 'PUNCT' || pos === 'SYM') {
      prev = undefined; // Never create a pair by deleting punctuation.
      continue;
    }
    const key = lemma && lemma !== '_' ? lemma : form;
    const surface = lower(form);
    if (['gracias', 'por favor'].includes(lower(key))) seen.add('single key ignoring case');
    if (surface === 'por favor') seen.add('single word for the phrase');

    const plural = features.split('|').includes('Number=Plur');
    const pluralNoun = surface === 'gracias' && lemma === 'gracia' && pos === 'NOUN' && plural;
    if (pluralNoun) seen.add('plural noun with exact lemma');
    if (surface === 'gracias') {
      if (lemma === 'gracia' && !plural) {
        seen.add('exact lemma without plural marker');
      }
      if (lower(lemma) === 'gracia' && lemma !== 'gracia') seen.add('case variant of lemma');
      if (pos === 'PROPN') seen.add('proper noun tag');
    } else if (lemma === 'gracia') {
      seen.add('lemma also used for another form');
    }

    if (prev && prev.id + 1 === Number(id)) {
      if (prev.pluralNoun && surface === 'a') seen.add('plural noun before a');
      if (prev.surface === 'por' && surface === 'favor') {
        seen.add('adjacent words');
        if (prev.form === 'por' && form === 'favor') seen.add('literal lowercase pair');
        if (prev.lemma === 'por' && lemma === 'favor') seen.add('both component lemmas');
      }
    }
    prev = {id: Number(id), form, surface, lemma, pluralNoun};
  }
  return seen;
}

test('the reconciliation concerns exactly the two recorded misses at this source revision', () => {
  assert.equal(manifest.source.commit, '1b694f5c6bbeed3b130c6eeae75d70836a360832');
  assert.deepEqual(manifest.analysis.graphCrossCheck.missing, [
    {form: 'gracias', unitId: 'ES-LEX-GRACIAS'},
    {form: 'por favor', unitId: 'ES-LEX-PORFAVOR'},
  ]);
});

// Synthetic columns. No examples from the source corpus.
const row = (id, form, lemma, tag, features = '_') =>
  [id, form, lemma, tag, '_', features, '_', '_', '_', '_'].join('\t');

test('lemma, tag and plural evidence must coincide on the same word', () => {
  const match = row(1, 'Gracias', 'gracia', 'NOUN', 'Number=Plur');
  assert.deepEqual(inspect(match), new Set(['plural noun with exact lemma']));
  const separate = [
    row(1, 'gracias', 'gracia', 'NOUN'),
    row(2, 'Gracias', 'Gracia', 'PROPN', 'Number=Plur'),
    row(3, 'Gracias', '_', 'INTJ'),
  ];
  assert.deepEqual(inspect(separate.join('\n')), new Set([
    'exact lemma without plural marker', 'case variant of lemma',
    'proper noun tag', 'single key ignoring case',
  ]));
});

test('phrase checks respect word IDs, intervening punctuation and sentence boundaries', () => {
  const left = row(1, 'por', 'por', 'ADP');
  const right = row(2, 'favor', 'favor', 'NOUN');
  const pair = (...rows) => inspect(rows.join('\n'));
  assert.deepEqual(pair(left, row('1.1', 'x', 'x', 'X'), right),
    new Set(['adjacent words', 'literal lowercase pair', 'both component lemmas']));
  assert.deepEqual(pair(row(1, 'por favor', '_', 'X')),
    new Set(['single word for the phrase', 'single key ignoring case']));
  const third = row(3, 'favor', 'favor', 'NOUN');
  assert.equal(pair(left, row(2, ',', ',', 'PUNCT'), third).size, 0);
  assert.equal(pair(left, row(2, '?', '_', '_'), third).size, 0);
  assert.equal(pair(left, '', right).size, 0);
  assert.equal(pair(row('1-2', 'por', '_', '_'), row(1, 'x', 'x', 'X'), right).size, 0);
  assert.equal(pair(left, third).size, 0);
});

const source = process.env.OL_UD_ES_DIR;
test('reconcile both Spanish graph misses in the pinned UD sample', {
  skip: source === undefined && 'Set OL_UD_ES_DIR to the external Spanish-GSD checkout',
}, () => {
  assert.ok(source, 'OL_UD_ES_DIR must name a checkout');
  execFileSync(process.execPath, ['scripts/corpus-derive.mjs', '--source', source, '--check']);
  const seen = new Set();
  for (const {file} of manifest.analysis.inputs) inspect(readFileSync(join(source, file), 'utf8'), seen);
  assert.deepEqual(seen, new Set([
    'plural noun with exact lemma', 'exact lemma without plural marker',
    'case variant of lemma', 'proper noun tag', 'lemma also used for another form',
    'plural noun before a', 'adjacent words', 'both component lemmas',
  ]));
});
