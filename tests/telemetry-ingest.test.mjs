import test from 'node:test';
import assert from 'node:assert/strict';
import { SCHEMA_VERSION } from '../dist/packages/telemetry/src/schema.js';
import { ingestBatch, buildStoredReport } from '../dist/packages/telemetry/src/d1.js';

// Minimal in-memory fake of the D1 surface used by packages/telemetry/src/d1.ts.
function fakeDb() {
  const rows = new Map();
  const cols = [
    'id', 'event', 'at', 'session_id', 'route', 'source', 'medium', 'campaign',
    'content', 'variant', 'lang', 'value', 'item_count', 'correct_count',
    'minutes', 'detail', 'return_opt_in', 'env_dev', 'env_ci', 'env_self_test',
    'env_return_opt_in', 'schema_version',
  ];
  function stmt(sql, bound = []) {
    const s = {
      // Real D1 bind() returns a NEW prepared statement; mirror that.
      bind(...values) { return stmt(sql, values); },
      async run() { return { success: true }; },
      async all() {
        return { results: [...rows.values()].map((r) => ({ ...r })) };
      },
      async first() { return null; },
      _sql: sql,
      _insert: () => {
        const row = {};
        cols.forEach((c, i) => { row[c] = bound[i] ?? null; });
        if (!rows.has(row.id)) rows.set(row.id, row); // INSERT OR IGNORE semantics
      },
    };
    return s;
  }
  return {
    prepare: (sql) => stmt(sql),
    async batch(statements) {
      for (const s of statements) s._insert();
      return statements.map(() => ({ success: true }));
    },
    _rows: rows,
  };
}

const NOW = 1_800_000_000_000;
const ev = (id, event, extra = {}) => ({
  schemaVersion: SCHEMA_VERSION, id, event, at: NOW, ...extra,
});

test('ingestBatch accepts valid events and rejects PII-shaped ones', async () => {
  const db = fakeDb();
  const result = await ingestBatch(db, [
    ev('a', 'landing_view'),
    ev('b', 'learner_opened', { email: 'leak@example.com' }),
    ev('c', 'not_a_real_event'),
  ], { now: NOW });
  assert.equal(result.accepted, 1);
  assert.equal(result.rejected, 2);
  assert.equal(db._rows.size, 1);
  assert.ok(db._rows.has('a'));
});

test('ingestBatch is idempotent by event id', async () => {
  const db = fakeDb();
  await ingestBatch(db, [ev('x', 'landing_view')], { now: NOW });
  await ingestBatch(db, [ev('x', 'landing_view')], { now: NOW });
  assert.equal(db._rows.size, 1);
});

test('buildStoredReport round-trips stored events into a funnel', async () => {
  const db = fakeDb();
  await ingestBatch(db, [
    ev('1', 'landing_view'),
    ev('2', 'landing_view'),
    ev('3', 'learner_opened'),
  ], { now: NOW });
  const report = await buildStoredReport(db, { now: NOW });
  assert.equal(report.totals.landing_view, 2);
  assert.equal(report.totals.learner_opened, 1);
  const learner = report.funnels.find((f) => f.name === 'learner');
  assert.equal(learner.steps[1].rateFromPrev, 0.5);
});

test('stored row carries no PII columns for a polluted batch', async () => {
  const db = fakeDb();
  await ingestBatch(db, [ev('p', 'landing_view', { transcript: 'secret words' })], { now: NOW });
  assert.equal(db._rows.size, 0); // rejected outright
});
