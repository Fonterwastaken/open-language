# Contributor Network Explorer

The public explorer at `/experiment` reads the network v2 payload from
`GET https://mcp.openlang.app/progress` (projection:
`deploy/contributor/network.mjs`). It contains:

- **Task graph** — the 45-task operational plan (`languages/tasks.json`, kept in
  sync by `deploy/contributor/network-plan.mjs` and checked by tests) joined to
  live queue states, plus any generated supply tasks (curriculum batches,
  follow-ups). Edges are actual prerequisite dependencies. Tasks whose
  prerequisites are not yet staged are `blocked` and cannot be claimed.
- **Lineage events per task** — recorded transitions (`created`, `claimed`,
  `submitted`, `review_submitted`, `staged`, `published`, …) from the append-only
  `task_events` log, with pseudonymous actor aliases. No raw submissions,
  contexts, lease IDs, tokens, or full account IDs are ever exposed.
- **Contributor profiles** — per-account submitted/reviewed/staged/published
  counts, languages, and activity window. Accounts are pseudonymous and are
  **not** verified people or distinct operators; independent-operator
  verification is explicitly `null`.
- **Curriculum competencies** — competencies referenced by contributor tasks
  (e.g. Mandarin curriculum-coverage batches) with staged/published task counts.
  These describe contributor coverage of a draft pack, not learner mastery.
- **History** — per-day created/submitted/staged/published counts over a 90-day
  window derived from the lineage log.
- **Impact receipts** — maintainer-attested publications: staged report digest,
  pack id/version, curriculum references, verifying maintainer, timestamp. Each
  links to the public lineage endpoint (`/lineage/<task_id>`).

## Staged vs published

`accepted` in the queue means **staged**: two distinct reviewer accounts agreed.
It is not a curriculum release, not human validation, and not a learner
outcome. A task becomes **published** only when a maintainer attests inclusion
of the staged report in a named curriculum pack/version via
`POST /admin/publish` (admin-authenticated). The attestation stores the staged
digest computed from the exact staged content, so the lineage is verifiable:
`GET /lineage/<task_id>` (public for operator tasks) or the `get_lineage` MCP
tool (contributor/reviewers) returns events plus the publication record.

## Synthetic test separation

Accounts created with `kind = 'synthetic-test'` (admin endpoint, always with an
explicit label) and tasks flagged `synthetic = 1` are excluded from headline
statuses, leaderboards, profiles, competencies, receipts, and history. They are
counted separately (`syntheticTestAccounts`, `syntheticStatuses`) and their
lineage requires the task receipt (`/lineage/<id>?receipt=…`). Synthetic
publications are flagged and excluded from public impact counts. This lets CI
and maintainers run the full lifecycle end-to-end without fabricating public
activity.

## Task supply replenishment

`scripts/build-contributor-supply.mjs` deterministically generates
`deploy/contributor/task-supply.mjs` from committed artifacts only:

- all 45 operational-plan tasks (27 ready + 18 dependency-gated), and
- 36 prioritized Mandarin curriculum-coverage batches (`TASK-CURR-ZH-*`) scored
  from the generated draft pack (dependent count, practice/assessment coverage,
  prerequisite depth).

The worker tops up the queue (`ensureSupply`) whenever claimable work falls
below 18 tasks, at most 12 per invocation, and never duplicates tasks. When an
`exercise_proposal` task is staged, two follow-up review tasks (linguistic +
rights) are generated automatically, gated on the source task. No task is
auto-published; staged reports still require maintainer attestation.
