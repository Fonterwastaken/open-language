import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validatePack } from '../dist/packages/language-ir/src/index.js';
import { evaluate } from '../dist/packages/learning-runtime/src/index.js';
import {
  PlacementSession,
  playableWithoutMic,
} from '../dist/packages/learner-experience/src/placement.js';

const raw = JSON.parse(await readFile(new URL('../examples/mandarin-demo.json', import.meta.url), 'utf8'));
const pack = validatePack(raw);
const NOW = 1_800_000_000_000;
let tick = 0;
const session = (opts = {}) =>
  new PlacementSession(pack, { now: () => NOW + (tick++) * 1000, ...opts });

function answerCorrectly(s) {
  const ex = s.nextExercise();
  assert.ok(ex, 'expected a next exercise');
  const correct = evaluate(pack, ex, ex.answers[0]);
  assert.equal(correct, true);
  s.record(ex, correct);
  return ex;
}

test('playableWithoutMic excludes assessment exercises', () => {
  const assess = pack.exercises.find((e) => e.partition === 'assessment');
  assert.ok(assess);
  assert.equal(playableWithoutMic(pack, assess), false);
  const practice = pack.exercises.find((e) => e.partition !== 'assessment');
  assert.equal(playableWithoutMic(pack, practice), true);
});

test('nextExercise respects prerequisite gating on a fresh session', () => {
  const s = session();
  const first = s.nextExercise();
  assert.ok(first.id.startsWith('hello-1') || first.id === 'hello-2');
});

test('answering unlocks dependent competencies', () => {
  const s = session();
  answerCorrectly(s); // hello-1 or hello-2 -> introduces hello-recall
  const next = s.nextExercise();
  assert.ok(next, 'thanks should unlock after hello is introduced');
});

test('session ends at maxItems', () => {
  const s = session({ maxItems: 2 });
  answerCorrectly(s);
  answerCorrectly(s);
  assert.equal(s.answeredCount, 2);
  assert.equal(s.done, true);
  assert.equal(s.nextExercise(), null);
});

test('all-wrong run on the gated demo pack stops early and stays honest', () => {
  const s = session({ maxItems: 4 });
  for (let i = 0; i < 4; i++) {
    const ex = s.nextExercise();
    if (!ex) break;
    s.record(ex, false);
  }
  const r = s.result();
  // Both hello items are exhausted; the dependent competency never unlocks.
  assert.equal(r.itemsAnswered, 2);
  assert.equal(r.correctCount, 0);
  assert.equal(r.band, 'insufficient-evidence'); // <3 answers: no placement claimed
  assert.ok(!/CEFR|B1|B2|A1|A2|level \d/i.test(r.bandLabel), 'no certified-level claim');
});

test('starting-out band is reachable with >=3 wrong answers on a flat pack', () => {
  const flat = validatePack({
    schemaVersion: 1, id: 'flat-fixture', version: '1.0.0', targetLanguage: 'cmn',
    teachingLocale: 'en', direction: 'ltr', title: 'Flat fixture', script: 'Han',
    normalization: { caseFold: true, ignorePunctuation: true },
    provenance: { author: 'test', license: 'Apache-2.0', reviewStatus: 'draft' },
    units: ['a', 'b', 'c', 'd'].map((id) => ({ id, kind: 'lexeme', form: id, gloss: id })),
    competencies: ['a', 'b', 'c', 'd'].map((id) => ({
      id: `${id}-recall`, unitId: id, modality: 'recall', prerequisites: [], label: `Recall ${id}`, weight: 1,
    })),
    exercises: ['a', 'b', 'c', 'd'].map((id) => ({
      id: `${id}-1`, type: 'recall', competencyIds: [`${id}-recall`],
      prompt: id, hint: 'hint', explanation: 'why', answers: [id], durationSec: 10,
    })),
  });
  let t = 0;
  const s = new PlacementSession(flat, { maxItems: 4, now: () => NOW + (t++) * 1000 });
  for (let i = 0; i < 4; i++) {
    const ex = s.nextExercise();
    assert.ok(ex);
    s.record(ex, false);
  }
  const r = s.result();
  assert.equal(r.itemsAnswered, 4);
  assert.equal(r.band, 'starting-out');
  assert.equal(r.correctCount, 0);
  assert.equal(r.focusNext.length, 3);
});

test('fewer than 3 answers is insufficient evidence', () => {
  const s = session();
  answerCorrectly(s);
  const r = s.result();
  assert.equal(r.band, 'insufficient-evidence');
});

test('strong run reports strengths and demonstrated skills', () => {
  const s = session({ maxItems: 6 });
  for (let i = 0; i < 6; i++) {
    const ex = s.nextExercise();
    if (!ex) break;
    s.record(ex, evaluate(pack, ex, ex.answers[0]));
  }
  const r = s.result();
  assert.ok(r.summary.demonstrated >= 1);
  assert.ok(r.strengths.length >= 1);
  assert.ok(r.evidence.every((e) => e.policyVersion === 'acquisition-5'));
});

test('recorded evidence validates against the pack', async () => {
  const { validateEvidence } = await import('../dist/packages/learning-runtime/src/index.js');
  const s = session({ maxItems: 2 });
  answerCorrectly(s);
  answerCorrectly(s);
  for (const e of s.result().evidence) {
    assert.equal(validateEvidence(e, pack), true, `evidence ${e.id} should validate`);
  }
});

test('estimatedMinutesSoFar grows with answered items', () => {
  const s = session({ maxItems: 3 });
  assert.equal(s.estimatedMinutesSoFar(), 0);
  answerCorrectly(s);
  assert.ok(s.estimatedMinutesSoFar() > 0);
});
