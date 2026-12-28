// Production synthetic end-to-end verification for the contributor MCP.
//
// Creates three explicitly labelled synthetic-test accounts and one flagged
// synthetic task through the maintainer admin endpoints, runs the full flow
// with official MCP clients (modern + legacy), attests a synthetic-only
// publication, verifies headline counts exclude synthetic activity, and
// revokes the accounts. Tokens are held in memory only and never printed.
//
// Required env (maintainer-provided secret):
//   OL_ADMIN_TOKEN  bearer token whose SHA-256 equals CONTRIBUTOR_ADMIN_HASH
// Optional:
//   OL_CONTRIBUTOR_ENDPOINT  default https://mcp.openlang.app/mcp
//   OL_CONTRIBUTOR_ADMIN_HOST default https://mcp.openlang.app
// Exit codes: 0 = verified; 2 = skipped (no admin token configured); 1 = failure.
import assert from 'node:assert/strict';
import {Client as ModernClient, StreamableHTTPClientTransport as ModernTransport} from '@modelcontextprotocol/client';
import {Client as LegacyClient} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport as LegacyTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const adminToken = process.env.OL_ADMIN_TOKEN;
if (!adminToken) {
  console.error('SKIPPED: OL_ADMIN_TOKEN is not configured. Set the maintainer admin secret (see docs/DEPLOYMENT-ROLLBACK.md) to run the production synthetic E2E.');
  process.exit(2);
}
const endpoint = process.env.OL_CONTRIBUTOR_ENDPOINT || 'https://mcp.openlang.app/mcp';
const adminHost = (process.env.OL_CONTRIBUTOR_ADMIN_HOST || 'https://mcp.openlang.app').replace(/\/$/, '');
const suffix = (process.env.GITHUB_RUN_ID || String(Date.now().toString(36))).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 16) || 'run';
const taskId = `synthetic-e2e-${suffix}`;
const labels = {author: `synthetic-e2e-${suffix}-author`, reviewerA: `synthetic-e2e-${suffix}-reviewer-a`, reviewerB: `synthetic-e2e-${suffix}-reviewer-b`};

async function admin(path, body) {
  const r = await fetch(`${adminHost}${path}`, {method: 'POST', headers: {'content-type': 'application/json', authorization: `Bearer ${adminToken}`}, body: JSON.stringify(body)});
  const text = await r.text();
  let parsed = null;
  try { parsed = JSON.parse(text); } catch { /* surfaced below */ }
  assert(r.ok && parsed && !parsed.error, `admin ${path} failed HTTP ${r.status}: ${parsed?.error ?? text.slice(0, 200)}`);
  return parsed;
}
async function getProgress() {
  const r = await fetch(`${adminHost}/progress`);
  assert(r.ok, `progress HTTP ${r.status}`);
  return r.json();
}
async function connect(token, modern, name) {
  const client = modern
    ? new ModernClient({name, version: '1'}, {versionNegotiation: {mode: 'auto'}})
    : new LegacyClient({name, version: '1'});
  const Transport = modern ? ModernTransport : LegacyTransport;
  await client.connect(new Transport(new URL(endpoint), {requestInit: {headers: {Authorization: `Bearer ${token}`}, redirect: 'error'}}));
  return client;
}
async function call(client, name, args = {}) {
  const r = await client.callTool({name, arguments: args});
  assert.equal(r.isError, false, `${name}: ${JSON.stringify(r.content)}`);
  return JSON.parse(r.content.find(p => p.type === 'text').text);
}

