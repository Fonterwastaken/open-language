// First-party telemetry endpoint (production runs on Cloudflare Pages).
//
// Routes:
//   POST /api/telemetry/events  — validate + idempotently ingest a batch.
//   GET  /api/telemetry/report  — funnel report. Requires a bearer token
//                                 (TELEMETRY_REPORT_TOKEN) so analytics stay
//                                 private; never public by default.
//
// Honesty rules:
//  - Until the operator provisions a TELEMETRY_DB D1 binding, ingest returns
//    503 {provisioned:false}. We never fake acceptance.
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

  if (path === '/api/telemetry/events' && request.method === 'POST') {
    if (!env.TELEMETRY_DB) {
      return json(503, { error: 'telemetry store not provisioned', provisioned: false });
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
    const result = await ingestBatch(env.TELEMETRY_DB, events, {
      origin,
      allowedOrigins: allowedOrigins(env),
    });
    return json(200, { accepted: result.accepted, rejected: result.rejected, issues: result.issues });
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
    if (!env.TELEMETRY_DB) {
      return json(503, { error: 'telemetry store not provisioned', provisioned: false });
    }
    const windowDaysRaw = Number(url.searchParams.get('windowDays') ?? '');
    const minSampleRaw = Number(url.searchParams.get('minSample') ?? '');
    const report = await buildStoredReport(env.TELEMETRY_DB, {
      windowDays: Number.isFinite(windowDaysRaw) && windowDaysRaw > 0 ? windowDaysRaw : undefined,
      minSample: Number.isFinite(minSampleRaw) && minSampleRaw > 0 ? minSampleRaw : undefined,
    });
    return json(200, report);
  }

  return json(404, { error: 'not found' });
};
