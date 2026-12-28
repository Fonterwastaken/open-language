// Manual production telemetry check (GitHub Actions workflow_dispatch).
//
// Sends one explicitly flagged self-test event (env.selfTest=true), one
// duplicate delivery, and one PII-shaped payload that must be rejected.
// It never sends learner/product-user data and never prints credentials.
// Exit codes: 0 = ingestion verified; 2 = store not provisioned yet.
const base = (process.env.OL_TELEMETRY_BASE || 'https://openlang.app').replace(/\/$/, '');
const runId = process.env.GITHUB_RUN_ID || String(Date.now());
const id = `release-check-${runId}`;
const now = Date.now();
const headers = { 'content-type': 'application/json', origin: 'https://openlang.app' };
const valid = {
  schemaVersion: 'telemetry-1',
  id,
  event: 'landing_view',
  at: now,
  route: 'other',
  detail: 'release-check',
  env: { selfTest: true, ci: true },
};

async function post(events) {
  const response = await fetch(`${base}/api/telemetry/events`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ events }),
  });
  let body = null;
  try { body = await response.json(); } catch { /* non-JSON error surface */ }
  return { status: response.status, body };
}

const first = await post([valid]);
console.log(JSON.stringify({ step: 'valid-self-test', status: first.status, body: first.body }));
if (first.status === 503) {
  console.error('Telemetry store is not provisioned on this deployment.');
  process.exit(2);
}
if (first.status !== 200 || first.body?.accepted !== 1 || first.body?.rejected !== 0) {
  console.error('Valid self-test event was not accepted exactly once.');
  process.exit(1);
}

const duplicate = await post([valid]);
console.log(JSON.stringify({ step: 'duplicate-delivery', status: duplicate.status, body: duplicate.body }));
if (duplicate.status !== 200) {
  console.error('Duplicate delivery was not handled idempotently.');
  process.exit(1);
}

const invalid = await post([{ ...valid, id: `${id}-pii`, email: 'not-stored@example.invalid' }]);
console.log(JSON.stringify({ step: 'pii-rejection', status: invalid.status, body: invalid.body }));
if (invalid.status !== 200 || invalid.body?.accepted !== 0 || invalid.body?.rejected !== 1) {
  console.error('PII-shaped payload was not rejected.');
  process.exit(1);
}

const report = await fetch(`${base}/api/telemetry/report`, { headers: { origin: 'https://openlang.app' } });
let reportBody = null;
try { reportBody = await report.json(); } catch { /* ignore */ }
console.log(JSON.stringify({ step: 'report-auth', status: report.status, body: reportBody }));
if (report.status === 200) {
  console.error('Report endpoint returned data without a bearer token.');
  process.exit(1);
}
console.log('Telemetry production check passed: ingestion, idempotency, PII rejection, and private report gate verified.');