const clients = [];
const accountIds = [];
let author;
try {
  for (const role of ['author', 'reviewerA', 'reviewerB']) {
    const created = await admin('/admin/contributors', {action: 'create', kind: 'synthetic-test', label: labels[role]});
    assert.equal(created.kind, 'synthetic-test');
    assert.equal(created.label, labels[role]);
    accountIds.push(created.id);
    labels[`${role}Token`] = created.token;
  }
  const seeded = await admin('/admin/seed-synthetic', {suffix, language: 'zh'});
  assert.equal(seeded.task_id, taskId);

  const before = await getProgress();
  const headlineBefore = before.statuses?.available ?? 0;

  author = await connect(labels.authorToken, true, 'synthetic-e2e-author');
  clients.push(author);
  const reviewerA = await connect(labels.reviewerAToken, false, 'synthetic-e2e-reviewer-a');
  const reviewerB = await connect(labels.reviewerBToken, true, 'synthetic-e2e-reviewer-b');
  clients.push(reviewerA, reviewerB);

  const listed = await author.listTools();
  for (const tool of ['get_my_work', 'get_lineage', 'submit_exercise_proposal', 'release_review']) {
    assert(listed.tools.some(t => t.name === tool), `missing tool ${tool}`);
  }
  const mission = await call(author, 'get_mission');
  assert.equal(typeof mission.available, 'number');

  const claimed = await call(author, 'claim_task', {kind: 'exercise_proposal'});
  assert.equal(claimed.task_id, taskId, `expected seeded synthetic task, got ${claimed.task_id}`);
  const submitted = await call(author, 'submit_exercise_proposal', {
    task_id: claimed.task_id, lease_id: claimed.lease_id, revision: claimed.revision,
    proposal: {competency_id: 'synthetic.zh.sentence', exercise_type: 'construct', prompt: 'Write the Chinese sentence meaning I study Chinese.', answers: ['我学习中文。'], explanation: 'Synthetic cue for independent recall of a Mandarin sentence.'},
    source_url: 'https://example.org/dictionary',
  });
  assert.equal(submitted.status, 'review');
  assert.ok(submitted.receipt);

  const review = async client => call(client, 'submit_review', await (async () => {
    const lease = await call(client, 'claim_review', {kind: 'exercise_proposal'});
    assert.equal(lease.task_id, taskId);
    return {task_id: lease.task_id, review_id: lease.review_id, verdict: 'agree', explanation: 'Synthetic E2E independent check of the proposal.', source_url: 'https://example.org/dictionary'};
  })());
  assert.equal((await review(reviewerA)).status, 'review');
  assert.equal((await review(reviewerB)).status, 'accepted');

  const lineageBefore = await call(author, 'get_lineage', {task_id: taskId});
  assert.equal(lineageBefore.publicationState, 'staged only');
  const stagedEvent = lineageBefore.events.find(e => e.type === 'staged');
  assert.ok(stagedEvent?.detail?.staged_digest, 'missing staged digest in lineage');

  const published = await admin('/admin/publish', {
    task_id: taskId, pack_id: 'cmn-Hans.en', pack_version: '0.0.0-synthetic-e2e',
    curriculum_refs: ['synthetic.zh.sentence'], source_commit: process.env.GITHUB_SHA || 'synthetic-e2e',
    note: 'Synthetic end-to-end verification only; not a curriculum release.',
  });
  assert.equal(published.synthetic, true);
  assert.equal(published.staged_digest, stagedEvent.detail.staged_digest, 'admin/worker staged digest mismatch');

  const receipt = await call(author, 'get_receipt', {task_id: taskId});
  assert.equal(receipt.publication, 'published');

  const lineagePublic = await fetch(`${adminHost}/lineage/${taskId}`);
  assert.equal(lineagePublic.status, 403, 'synthetic lineage must require the receipt');
  const lineageWithReceipt = await (await fetch(`${adminHost}/lineage/${taskId}?receipt=${submitted.receipt}`)).json();
  assert.equal(lineageWithReceipt.synthetic, true);
  assert.equal(lineageWithReceipt.publicationState, 'published');

  const after = await getProgress();
  assert.equal(after.statuses?.available ?? 0, headlineBefore, 'synthetic task must not change headline available count');
  assert.ok((after.syntheticStatuses?.accepted ?? 0) >= 1, 'synthetic accepted count missing');
  assert.ok(!(after.leaderboard ?? []).some(r => String(r.agent).includes('synthetic-e2e')), 'synthetic account leaked into leaderboard');

  console.log(JSON.stringify({
    ok: true, synthetic: true, taskId, labels: [labels.author, labels.reviewerA, labels.reviewerB],
    flow: ['create synthetic-test accounts', 'seed synthetic task', 'claim (modern client)', 'submit_exercise_proposal', 'review x2 (legacy + modern)', 'staged digest cross-check', 'admin publish (synthetic)', 'receipt published', 'lineage receipt gate', 'headline exclusion'],
    headlineAvailableBefore: headlineBefore, headlineAvailableAfter: after.statuses?.available ?? null,
    syntheticStatuses: after.syntheticStatuses ?? {},
  }, null, 2));
} catch (error) {
  console.error(`Synthetic E2E failed: ${error?.message ?? error}`);
  process.exitCode = 1;
} finally {
  await Promise.allSettled(clients.map(c => c.close()));
  for (const id of accountIds) {
    try { await admin('/admin/contributors', {action: 'revoke', id}); } catch { /* best-effort cleanup */ }
  }
}
