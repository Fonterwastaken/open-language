import test from 'node:test';
import assert from 'node:assert/strict';
import {stage} from '../scripts/stage-contributor-reports.mjs';

const src = 'languages/tasks.json';
const revision = 'b5ed4345a65c45113ddf596eb41230f19acb238a';
const plan = JSON.stringify({
  tasks: [{id: 'TASK-RES-ZH-01', programId: 'PROG-LANG-ZH-01', status: 'ready'}],
});
const row = {
  id: 'TASK-RES-ZH-01',
  language: 'zh',
  kind: 'unit_review',
  revision,
  context: {source_path: src, task_id: 'TASK-RES-ZH-01'},
  status: 'accepted',
  owner: 'a',
  submission: {verdict: 'correct', explanation: 'Verified finding with citation.'},
  review1_owner: 'b',
  review2_owner: 'c',
  review1: {verdict: 'agree', explanation: 'Confirmed independently.'},
  review2: {verdict: 'agree', explanation: 'Confirmed independently.'},
};
const page = rows => ({format: 'open-language-staged-reports-v1', publication: 'not published', rows});

test('report export stays private staging and source is pinned to languages/tasks.json', async () => {
  const inbox = await stage(page([row]), async p => { assert.equal(p, src); return plan; });
  assert.equal(inbox.status, 'not-approved');
  assert.equal(inbox.records.length, 1);
  assert.equal(inbox.records[0].evidenceStatus, 'unverified');
  assert.equal(inbox.records[0].disposition, 'draft-review-inbox');
});

test('rejects excluded sources, traversal, missing independence, unknown task', async () => {
  for (const bad of [
    {...row, context: {source_path: 'content/mandarin/r93-contexts.tsv'}},
    {...row, context: {source_path: '../secret.tsv'}},
    {...row, id: 'UNKNOWN-TASK'},
    {...row, review2_owner: 'a'},
  ]) {
    await assert.rejects(() => stage(page([bad]), async () => plan));
  }
});
