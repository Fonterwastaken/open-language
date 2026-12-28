import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHEMA_VERSION,
  EVENT_NAMES,
  validateEvent,
  createTracker,
  buildReport,
  classifyTraffic,
} from '../dist/packages/telemetry/src/index.js';

const NOW = 1_800_000_000_000;

function validEvent(overrides = {}) {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: 'evt-1',
    event: 'landing_view',
    at: NOW,
    ...overrides,
  };
}

test('accepts a minimal valid event', () => {
  const r = validateEvent(validEvent(), { now: NOW });
  assert.equal(r.ok, true);
  assert.equal(r.event.event, 'landing_view');
});

test('rejects unknown event names', () => {
  const r = validateEvent(validEvent({ event: 'page_view' }), { now: NOW });
  assert.equal(r.ok, false);
});

test('rejects forbidden PII-shaped field names', () => {
  for (const bad of [
    { email: 'a@b.c' },
    { name: 'x' },
    { ip: '1.2.3.4' },
    { transcript: 'hello' },
    { token: 'abc' },
    { userId: 'u1' },
    { answer: 'typed text' },
    { url: 'https://x' },
    { fingerprint: 'fp' },
  ]) {
    const r = validateEvent(validEvent(bad), { now: NOW });
    assert.equal(r.ok, false, `should reject ${JSON.stringify(bad)}`);
  }
});

test('rejects unknown fields', () => {
  const r = validateEvent(validEvent({ somethingNew: 1 }), { now: NOW });
  assert.equal(r.ok, false);
});

test('rejects future timestamps beyond skew', () => {
  const r = validateEvent(validEvent({ at: NOW + 10 * 60_000 }), { now: NOW });
  assert.equal(r.ok, false);
});

test('rejects wrong schema version', () => {
  const r = validateEvent(validEvent({ schemaVersion: 'telemetry-0' }), { now: NOW });
  assert.equal(r.ok, false);
});

test('rejects invalid attribution values', () => {
  const r = validateEvent(validEvent({ source: 'not a channel!' }), { now: NOW });
  assert.equal(r.ok, false);
});

test('tracker captures nothing without consent', () => {
  const t = createTracker({ consent: false });
  assert.equal(t.canCapture(), false);
  assert.equal(t.track('landing_view'), false);
  assert.equal(t.events().length, 0);
});

test('tracker captures after explicit opt-in and is idempotent', () => {
  const t = createTracker({ consent: true });
  assert.equal(t.track('landing_view', { id: 'fixed-id' }), true);
  assert.equal(t.track('landing_view', { id: 'fixed-id' }), false); // duplicate id
  assert.equal(t.events().length, 1);
});

test('tracker drops events on opt-out', () => {
  const t = createTracker({ consent: true });
  t.track('landing_view');
  assert.equal(t.events().length, 1);
  t.setConsent(false);
  assert.equal(t.events().length, 0);
  assert.equal(t.track('landing_view'), false);
});

test('tracker rejects invalid events without throwing', () => {
  const t = createTracker({ consent: true });
  assert.equal(t.track('landing_view', { source: 'bad source!' }), false);
  assert.equal(t.events().length, 0);
});

test('classifyTraffic separates synthetic, dev, automated, human-like', () => {
  const events = [
    { id: '1', event: 'landing_view', at: NOW, env: { ci: true } },
    { id: '2', event: 'landing_view', at: NOW, env: { dev: true } },
    { id: '3', event: 'landing_view', at: NOW, source: 'mcp-client' },
    { id: '4', event: 'landing_view', at: NOW },
  ];
  const c = classifyTraffic(events);
  assert.equal(c.synthetic, 1);
  assert.equal(c.dev, 1);
  assert.equal(c['automated-known'], 1);
  assert.equal(c['human-like'], 1);
  assert.equal(c.total, 4);
});

test('buildReport computes funnel denominators and low-sample flags', () => {
  const events = [
    { id: '1', event: 'landing_view', at: NOW },
    { id: '2', event: 'landing_view', at: NOW },
    { id: '3', event: 'learner_opened', at: NOW },
    { id: '4', event: 'first_exercise_answered', at: NOW },
  ];
  const report = buildReport(events, { minSample: 30, now: NOW });
  const learner = report.funnels.find((f) => f.name === 'learner');
  assert.ok(learner);
  assert.equal(learner.steps[0].count, 2);
  assert.equal(learner.steps[1].count, 1);
  assert.equal(learner.steps[1].rateFromPrev, 0.5);
  assert.equal(learner.steps[0].lowSample, true); // 2 < 30
});

test('buildReport dedupes by id', () => {
  const events = [
    { id: 'dup', event: 'landing_view', at: NOW },
    { id: 'dup', event: 'landing_view', at: NOW },
  ];
  const report = buildReport(events, { now: NOW });
  assert.equal(report.totals.landing_view, 1);
});

test('D1/D7 returns unavailable without opt-in', () => {
  const events = [{ id: '1', event: 'learner_opened', at: NOW, sessionId: 's1' }];
  const report = buildReport(events, { now: NOW + 8 * 86_400_000 });
  assert.equal(report.returns.d1.available, false);
  assert.equal(report.returns.d7.available, false);
});

test('D1 return computed for opted-in matured cohort', () => {
  const DAY = 86_400_000;
  const events = [
    { id: '1', event: 'learner_opened', at: NOW, sessionId: 's1', returnOptIn: true },
    { id: '2', event: 'learner_opened', at: NOW + DAY + 1000, sessionId: 's1', returnOptIn: true },
    { id: '3', event: 'learner_opened', at: NOW, sessionId: 's2', returnOptIn: true },
  ];
  const report = buildReport(events, { now: NOW + 2 * DAY });
  assert.equal(report.returns.d1.available, true);
  assert.equal(report.returns.d1.eligible, 2);
  assert.equal(report.returns.d1.returned, 1);
  assert.equal(report.returns.d1.rate, 0.5);
});

test('EVENT_NAMES covers the 14 required transitions', () => {
  const required = [
    'landing_view', 'primary_cta_clicked', 'learner_opened', 'diagnostic_started',
    'diagnostic_completed', 'first_exercise_answered', 'practice_session_completed',
    'return_session_qualified', 'contributor_opened', 'registration_completed',
    'first_task_claimed', 'contribution_submitted', 'contribution_accepted',
    'contribution_rejected',
  ];
  for (const name of required) assert.ok(EVENT_NAMES.includes(name), `missing ${name}`);
});
