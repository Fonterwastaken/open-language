// D1 ingest + aggregation helpers for the Cloudflare Pages Function that backs
// the first-party telemetry endpoint.
//
// The storage model is deliberately narrow: one row per accepted event, keyed by
// the client-generated id (idempotent ingest). No PII columns exist. The report
// is computed from the same in-memory aggregation used everywhere else, so the
// dashboard and the tests agree.

import { validateEvent, type TelemetryEvent } from './schema.js';
import { buildReport, type FunnelReport, type ReportOptions } from './aggregate.js';

export const TELEMETRY_TABLE_DDL = `
CREATE TABLE IF NOT EXISTS telemetry_events (
  id TEXT PRIMARY KEY,
  event TEXT NOT NULL,
  at INTEGER NOT NULL,
  session_id TEXT,
  route TEXT,
  source TEXT,
  medium TEXT,
  campaign TEXT,
  content TEXT,
  variant TEXT,
  lang TEXT,
  value REAL,
  item_count INTEGER,
  correct_count INTEGER,
  minutes REAL,
  detail TEXT,
  return_opt_in INTEGER,
  env_dev INTEGER,
  env_ci INTEGER,
  env_self_test INTEGER,
  env_return_opt_in INTEGER,
  schema_version TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS telemetry_events_at_idx ON telemetry_events(at);
CREATE INDEX IF NOT EXISTS telemetry_events_event_idx ON telemetry_events(event);
`;

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<unknown>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}
interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

export interface IngestResult {
  accepted: number;
  rejected: number;
  issues: { index: number; reason: string }[];
}

const ensuredStores = new WeakSet<object>();

/**
 * Create the narrow telemetry table/indexes when missing. This lets production
 * share the already-provisioned learner D1 database (one additional table)
 * instead of consuming another database from the account's D1 quota. A
 * dedicated TELEMETRY_DB binding can still be used when quota allows.
 */
export async function ensureTelemetryStore(db: D1Database): Promise<void> {
  if (!db || ensuredStores.has(db as unknown as object)) return;
  const existing = await db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='telemetry_events'",
    )
    .first();
  if (!existing) {
    for (const statement of TELEMETRY_TABLE_DDL.split(';').map((s) => s.trim()).filter(Boolean)) {
      await db.prepare(statement).run();
    }
  }
  ensuredStores.add(db as unknown as object);
}

/**
 * Validate and idempotently insert a batch of raw events. Returns accepted /
 * rejected counts and per-item rejection reasons. Never throws on bad input.
 */
export async function ingestBatch(
  db: D1Database,
  rawEvents: unknown,
  opts: { now?: number; origin?: string; allowedOrigins?: readonly string[] } = {},
): Promise<IngestResult> {
  const now = opts.now ?? Date.now();
  const result: IngestResult = { accepted: 0, rejected: 0, issues: [] };
  if (!Array.isArray(rawEvents)) {
    return { accepted: 0, rejected: 0, issues: [{ index: -1, reason: 'events must be an array' }] };
  }
  await ensureTelemetryStore(db);
  const statements: D1PreparedStatement[] = [];
  const insert = db.prepare(
    `INSERT OR IGNORE INTO telemetry_events
      (id, event, at, session_id, route, source, medium, campaign, content,
       variant, lang, value, item_count, correct_count, minutes, detail,
       return_opt_in, env_dev, env_ci, env_self_test, env_return_opt_in,
       schema_version)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  );
  rawEvents.slice(0, 500).forEach((raw, index) => {
    const v = validateEvent(raw, { now, origin: opts.origin, allowedOrigins: opts.allowedOrigins });
    if (!v.ok || !v.event) {
      result.rejected += 1;
      result.issues.push({
        index,
        reason: v.issues[0] && 'reason' in v.issues[0] ? v.issues[0].reason : 'invalid event',
      });
      return;
    }
    const e: TelemetryEvent = v.event;
    statements.push(
      insert.bind(
        e.id,
        e.event,
        e.at,
        e.sessionId ?? null,
        e.route ?? null,
        e.source ?? null,
        e.medium ?? null,
        e.campaign ?? null,
        e.content ?? null,
        e.variant ?? null,
        e.lang ?? null,
        e.value ?? null,
        e.itemCount ?? null,
        e.correctCount ?? null,
        e.minutes ?? null,
        e.detail ?? null,
        e.returnOptIn ? 1 : 0,
        e.env?.dev ? 1 : 0,
        e.env?.ci ? 1 : 0,
        e.env?.selfTest ? 1 : 0,
        e.env?.returnOptIn ? 1 : 0,
        e.schemaVersion,
      ),
    );
    result.accepted += 1;
  });
  if (statements.length > 0) {
    await db.batch(statements);
  }
  return result;
}

function rowToEvent(row: Record<string, unknown>): TelemetryEvent {
  const e: Record<string, unknown> = {
    schemaVersion: row.schema_version,
    id: row.id,
    event: row.event,
    at: row.at,
  };
  const map: [string, string][] = [
    ['session_id', 'sessionId'],
    ['route', 'route'],
    ['source', 'source'],
    ['medium', 'medium'],
    ['campaign', 'campaign'],
    ['content', 'content'],
    ['variant', 'variant'],
    ['lang', 'lang'],
    ['value', 'value'],
    ['item_count', 'itemCount'],
    ['correct_count', 'correctCount'],
    ['minutes', 'minutes'],
    ['detail', 'detail'],
  ];
  for (const [col, key] of map) {
    if (row[col] !== null && row[col] !== undefined) e[key] = row[col];
  }
  if (row.return_opt_in) e.returnOptIn = true;
  const env: Record<string, boolean> = {};
  if (row.env_dev) env.dev = true;
  if (row.env_ci) env.ci = true;
  if (row.env_self_test) env.selfTest = true;
  if (row.env_return_opt_in) env.returnOptIn = true;
  if (Object.keys(env).length > 0) e.env = env;
  return e as unknown as TelemetryEvent;
}

/** Read all stored events (bounded) and build the funnel report. */
export async function buildStoredReport(
  db: D1Database,
  opts: ReportOptions & { limit?: number } = {},
): Promise<FunnelReport> {
  const limit = opts.limit ?? 50000;
  await ensureTelemetryStore(db);
  const { results } = await db
    .prepare('SELECT * FROM telemetry_events ORDER BY at ASC LIMIT ?')
    .bind(limit)
    .all<Record<string, unknown>>();
  const events = (results ?? []).map(rowToEvent);
  return buildReport(events, opts);
}
