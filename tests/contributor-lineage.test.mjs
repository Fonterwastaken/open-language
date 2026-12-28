import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker,{hash} from '../deploy/contributor/worker.mjs';

function adapter() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/contributor/0001_queue.sql', import.meta.url), 'utf8'));
  return {
    db,
    prepare(sql) {
      return {
        bind(...args) {
          const s = db.prepare(sql);
          return {
            first: async () => s.get(...args) ?? null,
            all: async () => ({results: s.all(...args)}),
            run: async () => s.run(...args),
          };
        },
      };
    },
  };
}
const tokenFor = i => 'lineage-test-token-' + String(i).padStart(40, '0');
async function fixture(contributors) {
  const DB = adapter();
  const tokens = [];
  for (let i = 0; i < contributors.length; i++) {
    const token = tokenFor(i); tokens.push(token);
    DB.db.prepare('INSERT INTO contributors(id,token_hash,created_at,kind,label) VALUES (?,?,?,?,?)')
      .run(contributors[i].id, await hash(token), Date.now(), contributors[i].kind, contributors[i].label ?? null);
  }
  const call = async (i, name, args = {}) => {
    const r = await worker.fetch(new Request('https://pilot.example/mcp', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + tokens[i]}, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name, arguments: args}})}), {CONTRIBUTOR_DB: DB});
    assert.equal(r.status, 200);
    const v = (await r.json()).result;
    return {...JSON.parse(v.content[0].text), error: v.isError};
  };
  const get = async path => {
    const r = await worker.fetch(new Request('https://pilot.example' + path), {CONTRIBUTOR_DB: DB});
    return {status: r.status, body: await r.json()};
  };
  return {DB, tokens, call, get};
}
const sourceUrl = 'https://example.org/dictionary';

