import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { surfaceTones } from '../dist/packages/speech-core/src/sandhi.js';
import { tokenizeWithSpec } from '../dist/packages/language-intelligence/src/index.js';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const graph = read('languages/zh/graph.json');
const spec = read('languages/zh/spec.json');
const demo = read('examples/mandarin-demo.json');
const rows = read('science/fixtures/mandarin-segmentation.json');
const forms = new Map(graph.units.map(unit => [unit.id, unit.form.normalize('NFC')]));
const size = text => Array.from(text).length;
const dictionary = [...forms.values()].sort((a, b) => size(b) - size(a));

function longestFirst(text) {
  assert.ok(dictionary.every(Boolean), 'empty dictionary entry would prevent progress');
  const tokens = [];
  while (text) {
    const token = dictionary.find(form => text.startsWith(form)) ?? String.fromCodePoint(text.codePointAt(0));
    tokens.push(token);
    text = text.slice(token.length);
  }
  return tokens;
}

function cuts(text, tokens) {
  assert.equal(tokens.join(''), text, 'cannot align tokens to the original surface');
  assert.ok(tokens.every(Boolean), 'empty tokens would introduce duplicate or edge cuts');
  let offset = 0;
  return tokens.slice(0, -1).map(token => offset += size(token));
}

const tokenize = mode => text => tokenizeWithSpec({
  ...spec, tokenization: { ...spec.tokenization, mode }
}, text).tokens;

test('RES-ZH-02 compares internal cuts against six synthetic concatenations', t => {
  // Screen whole strings, including punctuation-free versions of the examples.
  const seen = new Set([
    ...forms.values(),
    ...graph.constructions.flatMap(c => [...c.examples, ...c.counterexamples, ...c.slots.flatMap(s => s.examples)]),
    ...demo.units.map(u => u.form),
    ...demo.exercises.flatMap(e => [...e.answers, ...(e.errorPatterns ?? []).flatMap(p => p.answers)])
  ].map(text => text.normalize('NFC').replace(/[\p{P}\s]/gu, '')));
  assert.equal(rows.length, 6);
  const cases = rows.map(ids => {
    const units = ids.map(id => forms.get(id));
    assert.ok(units.every(Boolean), 'expected known, non-empty graph forms');
    const text = units.join('').normalize('NFC');
    assert.ok(!seen.has(text), 'repeated or previously seen surface ' + text);
    seen.add(text);
    return { text, joins: cuts(text, units) };
  });

  assert.equal(spec.tokenization.mode, 'word-segmenter');
  const methods = { whitespace: tokenize('whitespace'), character: tokenize('character'), longestFirst };
  const locale = spec.targetLanguage;
  let resolvedLocale = null;
  let wordVsWhitespaceDisagreements = null;
  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(locale, { granularity: 'word' });
    resolvedLocale = segmenter.resolvedOptions().locale;
    methods.word = text => {
      const { tokens } = tokenizeWithSpec(spec, text);
      // The unpunctuated inputs should retain every segment, irrespective of how ICU splits them.
      assert.deepEqual(tokens, Array.from(segmenter.segment(text), part => part.segment));
      return tokens;
    };
    wordVsWhitespaceDisagreements = 0;
  }
  t.diagnostic(JSON.stringify({ node: process.version, icu: process.versions.icu, locale, resolvedLocale }));

  const totals = {};
  for (const { text, joins } of cases) {
    const predictions = {};
    for (const [name, predict] of Object.entries(methods)) {
      const actual = cuts(text, predict(text));
      predictions[name] = actual;
      const tp = actual.filter(offset => joins.includes(offset)).length;
      const total = totals[name] ??= { exact: 0, tp: 0, fp: 0, fn: 0 };
      total.tp += tp;
      total.fp += actual.length - tp;
      total.fn += joins.length - tp;
      if (tp === joins.length && tp === actual.length) total.exact++;
    }
    if (predictions.word && !isDeepStrictEqual(predictions.word, predictions.whitespace)) wordVsWhitespaceDisagreements++;
    t.diagnostic(JSON.stringify({ text, joins, ...predictions }));
  }
  t.diagnostic(JSON.stringify({ totals, wordVsWhitespaceDisagreements }));
  // The graph supplies both dictionary and joins. ICU's dictionary can vary across runtimes.
  assert.deepEqual(totals.whitespace, { exact: 0, tp: 0, fp: 0, fn: 12 });
  assert.deepEqual(totals.character, { exact: 0, tp: 12, fp: 12, fn: 0 });
  assert.deepEqual(totals.longestFirst, { exact: 6, tp: 12, fp: 0, fn: 0 });
});

test('unknowns advance by one code point, even outside the BMP', () => {
  const text = '𠀀𠀀你好';
  const tokens = longestFirst(text);
  assert.deepEqual(tokens, ['𠀀', '𠀀', '你好']);
  assert.deepEqual(cuts(text, tokens), [1, 2]);
});

test('word-like filtering can discard punctuation and invalidate offsets', t => {
  if (typeof Intl.Segmenter !== 'function') return t.skip('Intl.Segmenter unavailable');
  const text = graph.constructions.find(c => c.id === 'ZH-CXN-GREET-NAME').examples[0];
  const { tokens } = tokenizeWithSpec(spec, text);
  assert.ok(text.includes('，'));
  assert.equal(tokens.join(''), text.replace('，', ''));
  assert.throws(() => cuts(text, tokens), /original surface/);
  t.diagnostic(JSON.stringify({ text, tokens }));
});

test('without Intl.Segmenter the reported word mode can conceal whitespace fallback', () => {
  const original = Object.getOwnPropertyDescriptor(Intl, 'Segmenter');
  try {
    if (original) Intl.Segmenter = undefined;
    const { mode, tokens } = tokenizeWithSpec(spec, '你好吗？ 谢谢。');
    assert.equal(mode, 'word-segmenter');
    assert.deepEqual(tokens, ['你好吗？', '谢谢。']);
  } finally {
    if (original) Object.defineProperty(Intl, 'Segmenter', original);
  }
});

test('a hypothetical contextual tone can add a tone key while preserving one unit ID', () => {
  const { id, pronunciation, senseIds } = graph.units.find(u => u.id === 'ZH-LEX-NIHAO');
  assert.deepEqual(pronunciation.tones, ['3', '3']);
  assert.ok(senseIds.length > 1, 'a form match alone cannot select a sense');
  const lexical = { id, tones: pronunciation.tones };
  const unknown = { id, tones: null };
  // Explicit contexts for the existing planning helper. The surface alone supplies neither.
  const plan = boundaryAfter => {
    const tones = surfaceTones([
      { tone: Number(lexical.tones[0]), boundaryAfter }, { tone: Number(lexical.tones[1]) }
    ]).map(t => t.expected);
    return tones.includes(null) ? null : tones.map(String);
  };
  const withinOneDomain = { id, tones: plan(false) };
  const separateDomains = { id, tones: plan(true) };
  assert.deepEqual(withinOneDomain.tones, ['2', '3']);
  assert.deepEqual(separateDomains.tones, lexical.tones);
  function counts(records) {
    return {
      units: new Set(records.map(r => r.id)).size,
      toneKeys: new Set(records.filter(r => r.tones !== null).map(r => JSON.stringify([r.id, r.tones]))).size
    };
  }
  assert.deepEqual(counts([lexical, unknown]), { units: 1, toneKeys: 1 });
  assert.deepEqual(counts([lexical, separateDomains]), { units: 1, toneKeys: 1 });
  assert.deepEqual(counts([lexical, withinOneDomain]), { units: 1, toneKeys: 2 });
});
