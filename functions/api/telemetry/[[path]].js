// First-party telemetry endpoint (production runs on Cloudflare Pages).
//
// Routes:
//   POST /api/telemetry/events  — validate + idempotently ingest a batch.
//   GET  /api/telemetry/report  — funnel report. Requires a bearer token
//                                 (TELEMETRY_REPORT_TOKEN) so analytics stay
//                                 private; never public by default.
//
// Storage: env.TELEMETRY_DB when a dedicated database is provisioned;
// otherwise the existing LEARNER_DB binding in the same environment is used
// with a separate telemetry_events table. This avoids consuming another D1
// database from the account quota. Preview bindings point at the preview DB.
//
// Honesty rules:
//  - Until either binding exists, ingest returns 503 {provisioned:false}.
//    We never fake acceptance.
//  - Server-side validation mirrors the client schema exactly (shared code in
//    packages/telemetry). PII-shaped payloads are rejected, not stored.
//  - POST requires an Origin in TELEMETRY_ALLOWED_ORIGINS (default
//    https://openlang.app). This is a same-origin product surface only.

import { ingestBatch, buildStoredReport } from '../../../dist/packages/telemetry/src/d1.js';

function json(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

function allowedOrigins(env) {
  const raw = env.TELEMETRY_ALLOWED_ORIGINS;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return ['https://openlang.app'];
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const onRequest = async ({ request, env }) => {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');

  const db = env.TELEMETRY_DB || env.LEARNER_DB;
  const storage = env.TELEMETRY_DB ? 'telemetry-db' : env.LEARNER_DB ? 'learner-db-shared-table' : 'unbound';

  if (path === '/api/telemetry/events' && request.method === 'POST') {
    if (!db) {
      return json(503, { error: 'telemetry store not provisioned', provisioned: false, storage });
    }
    const origin = request.headers.get('origin') ?? '';
    if (!allowedOrigins(env).includes(origin)) {
      return json(403, { error: 'origin not permitted' });
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return json(400, { error: 'invalid JSON body' });
    }
    const events = Array.isArray(body?.events) ? body.events : null;
    if (!events) return json(400, { error: 'expected {events: [...]}' });
    const result = await ingestBatch(db, events, {
      origin,
      allowedOrigins: allowedOrigins(env),
    });
    return json(200, { accepted: result.accepted, rejected: result.rejected, issues: result.issues, storage });
  }

  if (path === '/api/telemetry/report' && request.method === 'GET') {
    const token = env.TELEMETRY_REPORT_TOKEN;
    if (!token) {
      return json(503, { error: 'report not configured', configured: false });
    }
    const auth = request.headers.get('authorization') ?? '';
    const presented = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!timingSafeEqual(presented, token)) {
      return json(401, { error: 'unauthorized' });
    }
    if (!db) {
      return json(503, { error: 'telemetry store not provisioned', provisioned: false, storage });
    }
    const windowDaysRaw = Number(url.searchParams.get('windowDays') ?? '');
    const minSampleRaw = Number(url.searchParams.get('minSample') ?? '');
    const report = await buildStoredReport(db, {
      windowDays: Number.isFinite(windowDaysRaw) && windowDaysRaw > 0 ? windowDaysRaw : undefined,
      minSample: Number.isFinite(minSampleRaw) && minSampleRaw > 0 ? minSampleRaw : undefined,
    });
    return json(200, report);
  }

  return json(404, { error: 'not found' });
};