test('synthetic proposal lineage: submit, gate, staged, follow-ups, attested publication', async () => {
  const {DB, call, get} = await fixture([
    {id: 'author', kind: 'synthetic-test', label: 'synthetic-test-author'},
    {id: 'reviewer-a', kind: 'synthetic-test', label: 'synthetic-test-reviewer-a'},
    {id: 'reviewer-b', kind: 'synthetic-test', label: 'synthetic-test-reviewer-b'},
    {id: 'operator', kind: 'operator-unverified'},
  ]);
  const at = Date.now();
  const context = {synthetic: true, proposal_spec: {competency_id: 'synthetic.zh.sentence', exercise_type: 'construct', canonical_answer: '我学习中文。', rights_status: 'synthetic'}};
  DB.db.prepare("INSERT INTO tasks(id,language,kind,priority,revision,context,created_at,generation_source,synthetic,depends_on,supply_order) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
    .run('synthetic-e2e-test-1', 'zh', 'exercise_proposal', 5, 'test-v1', JSON.stringify(context), at, 'synthetic-e2e', 1, '[]', 9500);
  DB.db.prepare("INSERT INTO task_events(task_id,actor_alias,event_type,at,detail) VALUES ('synthetic-e2e-test-1','system','created',?,'{\"generation_source\":\"synthetic-e2e\",\"synthetic\":1}')").run(at);
  DB.db.prepare("INSERT INTO tasks(id,language,kind,priority,revision,context,created_at,generation_source,synthetic,depends_on,supply_order) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
    .run('dep-child', 'zh', 'unit_review', 10, 'test-v1', JSON.stringify({title: 'Dependent child'}), at, 'test', 0, JSON.stringify(['synthetic-e2e-test-1']), 1);

  const claimed = await call(0, 'claim_task', {kind: 'exercise_proposal'});
  assert.equal(claimed.task_id, 'synthetic-e2e-test-1');
  assert.equal(claimed.error, false);
  const submitted = await call(0, 'submit_exercise_proposal', {
    task_id: claimed.task_id, lease_id: claimed.lease_id, revision: claimed.revision,
    proposal: {competency_id: 'synthetic.zh.sentence', exercise_type: 'construct', prompt: 'Write the Chinese sentence meaning I study Chinese.', answers: ['我学习中文。'], explanation: 'Synthetic cue for independent recall of a Mandarin sentence.'},
    source_url: sourceUrl,
  });
  assert.equal(submitted.status, 'review');
  assert.ok(submitted.receipt);

  // Dependent task stays blocked while its prerequisite is only in review.
  const blockedClaim = await call(3, 'claim_task', {kind: 'unit_review'});
  assert.equal(blockedClaim.task, null);

  const review = (tokenIndex, verdict = 'agree') => (async () => {
    const lease = await call(tokenIndex, 'claim_review', {kind: 'exercise_proposal'});
    assert.equal(lease.task_id, 'synthetic-e2e-test-1');
    return call(tokenIndex, 'submit_review', {task_id: lease.task_id, review_id: lease.review_id, verdict, explanation: 'Independently checked synthetic proposal.', source_url: sourceUrl});
  })();
  assert.equal((await review(1)).status, 'review');
  assert.equal((await review(2)).status, 'accepted');

  const lineage = await call(0, 'get_lineage', {task_id: 'synthetic-e2e-test-1'});
  assert.equal(lineage.error, false);
  const types = lineage.events.map(e => e.type);
  assert.ok(types.includes('created') && types.includes('claimed') && types.includes('submitted') && types.includes('staged'), types.join(','));
  assert.equal(types.filter(t => t === 'review_submitted').length, 2);
  assert.equal(lineage.publicationState, 'staged only');
  assert.equal(lineage.publication, null);
  const staged = lineage.events.find(e => e.type === 'staged');
  assert.ok(staged.detail.staged_digest);

  // Staging an exercise proposal spawns dependency-gated follow-up reviews.
  const followups = DB.db.prepare("SELECT id,depends_on FROM tasks WHERE id LIKE 'synthetic-e2e-test-1-%' ORDER BY id").all();
  assert.deepEqual(followups.map(r => r.id), ['synthetic-e2e-test-1-LING', 'synthetic-e2e-test-1-RIGHTS']);
  assert.ok(followups.every(r => JSON.parse(r.depends_on)[0] === 'synthetic-e2e-test-1'));

  // Maintainer attestation (inserted here; the admin endpoint is covered by the production E2E).
  DB.db.prepare("INSERT INTO publications(task_id,staged_digest,pack_id,pack_version,curriculum_refs,source_commit,verified_by,verified_at,synthetic,note) VALUES (?,?,?,?,?,?,?,?,?,?)")
    .run('synthetic-e2e-test-1', staged.detail.staged_digest, 'cmn-Hans.en', '0.0.0-test', JSON.stringify(['synthetic.zh.sentence']), 'testcommit', 'maintainer', Date.now(), 1, 'test');
  const receipt = await call(0, 'get_receipt', {task_id: 'synthetic-e2e-test-1'});
  assert.equal(receipt.publication, 'published');
  assert.equal(receipt.lineage.packId, 'cmn-Hans.en');
  const lineage2 = await call(0, 'get_lineage', {task_id: 'synthetic-e2e-test-1'});
  assert.equal(lineage2.publicationState, 'published');

  // Public lineage endpoint: synthetic tasks require the receipt; public tasks are open.
  assert.equal((await get('/lineage/synthetic-e2e-test-1')).status, 403);
  const pubSynthetic = await get(`/lineage/synthetic-e2e-test-1?receipt=${submitted.receipt}`);
  assert.equal(pubSynthetic.status, 200);
  assert.equal(pubSynthetic.body.synthetic, true);
  assert.equal(pubSynthetic.body.publicationState, 'published');
  assert.equal((await get('/lineage/dep-child')).status, 200);

  // Synthetic accounts/tasks never enter headline counts or leaderboards.
  const progress = await get('/progress');
  assert.equal(progress.status, 200);
  assert.equal(progress.body.syntheticTestAccounts, 3);
  assert.equal(progress.body.syntheticStatuses.accepted, 1);
  assert.ok(!Object.values(progress.body.leaderboard ?? []).some(r => String(r.agent).includes('synthetic')));
  assert.equal(JSON.stringify(progress.body.network.profiles).includes('synthetic-test-author'), false);
  DB.db.close();
});

test('supply replenishment inserts plan tasks first, then curriculum batches as work drains', async () => {
  const {DB, get} = await fixture([{id: 'operator', kind: 'operator-unverified'}]);
  DB.db.prepare("INSERT INTO config(key,value) VALUES ('seed_supply_v3','1')").run();
  const count = () => DB.db.prepare('SELECT COUNT(*) AS n FROM tasks').get().n;
  for (let i = 0; i < 8; i++) await get('/progress');
  const afterPlan = count();
  assert.ok(afterPlan >= 24, `expected replenishment to seed initial plan tasks, got ${afterPlan}`);
  assert.equal(DB.db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE id LIKE 'TASK-CURR-%'").get().n, 0);
  // Simulate completions draining eligible work below the replenishment threshold.
  DB.db.prepare("UPDATE tasks SET status='accepted' WHERE status='available' AND depends_on='[]'").run();
  for (let i = 0; i < 12; i++) {
    await get('/progress');
    if (DB.db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE id LIKE 'TASK-CURR-%'").get().n > 0) break;
  }
  const curriculum = DB.db.prepare("SELECT COUNT(*) AS n FROM tasks WHERE id LIKE 'TASK-CURR-%'").get().n;
  assert.ok(curriculum > 0, 'expected curriculum batches to be replenished');
  for (let i = 0; i < 10; i++) await get('/progress');
  const total1 = count();
  await get('/progress');
  await get('/progress');
  assert.equal(count(), total1, 'replenishment must be idempotent');
  DB.db.close();
});
