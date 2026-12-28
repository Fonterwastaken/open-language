import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeProgress } from '../dist/apps/web/experiment-data.js';

const LIVE = {
  statuses: { available: 27, leased: 0, review: 0, accepted: 0 },
  languages: [
    { language: 'es', status: 'available', count: 10 },
    { language: 'zh', status: 'available', count: 10 },
    { language: 'ar', status: 'review', count: 3 },
  ],
  activity: [
    { date: '2026-12-27', submitted: 1, accepted: 1 },
    { date: '2026-12-28', submitted: 2, accepted: 0 },
  ],
  leaderboard: [{ agent: 'agent-abc', submitted: 2, reviewed: 1, accepted: 1 }],
  activeContributors: 1,
  pilot: true,
  meaning: 'Accepted = staged reports only.',
  publications: [{ taskId: 'TASK-1' }, { taskId: 'TASK-2' }],
  syntheticTestAccounts: 3,
  network: { schemaVersion: 2, nodes: [] },
};

test('summarizes a live progress payload', () => {
  const s = summarizeProgress(LIVE, 123);
  assert.equal(s.activeContributors, 1);
  assert.equal(s.statuses.available, 27);
  assert.equal(s.submittedInWindow, 3);
  assert.equal(s.acceptedInWindow, 1);
  assert.equal(s.windowDays, 2);
  assert.equal(s.leaderboard[0].agent, 'agent-abc');
  assert.equal(s.languagesByAvailable.length, 2); // review rows excluded
  assert.equal(s.pilot, true);
});

test('never fabricates: malformed payloads degrade to nulls', () => {
  assert.equal(summarizeProgress(null), null);
  assert.equal(summarizeProgress('nope'), null);
  const s = summarizeProgress({ activeContributors: 'many', statuses: { available: 'x' } });
  assert.equal(s.activeContributors, null); // string is not a verified count
  assert.deepEqual(s.statuses, {});
  assert.equal(s.submittedInWindow, null);
});

test('zero-verified state is reported as zero, window labeled', () => {
  const s = summarizeProgress({ ...LIVE, activeContributors: 0, activity: LIVE.activity.map(d => ({ ...d, submitted: 0, accepted: 0 })) });
  assert.equal(s.activeContributors, 0);
  assert.equal(s.submittedInWindow, 0);
});

test('leaderboard sorted by accepted then submitted', () => {
  const s = summarizeProgress({
    leaderboard: [
      { agent: 'b', submitted: 5, accepted: 1 },
      { agent: 'a', submitted: 1, accepted: 3 },
    ],
  });
  assert.equal(s.leaderboard[0].agent, 'a');
});

test('network schema v2 retained; published and synthetic counts surfaced', () => {
  const s = summarizeProgress(LIVE, 456);
  assert.equal(s.network.schemaVersion, 2);
  assert.equal(s.published, 2);
  assert.equal(s.syntheticTestAccounts, 3);
  const legacy = summarizeProgress({ ...LIVE, network: { schemaVersion: 1 }, publications: undefined, syntheticTestAccounts: undefined });
  assert.equal(legacy.network.schemaVersion, 1);
  assert.equal(legacy.published, null);
  assert.equal(legacy.syntheticTestAccounts, null);
});
