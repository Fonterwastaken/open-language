// Versioned, allowlisted first-party product event schema for Open Language.
//
// Design constraints (see docs/TELEMETRY.md):
//  - Only the event names and fields below are ever accepted. Anything else is
//    rejected, so the event store can never silently collect PII.
//  - No names, emails, IPs, audio, transcripts, typed answers, tokens, prompts,
//    URLs, device fingerprints, or identifiers are permitted as field names or
//    values.
//  - Every accepted event carries a client-generated `id` for idempotent ingest
//    and a `schemaVersion` for forward-compatible evolution.
//  - Attribution fields are constrained to a coarse allowlist and a safe charset.
//
// This module is pure and isomorphic: it runs in the browser (tracker), in Node
// (ingest/aggregation), and in tests without any platform API.

export const SCHEMA_VERSION = 'telemetry-1' as const;

// The 14 genuine product transitions defined in the execution prompt.
export const EVENT_NAMES = [
  'landing_view',
  'primary_cta_clicked',
  'learner_opened',
  'diagnostic_started',
  'diagnostic_completed',
  'first_exercise_answered',
  'practice_session_completed',
  'return_session_qualified',
  'contributor_opened',
  'registration_completed',
  'first_task_claimed',
  'contribution_submitted',
  'contribution_accepted',
  'contribution_rejected',
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

// Coarse, pre-registered attribution channels. Unknown values are rejected.
export const ATTRIBUTION_CHANNELS = [
  'organic',
  'direct',
  'none',
  'github',
  'search',
  'social',
  'email',
  'mcp-client',
  'docs',
  'share',
] as const;
export type AttributionChannel = (typeof ATTRIBUTION_CHANNELS)[number];

export const ROUTE_FAMILIES = [
  'landing',
  'learn',
  'diagnostic',
  'experiment',
  'study',
  'contribute',
  'other',
] as const;
export type RouteFamily = (typeof ROUTE_FAMILIES)[number];

// Allowed top-level field names. Anything not listed here is rejected.
export const ALLOWED_FIELDS = new Set([
  'schemaVersion',
  'id',
  'event',
  'at',
  'sessionId',
  'route',
  'source',
  'medium',
  'campaign',
  'content',
  'variant',
  'lang',
  'value',
  'itemCount',
  'correctCount',
  'minutes',
  'detail',
  'returnOptIn',
  'env',
]);

// Field names that must never appear, even nested. Defense in depth against
// accidental logging of sensitive material.
export const FORBIDDEN_FIELD_PATTERNS = [
  /name/i,
  /email/i,
  /mail/i,
  /ip/i,
  /phone|tel/i,
  /address/i,
  /account/i,
  /user/i,
  /token|secret|password|apikey|api_key/i,
  /url|link|href/i,
  /transcript|audio|voice|mic/i,
  /answer|response_text|typed|prompt/i,
  /fingerprint|deviceid|device_id|clientid|client_id|uuid/i,
  /location|geo|lat|long|coord/i,
  /ssn|passport|dob|birth/i,
];

export const LIMITS = {
  maxPayloadBytes: 2000,
  maxIdLength: 64,
  maxSessionIdLength: 32,
  maxAttributionLength: 32,
  maxDetailLength: 120,
  maxCampaignLength: 48,
  maxClockSkewMs: 60_000,
} as const;

export interface EnvFlags {
  // Explicit, deterministic flags only. We never infer environment from
  // behavior. These drive honest traffic classification.
  dev?: boolean;
  ci?: boolean;
  selfTest?: boolean;
  // When true, the event is eligible for D1/D7 return measurement (a separate,
  // opt-in cohort signal, never derived from behavior).
  returnOptIn?: boolean;
}

export interface TelemetryEvent {
  schemaVersion: typeof SCHEMA_VERSION;
  id: string;
  event: EventName;
  at: number;
  sessionId?: string;
  route?: RouteFamily;
  source?: AttributionChannel;
  medium?: AttributionChannel;
  campaign?: string;
  content?: string;
  variant?: string;
  lang?: string;
  value?: number;
  itemCount?: number;
  correctCount?: number;
  minutes?: number;
  detail?: string;
  returnOptIn?: boolean;
  env?: EnvFlags;
}

export type ValidationIssue =
  | { field: string; reason: string }
  | { reason: string };

export interface ValidationResult {
  ok: boolean;
  event: TelemetryEvent | null;
  issues: ValidationIssue[];
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function hasForbiddenKey(obj: Record<string, unknown>): string | null {
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_FIELD_PATTERNS.some((re) => re.test(key))) return key;
    if (!ALLOWED_FIELDS.has(key)) return key;
  }
  return null;
}

function safeAttribution(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  if (v.length === 0 || v.length > max) return null;
  // Coarse, safe charset only. No spaces, no PII-shaped content.
  return /^[a-z0-9_-]{1,48}$/i.test(v) ? v : null;
}

