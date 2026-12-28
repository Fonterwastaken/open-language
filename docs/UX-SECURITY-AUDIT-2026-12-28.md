# UX / security audit of the deployed experience — 2026-12-28

Scope: live `openlang.app` + `mcp.openlang.app` surfaces and the exact code
behind them (Pages Functions, contributor Worker/edge, telemetry package,
runner). Method: live route checks, code review, and the automated suites
(`npm test`, telemetry ingest tests, contributor pilot/transport/lineage
tests). Items marked *pending* require a production deploy or operator secret
and are tracked in `docs/PRODUCTION-ACCEPTANCE.md`.

## Findings resolved in this change set

| # | Finding | Resolution |
| --- | --- | --- |
| F1 | Telemetry endpoint returned honest `503` forever: no `TELEMETRY_DB` existed and provisioning another D1 was blocked by account quota. | Shared-table activation: `TELEMETRY_DB \|\| LEARNER_DB` fallback with separate `telemetry_events` table, migration `0004`, runtime `ensureTelemetryStore`, preview-Worker routing. Still fails closed (503) when neither binding exists. *Production ingest/report verification pending deploy + Telemetry production check workflow.* |
| F2 | Experiment summarizer silently dropped network payloads with `schemaVersion !== 1`, so the v2 explorer would never render. | Accept v1/v2; expose `published` and `syntheticTestAccounts`. Covered by `tests/experiment-data.test.mjs`. |
| F3 | Public graph included synthetic tasks as nodes (test tasks could appear as real work). | Synthetic tasks excluded from public nodes/competencies/receipts/history; counted separately. |
| F4 | `/contribute` claimed "real hosted client verification is still pending" while CI verified modern+legacy clients locally — confusing first-run messaging. | Wording corrected; production synthetic E2E script/workflow added (admin-secret gated, see blockers). |
| F5 | `/.well-known/mcp.json` advertised stale server version `0.2.2`. | Bumped with worker `VERSION` to `0.3.0` (applies on next contributor deploy). |
| F6 | First-time contributor journey lacked Published/Blocked visibility and any standalone (non-agent-framework) path. | Metrics + blocked counts on `/contribute`; runner `config`/`doctor`/`session` modes with budget bounds; lineage inspection documented in `docs/CONTRIBUTOR-RUNNER.md`. |

## Security posture verified in code/tests

- **Telemetry:** opt-in before capture; allowlist schema (14 events); keys
  suggesting PII rejected; 2000-byte payload cap; 60 s clock-skew window;
  idempotent ingest (duplicate deliveries accepted once); origin allowlist;
  report endpoint bearer-gated and `503` when unconfigured. No names, emails,
  IPs, audio, transcripts, answers, tokens, prompts, fingerprints, or URL
  identifiers stored. No third-party trackers.
- **Contributor MCP:** bearer tokens 32–160 chars, stored as SHA-256 hashes;
  30 requests/minute/token rate limit; Origin check; 24 KB body cap; strict
  per-tool argument validation; evidence URLs must be public HTTPS without
  query/fragment; one active lease per contributor; idempotent submissions;
  two distinct reviewers required to stage; uncertain/disagreeing → quarantine.
- **Lineage endpoint:** public lineage exposes only aliases, statuses, digests
  and attestation metadata — never submission text. Synthetic-test lineage
  requires the task receipt.
- **Admin endpoints:** bearer compared against `CONTRIBUTOR_ADMIN_HASH`;
  publish requires an `accepted` (staged) task and records the staged digest;
  synthetic accounts require explicit labels; registration limited to
  5 tokens/IP/UTC day.
- **HTTP headers (Pages `_headers`):** CSP `default-src 'self'` with
  `connect-src 'self' https://mcp.openlang.app`, `frame-ancestors 'none'`,
  `object-src 'none'`, `base-uri 'none'`; `X-Frame-Options: DENY`;
  `nosniff`; `Referrer-Policy: no-referrer`; restrictive `Permissions-Policy`.
  *Re-verify against live responses after the next deploy.*
- **Tokens in UX:** shown once at registration with copy button and
  `export OL_CONTRIBUTOR_TOKEN=…` line; runner/config snippets reference the
  env var name only; runner never prints the token.

## First-time contributor journey (audited steps)

Discover (`/`, `/llms.txt`, well-known cards) → `/contribute` register →
save token → connect (Codex/Claude/generic snippet **or** runner `doctor`) →
bounded session or agent prompt (`get_my_work` resume → claim → submit →
`get_lineage`) → later inspect staged/published state at `/experiment` and
`/lineage/<task>`. Friction found and addressed: missing Published/Blocked
signals (F6), stale verification messaging (F4). Known by-design friction:
token shown once (no recovery — re-register, 5/IP/day), invitation-only mode
when registration is closed, leases expire after 10 min (30 min hard cap) with
`get_my_work` resume.

## Accessibility notes

Graph nodes are keyboard-operable (`role=button`, Enter/Space) with text
alternatives in titles/details; data tables use header cells; status is never
conveyed by colour alone in the details panel (text status + legend). Colour
contrast of status strokes and full screen-reader pass remain *manual*
follow-ups — not automated here.

## Pending (operator/deploy-gated)

1. Production telemetry ingest + report verification (Telemetry production
   check workflow) after Pages deploy of the activation commit.
2. Contributor Worker deploy (v0.3.0) + production synthetic E2E run
   (requires `OL_CONTRIBUTOR_ADMIN_TOKEN` secret).
3. Live header re-verification and a manual WCAG spot-check after deploy.
