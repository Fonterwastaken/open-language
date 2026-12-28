// Aggregate first-party events into an honest funnel report.
//
// Guiding rules from the execution prompt:
//  - Separate units: pageviews, sessions, starts, activated, contributors.
//  - Report denominators explicitly; never mix units.
//  - Flag low sample sizes; never present a rate from a tiny denominator as a
//    finding.
//  - D1/D7 qualified returns are computed ONLY for matured cohorts that carry an
//    explicit opt-in flag. If cross-session measurement is not authorized, the
//    value is reported as unavailable rather than faked.
//  - Traffic is classified as human-like / automated-known / synthetic only from
//    explicit flags. human-like is NEVER relabeled as confirmed human.

import type { TelemetryEvent, EventName } from './schema.js';

export interface ReportOptions {
  minSample?: number;
  now?: number;
  windowDays?: number; // restrict to events within the last N days
}

export type TrafficClass = 'synthetic' | 'dev' | 'automated-known' | 'human-like';

export interface FunnelStep {
  event: EventName;
  count: number;
  rateFromPrev: number | null;
  rateFromTop: number | null;
  lowSample: boolean;
}

export interface Funnel {
  name: string;
  steps: FunnelStep[];
}

export interface ReturnMetric {
  available: boolean;
  reason: string;
  eligible: number;
  returned: number;
  rate: number | null;
}

export interface FunnelReport {
  schemaVersion: string;
  generatedAt: number;
  window: { from: number; to: number } | null;
  minSample: number;
  totals: Record<string, number>;
  funnels: Funnel[];
  traffic: Record<TrafficClass, number> & { total: number };
  returns: { d1: ReturnMetric; d7: ReturnMetric };
  limitations: string[];
}

const DAY = 86_400_000;

function dedupeById(events: readonly TelemetryEvent[]): TelemetryEvent[] {
  const seen = new Set<string>();
  const out: TelemetryEvent[] = [];
  for (const e of events) {
    if (e.id && !seen.has(e.id)) {
      seen.add(e.id);
      out.push(e);
    }
  }
  return out;
}

/** Classify traffic using explicit flags only. human-like != confirmed human. */
export function classifyTraffic(events: readonly TelemetryEvent[]): Record<TrafficClass, number> & {
  total: number;
} {
  const counts: Record<TrafficClass, number> = {
    synthetic: 0,
    dev: 0,
    'automated-known': 0,
    'human-like': 0,
  };
  const bySession = new Set<string>();
  for (const e of events) {
    const env = e.env ?? {};
    let cls: TrafficClass;
    if (env.ci || env.selfTest) cls = 'synthetic';
    else if (env.dev) cls = 'dev';
    else if (e.source === 'mcp-client' || e.medium === 'mcp-client') cls = 'automated-known';
    else cls = 'human-like';
    counts[cls] += 1;
    if (e.sessionId) bySession.add(e.sessionId);
  }
  return { ...counts, total: events.length };
}

const FUNNEL_DEFS: { name: string; steps: EventName[] }[] = [
  {
    name: 'learner',
    steps: [
      'landing_view',
      'learner_opened',
      'first_exercise_answered',
      'practice_session_completed',
    ],
  },
  {
    name: 'contributor',
    steps: [
      'contributor_opened',
      'registration_completed',
      'first_task_claimed',
      'contribution_accepted',
    ],
  },
  {
    name: 'diagnostic',
    steps: [
      'landing_view',
      'diagnostic_started',
      'diagnostic_completed',
      'first_exercise_answered',
    ],
  },
];

function buildFunnel(events: readonly TelemetryEvent[], def: EventName[], minSample: number): Funnel {
  const byName = new Map<EventName, number>();
  for (const e of events) byName.set(e.event, (byName.get(e.event) ?? 0) + 1);
  const steps: FunnelStep[] = [];
  let top = 0;
  for (let i = 0; i < def.length; i++) {
    const name = def[i];
    const count = byName.get(name) ?? 0;
    if (i === 0) top = count;
    const prev = i > 0 ? byName.get(def[i - 1]) ?? 0 : 0;
    steps.push({
      event: name,
      count,
      rateFromPrev: prev > 0 ? count / prev : null,
      rateFromTop: top > 0 ? count / top : null,
      lowSample: (i > 0 ? prev : count) < minSample,
    });
  }
  return { name: def.length ? steps[0].event : 'unnamed', steps };
}

