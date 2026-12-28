# Production acceptance matrix — 2026-12-28 roadmap

Each roadmap item with its production evidence. Statuses are updated only when
the cited evidence exists; nothing here is marked verified on the basis of
local tests alone where production proof is required.

| # | Requirement | Production evidence | Merged commit(s) | CI / test evidence | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Merge PR #27; deploy frontend + contributor backend; verify all production routes | Live `deployment.json` revision is `0fbc734` (PR #23 merge, 2026-12-28T15:31Z) — Pages production has **not** deployed #26/#27/#28. Live old surfaces: `/`, `/contribute`, `mcp.openlang.app/health` (0.2.2), `/progress`, well-known cards | PR #27 `74b2f94`, PR #28 `84b2ef3` (merged) | Post-merge Monorepo CI + preview success on `84b2ef3`; **Static build check** (exact Pages pipeline) success on PR head `956c5fa` (run 52372345225) and on main `a5a259a` (run 52372893816) | **BLOCKED at Cloudflare Pages (operator): the identical build passes on GitHub runners, yet production still serves `0fbc734` after re-checking post-#29. Dashboard build logs/trigger config must be inspected (see Blockers).** |
| 2 | Activate production telemetry within D1 limits; verify ingestion + reporting | `POST /api/telemetry/events` (runs on Pages) | `418d489` (merged in PR #28) | Telemetry tests (21) pass; **Telemetry production check** runs `52371821709`, `52372039360` both concluded failure — consistent with old Pages deployment still serving the pre-activation function (honest 503). Sandbox cannot read run stdout (log host unreachable); conclusion recorded | **Blocked by Blocker 4 (Pages not deploying).** Code verified locally; live ingest verification re-runs automatically once Pages serves `84b2ef3`+. No new D1 consumed. |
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
4. **Cloudflare Pages production deployments are stale (hard evidence).**
   `GET https://openlang.app/deployment.json` → revision
   `0fbc73413a55de1d946605d8da8fcfa20e6dcfd9` = PR #23 merge
   (2026-12-28T15:31Z). PR #26 (18:21Z), #27 (19:25Z) and #28 (19:42Z) merges
   never became production: `/diagnostic`, `/experiment`, `/study`,
   `/sitemap.xml`, `/llms.txt` are absent live, and the telemetry production
   check fails against the pre-activation deployment. The pinned audio
   snapshot origin is alive and matches its lock; the full static build now
   runs in the **Static build check** GitHub workflow. Operator action:
   open the Pages project's deployment/build logs for `main`, confirm
   production branch + build command (`npm run build:static`) + output
   directory (`public-beta`), fix/retry the failing build, then re-run the
   Telemetry production check and re-verify all routes. Until then items
   1, 2 and 6 cannot be marked production-verified.
   Update 2026-12-28 evening: the exact Pages pipeline
   (`build:static` + `verify:release` + artifact assertions) passes on
   GitHub runners (runs 52372345225, 52372893816), and `deployment.json`
   was re-checked after the PR #29 merge — still `0fbc734`. The failure is
   therefore in the Cloudflare-side trigger/configuration, not the code.

## Critical acceptance test (operator journey)

Discover via `/llms.txt` or search → `/contribute` token → `runner doctor`
(~1 min) → `runner session --budget-minutes 10` or agent prompt → submit →
`get_lineage` shows staged → later, after maintainer attestation, the same
lineage shows pack/version + curriculum refs, mirrored on `/experiment`
receipts. Queue replenishes itself (plan dependencies unlock on staging;
curriculum batches + follow-ups generate automatically) with no manual queue
population by the maintainer beyond attestation decisions.