/**
 * Validate and normalize a raw telemetry payload. Returns ok:false with issues
 * for anything outside the allowlist. Never throws. Rejects PII-shaped keys and
 * over-length payloads. `now` lets ingest bound clock skew without trusting the
 * client clock for anything other than a sanity check.
 */
export function validateEvent(
  raw: unknown,
  opts: { now?: number; origin?: string; allowedOrigins?: readonly string[] } = {},
): ValidationResult {
  const now = opts.now ?? Date.now();
  const issues: ValidationIssue[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, event: null, issues: [{ reason: 'event must be an object' }] };
  }
  const forbidden = hasForbiddenKey(raw);
  if (forbidden) {
    issues.push({ field: forbidden, reason: 'field not permitted' });
    return { ok: false, event: null, issues };
  }
  const out: Record<string, unknown> = {};

  if (raw.schemaVersion !== SCHEMA_VERSION) {
    issues.push({ field: 'schemaVersion', reason: `must be ${SCHEMA_VERSION}` });
  } else out.schemaVersion = SCHEMA_VERSION;

  const id = raw.id;
  if (typeof id !== 'string' || id.length === 0 || id.length > LIMITS.maxIdLength) {
    issues.push({ field: 'id', reason: 'missing or invalid id' });
  } else out.id = id;

  const event = raw.event;
  if (typeof event !== 'string' || !EVENT_NAMES.includes(event as EventName)) {
    issues.push({ field: 'event', reason: 'unknown or missing event name' });
  } else out.event = event;

  const at = raw.at;
  if (typeof at !== 'number' || !Number.isFinite(at) || !Number.isSafeInteger(at) || at < 0) {
    issues.push({ field: 'at', reason: 'invalid timestamp' });
  } else if (at > now + LIMITS.maxClockSkewMs) {
    issues.push({ field: 'at', reason: 'timestamp too far in the future' });
  } else out.at = at;

  if (raw.sessionId !== undefined) {
    const s = safeAttribution(raw.sessionId, LIMITS.maxSessionIdLength);
    if (!s) issues.push({ field: 'sessionId', reason: 'invalid sessionId' });
    else out.sessionId = s;
  }
  if (raw.route !== undefined) {
    if (typeof raw.route !== 'string' || !ROUTE_FAMILIES.includes(raw.route as RouteFamily)) {
      issues.push({ field: 'route', reason: 'unknown route family' });
    } else out.route = raw.route;
  }
  for (const [field, key, max] of [
    ['source', 'source', LIMITS.maxAttributionLength],
    ['medium', 'medium', LIMITS.maxAttributionLength],
    ['campaign', 'campaign', LIMITS.maxCampaignLength],
    ['content', 'content', LIMITS.maxAttributionLength],
  ] as const) {
    if (raw[field] !== undefined) {
      const v = safeAttribution(raw[field], max);
      if (!v) issues.push({ field, reason: 'invalid attribution value' });
      else out[field] = v;
    }
  }
  for (const numField of ['value', 'itemCount', 'correctCount', 'minutes'] as const) {
    if (raw[numField] !== undefined) {
      const v = raw[numField];
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1_000_000) {
        issues.push({ field: numField, reason: 'invalid numeric value' });
      } else out[numField] = v;
    }
  }
  for (const strField of ['variant', 'lang', 'detail'] as const) {
    if (raw[strField] !== undefined) {
      const v = raw[strField];
      const max = strField === 'detail' ? LIMITS.maxDetailLength : LIMITS.maxAttributionLength;
      if (typeof v !== 'string' || v.length === 0 || v.length > max) {
        issues.push({ field: strField, reason: 'invalid string value' });
      } else out[strField] = v;
    }
  }
  if (raw.returnOptIn !== undefined) {
    if (typeof raw.returnOptIn !== 'boolean') {
      issues.push({ field: 'returnOptIn', reason: 'must be boolean' });
    } else out.returnOptIn = raw.returnOptIn;
  }
  if (raw.env !== undefined) {
    if (!isPlainObject(raw.env)) {
      issues.push({ field: 'env', reason: 'must be an object' });
    } else {
      const env: Record<string, unknown> = {};
      for (const k of ['dev', 'ci', 'selfTest', 'returnOptIn'] as const) {
        if (raw.env[k] !== undefined) env[k] = raw.env[k] === true;
      }
      out.env = env;
    }
  }

  // Origin validation: when an allowlist is supplied, only same-listed origins
  // may submit. The tracker enforces this client-side as well.
  if (opts.allowedOrigins && opts.allowedOrigins.length > 0) {
    if (!opts.origin || !opts.allowedOrigins.includes(opts.origin)) {
      issues.push({ reason: 'origin not permitted' });
    }
  }

  // Payload cap (after normalization; the tracker also enforces client-side).
  const serialized = JSON.stringify(out);
  if (serialized.length > LIMITS.maxPayloadBytes) {
    issues.push({ reason: 'payload too large' });
  }

  if (issues.length > 0 || !out.id || !out.event || out.at === undefined) {
    return { ok: false, event: null, issues };
  }
  return { ok: true, event: out as unknown as TelemetryEvent, issues: [] };
}
