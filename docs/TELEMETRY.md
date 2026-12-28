# First-party telemetry (telemetry-1)

Open Language measures its own funnel with a small, first-party, opt-in event
system. There are deliberately **no third-party trackers or pixels**.

## Principles

1. **Opt-in before capture.** Consent defaults to off. The tracker evaluates
   the consent gate *before* constructing, buffering, or sending anything.
   Declining stores an explicit refusal; withdrawing clears buffered events.
2. **No PII, by schema.** The shared validator (`packages/telemetry`) accepts
   only an allowlist of fields and rejects PII-shaped keys (name, email, IP,
   token, transcript, answer, URL, fingerprint, …) as well as unknown fields.
   The D1 table has no columns that could hold such data.
3. **Idempotent ingest.** Every event carries a client-generated `id`;
   re-delivery is deduplicated server-side (`INSERT OR IGNORE`).
4. **Honest classification.** Traffic is labeled synthetic / dev /
   automated-known / human-like only from explicit flags. *Human-like is never
   reported as confirmed human.* Synthetic, CI, and local events are excluded
   from product denominators in reports.
5. **No fabricated acceptance.** Until the operator provisions `TELEMETRY_DB`,
   the ingest endpoint returns `503 {provisioned:false}`. It never pretends
   events were stored.

## Events (schemaVersion `telemetry-1`)

The 14 required transitions: `landing_view`, `primary_cta_clicked`,
`learner_opened`, `diagnostic_started`, `diagnostic_completed`,
`first_exercise_answered`, `practice_session_completed`,
`return_session_qualified`, `contributor_opened`, `registration_completed`,
`first_task_claimed`, `contribution_submitted`, `contribution_accepted`,
`contribution_rejected`.

Optional fields are constrained: `sessionId` (ephemeral, per page load, never
persisted or derived from a device property), `route` family, coarse
attribution (`source`/`medium`/`campaign`/`content`, safe charset only),
`lang`, `variant`, numeric `value`/`itemCount`/`correctCount`/`minutes`,
short `detail`, `returnOptIn`, and explicit `env` flags (`dev`/`ci`/
`selfTest`/`returnOptIn`).

## Where events are emitted today

| Event | Surface | Notes |
|---|---|---|
| `landing_view` | landing, experiment, study | fires only after opt-in |
| `primary_cta_clicked` | marked CTAs (`data-primary-cta`) | landing start-learning, diagnostic continue, experiment join, study diagnostic |
| `learner_opened` | learning space boot | route family `learn` |
| `first_exercise_answered` | learning space boot | once per device, after first validated answer exists; dedupe marker set only after a successful consented track |
| `practice_session_completed` | existing `sessionSink` | practice mode only; carries attempts, minutes, planned flag |
| `return_session_qualified` | learning space boot | once per returning day (device-local first-open comparison), opt-in gated |
| `diagnostic_started/completed` | `/diagnostic` | completed carries item/correct counts and minutes |
| `contributor_opened` | schema-ready | the `/contribute` page is served by the contributor edge worker (separate deployment with its own CSP); wiring its emission is a follow-up — counts there remain authoritative via `/progress` |

The contributor-lifecycle events (`registration_completed`, `first_task_claimed`,
`contribution_*`) are defined in the schema and validated server-side, but are
**not yet emitted** by the contributor worker. Until they are, contributor
funnel truth comes from the progress endpoint, not from telemetry.

## Aggregation and reporting

`buildReport` (packages/telemetry/src/aggregate.ts) produces three funnels
(learner, contributor, diagnostic) with explicit denominators, per-step rates,
and low-sample flags (denominator < `minSample`, default 30). D1/D7 returns are
computed only for opted-in, matured cohorts; otherwise they report
`available:false` with a reason. Pageviews, sessions, starts, activated
learners, and contributors are separate units and are never mixed.

## Provisioning (operator)

Production runs on Cloudflare Pages; bindings are dashboard-managed.

1. Create the database: `wrangler d1 create open-language-telemetry`.
2. Apply the schema: `wrangler d1 execute open-language-telemetry --file=migrations/telemetry/0001_telemetry_events.sql`.
3. Bind it on the Pages project as `TELEMETRY_DB`.
4. (Optional) set `TELEMETRY_ALLOWED_ORIGINS` (comma-separated; default
   `https://openlang.app`) and `TELEMETRY_REPORT_TOKEN` (secret) to enable
   `GET /api/telemetry/report`.

Until step 3, `POST /api/telemetry/events` returns 503 honestly. The report
endpoint returns 503 until a token is configured, and then requires
`Authorization: Bearer <token>` — analytics are never public by default.

## Privacy pointers

- Consent key: `open-language-telemetry-opt` (localStorage, `yes` only).
- The banner and the learning-space Settings toggle ("Share anonymous usage
  counts") are the two consent surfaces; withdrawing clears the buffer.
- See `apps/web/privacy.html` for the user-facing disclosure.
