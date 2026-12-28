-- First-party telemetry event store (telemetry-1 schema).
-- Apply to the TELEMETRY_DB D1 database:
--   wrangler d1 execute open-language-telemetry --file=migrations/telemetry/0001_telemetry_events.sql
-- Provisioning: wrangler d1 create open-language-telemetry, then bind it as
-- TELEMETRY_DB on the production Pages project. No PII columns exist by design.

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
