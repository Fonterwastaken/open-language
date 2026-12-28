# Deployment and rollback — operator runbook

Last reconciled against live production on 2026-12-28. This replaces the older
snapshot that described hosted deployment as blocked; production is live
(health: `https://mcp.openlang.app/health`, frontend at `https://openlang.app`).

## Current topology

| Surface | How it deploys | Data |
| --- | --- | --- |
| Frontend + Pages Functions (`openlang.app`, `/learn`, `/diagnostic`, `/experiment`, `/study`, `/api/learner`, `/api/telemetry`) | Cloudflare Pages Git-connected build from `main` (`build:static`); Functions from `functions/` | Learner D1 via `LEARNER_DB` binding (production env). Telemetry reuses the same database in a separate `telemetry_events` table unless a dedicated `TELEMETRY_DB` is bound (see below). |
| Contributor backend (`mcp.openlang.app`, `openlang.app/contribute*`) | Worker `open-language-contributor-pilot` (`deploy/contributor/wrangler.jsonc`): manual GitHub workflow **Deploy contributor Worker** or `wrangler deploy` | Durable Object SQLite (`mandarin-pilot-v2`). Schema + column migrations + task-supply seeding run idempotently in the DO constructor. |
| Branch previews | `wrangler.jsonc` + `deploy/worker/` preview Worker | Separate preview D1 (`open-language-learner-preview`). Never point previews at production databases. |

## Telemetry activation (D1-limit safe)

Production telemetry does **not** need a new D1 database:

1. The Pages Function uses `env.TELEMETRY_DB || env.LEARNER_DB`. With only the
   existing learner binding, events land in the `telemetry_events` table of the
   environment-specific learner D1 (production rows only from production).
2. Table/indexes are created by migration
   `migrations/learner-cloud/0004_telemetry_events.sql` **or** automatically on
   first use (`ensureTelemetryStore`). Applying the migration explicitly is
   still recommended:
   `npx wrangler d1 migrations apply <learner-db> --remote`
   (database name from the Pages `LEARNER_DB` binding).
3. Optional secret `TELEMETRY_REPORT_TOKEN` enables
   `GET /api/telemetry/report` (bearer-required; `503 {configured:false}` when
   unset). Without the secret the report stays private by failing closed.
4. Verify with the manual workflow **Telemetry production check**
   (`.github/workflows/telemetry-production-check.yml`): it sends one flagged
   self-test event, one duplicate, and one PII-shaped payload that must be
   rejected. Exit 2 means the store is not provisioned on that deployment.

## Contributor Worker deploy

Prerequisites (GitHub repo secrets, operator-provisioned):
`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. The worker's existing
`CONTRIBUTOR_ADMIN_HASH` secret must remain set.

1. **Deploy contributor Worker (manual)** workflow → type `DEPLOY`, **or**
   locally: `npx wrangler deploy -c deploy/contributor/wrangler.jsonc`
   from `deploy/contributor/` with Cloudflare auth.
2. The DO constructor applies `schema.mjs`, adds any missing v3 columns to
   existing tables, seeds the 81-task supply (`seed_supply_v3`) on first run,
   and backfills `created` lineage events. All steps are idempotent.
3. Verify: `GET /health` returns `version 0.3.0`; `GET /progress` returns
   `network.schemaVersion 2`; open `/contribute` (published/blocked metrics);
   run the **Contributor synthetic E2E** workflow (below).

## Synthetic production verification

Manual workflow **Contributor synthetic E2E (production)** requires repo secret
`OL_CONTRIBUTOR_ADMIN_TOKEN` — a bearer token whose SHA-256 equals the worker's
`CONTRIBUTOR_ADMIN_HASH`. It creates three labelled `synthetic-test` accounts
plus one flagged synthetic task, runs claim → submit → 2 reviews → staged →
admin-attested synthetic publication via official MCP clients, verifies the
digest matches lineage, checks headline counts exclude synthetic activity, and
revokes the accounts. Without the secret it exits 2 (skipped) — that is a
documented operator blocker, not a pass.

## Pre-deploy gates (run on the exact commit)

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run science:check
npm run sync:check
npm run verify:release   # where the full static build is available
```

## Rollback

- **Frontend/Pages:** redeploy the previous verified Pages deployment.
  Telemetry rollback is code-only: the `telemetry_events` table is additive;
  reverting the function restores the honest `503 {provisioned:false}` state.
  Never delete learner data as part of rollback.
- **Contributor Worker:** pause via `POST /admin/pause` (admin bearer), then
  redeploy the previous verified commit (`wrangler rollback` or deploy the old
  ref). **Never delete Durable Object state.** Schema changes are additive
  (`ADD COLUMN`, new tables); old code ignores new columns/tables.
- **After any rollback:** verify `/health`, `/progress`, queue counts, and one
  read-only learner path before reopening registration/contributions.

## If Pages production looks stale (check first)

`GET https://openlang.app/deployment.json` stamps the revision of the live
deployment. If it does not match current `main` HEAD, production is serving an
old deployment — this happened on 2026-12-28 (live revision stuck at the
PR #23 merge while #26/#27/#28 landed). Diagnose in the Cloudflare Pages
dashboard: latest production build for branch `main`, its log tail, build
command and output directory (`public-beta`). The **Static build check**
GitHub workflow runs the identical `npm run build:static && npm run
verify:release` pipeline on GitHub runners; if that is green while Pages is
red, the cause is dashboard configuration/environment, not the code. The
build also downloads the pinned audio snapshot
(`content/mandarin/open-audio-lock.json` origin) — confirm that origin still
serves the locked revision.

## Remaining operator-only blockers

These cannot be completed from the sandbox (no Cloudflare credentials there)
and are tracked in `docs/PRODUCTION-ACCEPTANCE.md`:

1. `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` repo secrets (enables the
   manual contributor deploy workflow; otherwise deploy via local wrangler).
2. `OL_CONTRIBUTOR_ADMIN_TOKEN` repo secret (enables production synthetic E2E).
3. Optional `TELEMETRY_REPORT_TOKEN` Pages secret (enables private telemetry
   report; telemetry ingestion works without it via runtime table creation).
