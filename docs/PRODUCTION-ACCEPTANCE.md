# Production acceptance matrix — 2026-12-28 roadmap

Each roadmap item with its production evidence. Statuses are updated only when
the cited evidence exists; nothing here is marked verified on the basis of
local tests alone where production proof is required.

| # | Requirement | Production evidence | Merged commit(s) | CI / test evidence | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Merge PR #27; deploy frontend + contributor backend; verify all production routes | PR #27 merge `74b2f94`; live: `/` , `/contribute`, `mcp.openlang.app/health` (0.2.2), `/progress`, well-known cards | `74b2f941747cb05de5a71709d63c1c58383e8211` | Post-merge CI + public-preview browser acceptance on `main` | **Frontend routes verified live post-merge for `/`, `/contribute`, `/health`, `/progress`, well-known. `/diagnostic`, `/experiment`, `/study`, `/sitemap.xml` fetch failed at first check — re-verification required after Pages build settles (see Blockers).** |
| 2 | Activate production telemetry within D1 limits; verify ingestion + reporting | Endpoint `POST /api/telemetry/events`, report `GET /api/telemetry/report` | Activation commit on this branch (shared learner-D1 table, migration 0004, runtime ensure) | `tests/telemetry*.test.mjs` (21) pass locally; manual **Telemetry production check** workflow performs live ingest/idempotency/PII/report-gate checks | **Code complete; production verification pending Pages deploy + workflow run.** No new D1 consumed (count unchanged). |
| 3 | Standalone contributor runner: connect → budget → work → inspect ≤ ~2 min; tested vs production MCP with synthetic accounts | Runner `config`/`doctor`/`session`; production flow via **Contributor synthetic E2E** workflow | Runner + E2E commits on this branch | Local: transport test (modern+legacy official clients), lineage test, runner smoke (config/doctor paths). Production: synthetic E2E workflow (admin-secret gated) | **Runner complete locally. Production run blocked on `OL_CONTRIBUTOR_ADMIN_TOKEN` secret (operator).** |
| 4 | Continuously replenished, pedagogically prioritized tasks beyond the initial 27 | Queue grows from seeded 27 → 81 supply tasks (45 plan incl. 18 dependency-gated + 36 Mandarin curriculum batches); auto follow-ups on staged proposals | Supply builder + worker replenishment commits | `tests/contributor-lineage.test.mjs` replenishment + gating tests pass | **Implemented; live queue effect pending contributor Worker deploy (v0.3.0).** |
| 5 | Full lineage: task → review → staging → publication → curriculum inclusion | `get_lineage` MCP tool; `GET /lineage/<task_id>`; publications on `/experiment`; admin `/admin/publish` with staged-digest attestation | Lineage commits on this branch | Lineage tests (events sequence, digest, follow-ups, synthetic gating) pass; digest cross-check built into production E2E script | **Implemented locally; production attestation pending Worker deploy + synthetic E2E run.** No fabricated publications: zero until a maintainer attests. |
| 6 | Interactive historic network: profiles, leaderboards, history, competencies, receipts | https://openlang.app/experiment network v2 (graph + profiles + competencies + 90-day history + receipts) | Explorer commits on this branch | `tests/experiment-data.test.mjs`, `contributor-network.test.mjs` pass; build passes | **Implemented; production render pending Pages deploy verification of `/experiment`.** |
| 7 | Remaining scientific evaluation + product-led distribution | `docs/SCIENCE-EVALUATION.md`; `examples/science-power.mjs`; `/llms.txt`, sitemap, well-known cards | Science/distribution commits on this branch | `science:check` gate; power script deterministic output (N=240 ⇒ d≈0.36 @80% pre-attrition) | **Planning artifacts complete. EXP-HUM-001 remains planned/not run — no efficacy evidence exists or is claimed.** |
| 8 | UX/security audit of deployed experience, esp. first-time contributor | `docs/UX-SECURITY-AUDIT-2026-12-28.md` | Audit doc + fixes (F1–F6) on this branch | Live route checks + full test suites | **Audit complete for code/live surfaces; live header re-verification pending deploy.** |

## Explicit blockers (operator-only)

1. **Cloudflare credentials absent from sandbox/CI secrets** — contributor
   Worker deploy and any D1 inspection must run via the manual
   **Deploy contributor Worker** workflow (needs `CLOUDFLARE_API_TOKEN`,
   `CLOUDFLARE_ACCOUNT_ID`) or local `wrangler deploy`. Frontend deploys are
   Git-connected from `main` and need no secret here.
2. **`OL_CONTRIBUTOR_ADMIN_TOKEN` repo secret absent** — production synthetic
   E2E exits 2 (skipped) until provisioned; local synthetic E2E equivalents
   pass in CI tests (transport + lineage).
3. **Optional `TELEMETRY_REPORT_TOKEN`** — ingestion works without it (runtime
   table creation on the existing learner D1); the private report endpoint
   stays `503 {configured:false}` until set.
4. **Frontend route re-verification** — `/diagnostic`, `/experiment`,
   `/study`, `/sitemap.xml` were not fetchable at the first post-merge check;
   must be re-checked once the Pages build for the merge commit completes.

## Critical acceptance test (operator journey)

Discover via `/llms.txt` or search → `/contribute` token → `runner doctor`
(~1 min) → `runner session --budget-minutes 10` or agent prompt → submit →
`get_lineage` shows staged → later, after maintainer attestation, the same
lineage shows pack/version + curriculum refs, mirrored on `/experiment`
receipts. Queue replenishes itself (plan dependencies unlock on staging;
curriculum batches + follow-ups generate automatically) with no manual queue
population by the maintainer beyond attestation decisions.