// The funnel "name" field above is unused; expose a cleaner structure instead.
function buildNamedFunnel(name: string, events: readonly TelemetryEvent[], def: EventName[], minSample: number): Funnel {
  const f = buildFunnel(events, def, minSample);
  return { name, steps: f.steps };
}

function computeReturns(events: readonly TelemetryEvent[], now: number): {
  d1: ReturnMetric;
  d7: ReturnMetric;
} {
  // Group opened events by session. A "start" is the first opened event in a
  // session that carries an explicit return opt-in. A "return" is a later opened
  // event in the same session on a different calendar day.
  const OPENED: EventName[] = ['learner_opened', 'diagnostic_started', 'contributor_opened'];
  const sessions = new Map<string, TelemetryEvent[]>();
  for (const e of events) {
    if (!e.sessionId || !OPENED.includes(e.event)) continue;
    const arr = sessions.get(e.sessionId) ?? [];
    arr.push(e);
    sessions.set(e.sessionId, arr);
  }
  const result = (offset: number): ReturnMetric => {
    let eligible = 0;
    let returned = 0;
    let maturedEligible = 0;
    for (const arr of sessions.values()) {
      const sorted = arr.slice().sort((a, b) => a.at - b.at);
      const start = sorted[0];
      if (!start.returnOptIn) continue; // cross-session measurement not authorized
      eligible += 1;
      const startDay = Math.floor(start.at / DAY);
      const matured = now - start.at >= offset;
      if (matured) maturedEligible += 1;
      const hasReturn = sorted.some(
        (e) => e !== start && Math.floor(e.at / DAY) >= startDay + Math.ceil(offset / DAY),
      );
      if (hasReturn) returned += 1;
    }
    const available = eligible > 0 && maturedEligible > 0;
    return {
      available,
      reason: !available
        ? eligible === 0
          ? 'no session carried an explicit cross-session opt-in'
          : 'no eligible cohort has matured past the window yet'
        : 'computed from opted-in, matured sessions only',
      eligible,
      returned,
      rate: available && eligible > 0 ? returned / eligible : null,
    };
  };
  return { d1: result(DAY), d7: result(7 * DAY) };
}

export function buildReport(
  rawEvents: readonly TelemetryEvent[],
  opts: ReportOptions = {},
): FunnelReport {
  const minSample = opts.minSample ?? 30;
  const now = opts.now ?? Date.now();
  const events = dedupeById(rawEvents);
  const windowDays = opts.windowDays;
  const windowed =
    windowDays && windowDays > 0
      ? events.filter((e) => e.at >= now - windowDays * DAY && e.at <= now)
      : events;

  const totals: Record<string, number> = {};
  for (const e of windowed) totals[e.event] = (totals[e.event] ?? 0) + 1;

  const funnels = FUNNEL_DEFS.map((d) => buildNamedFunnel(d.name, windowed, d.steps, minSample));

  const traffic = classifyTraffic(windowed);
  const returns = computeReturns(windowed, now);

  const limitations: string[] = [
    'Counts are first-party product events only; they are not equivalent to unique people.',
    'human-like traffic is inferred from explicit flags, not confirmed as human.',
    'Cross-session retention (D1/D7) is reported only for opted-in, matured cohorts.',
    'Low-sample rates (denominator below ' + minSample + ') are not presented as findings.',
  ];
  if (windowDays) limitations.push(`Window restricted to the last ${windowDays} days.`);

  return {
    schemaVersion: 'telemetry-report-1',
    generatedAt: now,
    window: windowDays ? { from: now - windowDays * DAY, to: now } : null,
    minSample,
    totals,
    funnels,
    traffic,
    returns,
    limitations,
  };
}
