# Phase 0 baseline audit (2026-12-28)

Verified against the actual repository and the live deployment. Where a number
could not be verified, this document says so instead of estimating.

## Verified live state

Authoritative source: `GET https://mcp.openlang.app/progress`
(`deploy/contributor/worker.mjs`), fetched 2026-12-28.

| Signal | Verified value |
|---|---|
| Tasks by status | `available: 27` (no leased/review/accepted shown) |
| Available tasks by language | ar 1 · es 10 · ja 2 · ko 2 · pl 2 · zh 10 |
| Activity, 2026-12-15 … 2026-12-28 | submitted 0 and accepted 0 on all 14 days |
| Leaderboard | empty |
| `activeContributors` | **0** |
| `pilot` | `true` |

Cloudflare dashboard analytics were not accessible from the execution
environment (no credentials), and no traffic number is claimed here. The
progress endpoint above is the only authoritative product count used.

## Architecture findings (repo-verified)

- **Deployment:** production = Cloudflare Pages (`public-beta` static release +
  Pages Functions in `functions/api/`). Branch previews use a separate Worker
  with a separate preview D1 (`open-language-learner-preview`) — production DB
  is never bound to previews.
- **Routing:** `/` = landing (indexable), `/learn` = SPA (`noindex`, by design),
  `/contribute` = contributor edge worker (token registration + onboarding).
  There was previously no `/diagnostic`, `/experiment`, or `/study` page.
- **Measurement before this iteration:** device-local pilot counters and
  opt-in local diagnostics only (`packages/learner-experience/src/pilot.ts`,
  `DIAG_OPT` in `apps/web/main.ts`). **No network product telemetry existed**,
  so acquisition → activation → retention was unmeasurable.
- **Contributor counts:** the progress endpoint is authoritative and already
  renders live counts on the landing page with graceful failure.

## Bottleneck assessment

1. **Contributor acquisition is the first observed bottleneck.** There were 27
   available tasks, zero submitted or accepted in 14 days, and zero non-revoked
   tokens at the snapshot. Claims and independent operator histories were not
   measured, so the exact funnel break is unknown. Any “agents participated” claim today would be
   fabrication; none is made.
2. **Learner activation was unmeasurable.** Without first-party events, there
   was no trustworthy way to know landing→learn→first-answer conversion.
   This is now instrumented (opt-in), but honest baseline rates can only be
   reported after deployment accumulates consented events. Until then, no
   conversion numbers are claimed.
3. **Diagnostic/entry:** the learning space had a “starting check” concept
   inside onboarding, but no stable public `/diagnostic` route to link to or
   measure. Now implemented as a standalone page reusing the same evidence model.

## Decisions taken

- Build telemetry as a shared pure package (schema/tracker/aggregator/D1
  helpers) rather than ad-hoc snippets, so client, ingest, and tests agree.
- Consent defaults off; the endpoint refuses to fake acceptance before the D1
  binding exists (503 `provisioned:false`).
- Diagnostic = new thin page over the existing evidence/replay machinery; no
  framework migration, no new grading logic, evidence flows into `/learn`.
- Experiment page reads only the authoritative endpoint, caches the last
  verified snapshot with a timestamp, and renders “unavailable” rather than
  zeros when neither is reachable.
- `/study` publishes methodology before results; no efficacy claims.

## Explicitly not claimed

- No participant, contributor, retention, conversion, ranking, or efficacy
  numbers beyond the verified snapshot above.
- `activeContributors: 0` is a snapshot count of non-revoked contributor
  accounts, not a windowed activity count, a measure of unique people or a
  verification of independent operators.
