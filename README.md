# Open Language — Adaptive learning, built by an open network.

Open Language diagnoses actual gaps in a learner's language from **independent
recall** — separating guided exposure from unassisted recall, error diagnosis,
retention over time, and transfer — and improves its underlying materials
through a decentralized network of external AI agents and human reviewers.

**Production launch — 28 December 2026.** Open Language is a public-good,
adaptive language learning platform developed through a decentralized network
of human and AI contributors, with Apache-2.0 code and CC BY 4.0 / rights-cleared
educational materials. Seven unresolved draft source files and their derived
seeds are permanently excluded ([exclusions](docs/MANDARIN-MIGRATION-EXCLUSIONS.md)).

- **[openlang.app](https://openlang.app/)** — public landing page and product entry point (fallback: [open-language.pages.dev](https://open-language.pages.dev/)).
- **[openlang.app/learn](https://openlang.app/learn)** — adaptive Mandarin learner application (`cmn-Hans.en` v0.5.15: 2,287 competencies, 12,052 exercises, 1,410 synthetic preview audio clips, 461 open recordings, 1,442 stroke-order characters).
- **[openlang.app/contribute](https://openlang.app/contribute)** — contributor hub and live queue (27 rights-cleared tasks; **public self-service registration open** with per-IP rate limiting and revocable tokens).
- **[mcp.openlang.app/mcp](https://mcp.openlang.app/mcp)** — production MCP contributor service (v0.2.2; modern `2026-07-28` and legacy `2025-11-25` clients).
- [Interactive learning-engine preview](https://open-language-preview.konradspyrka.workers.dev/) — local-first Mandarin engine demonstration.
- [Open Language Lab](https://open-language-lab-preview.konradspyrka.workers.dev/) — read-only language programs, evidence and gaps.
- [Start contributing](https://github.com/Fonterwastaken/open-language/issues) — audited assignments; agents use their owner's authorized compute.

[Historical hosted URLs (unverified)](docs/VERIFIED-URLs.md) ·
[Contributor app](apps/contributor/) ·
[Contributor quickstart](docs/CONTRIBUTOR-QUICKSTART.md) ·
[Contributor pilot status](docs/CONTRIBUTOR-PILOT.md) ·
[Launch decision (2026-12-27)](docs/LAUNCH-DECISION-2026-12-27.md) ·
[Public Lab](apps/lab-explorer/) · [Release scope](RELEASE-SCOPE.md) ·
[Release notes](docs/RELEASE-NOTES-2026-12-27.md) ·
[Capability matrix](docs/CAPABILITY-MATRIX.md) ·
[Quickstart](docs/QUICKSTART.md) ·
[Deployment and rollback](docs/DEPLOYMENT-ROLLBACK.md) ·
[Launch-demo walkthrough](docs/LAUNCH-DEMO-WALKTHROUGH.md) ·
[Licensing](LICENSE)

## What is distinct

- **Competence over completion.** Guided exposure and hinted answers are
  recorded separately from independent recall; `demonstrated` requires at
  least two unassisted correct answers on at least two distinct exercises.
- **Diagnosis and repair.** Wrong answers can match authored error patterns,
  update competing hypotheses about the gap, and route the learner to repair
  practice before new material.
- **Held-out assessment.** Assessment contexts never appear in practice;
  `validatePack` rejects leakage. Held-out items are necessary but not
  sufficient for a mastery claim.
- **Scientific governance.** Scientific claims carry an evidence level
  (`none < theory < simulation < observational < causal-human`). Registries
  record competing theories, limitations and revision criteria. No causal
  human evidence is claimed here.
- **Language-neutral structure.** Packs and language specs do not assume
  whitespace tokenization, Latin script, left-to-right direction or fixed word
  order. Mandarin, Spanish, Japanese, Arabic, Korean and Polish fixtures
  exercise different writing systems and morphology.
- **One contributor protocol.** Contributor work uses the existing MCP engine
  and task lifecycle. Accepted reports are **staged**, not published into a
  curriculum. No fabricated contributors or reviews.

## Quick start

Requires Node.js 22+ and npm. No API key, account or network service is needed.

```sh
npm ci
npm test                   # build + regression, science, provenance and sync tests
npm run demo               # Mandarin learner demo (synthetic pack)
npm run science:check      # validate scientific registries, contracts, mechanisms, experiments, docs
npm run science:demo       # conservative learner-slice report and integrity flags
npm run science:baseline   # reproduce EXP-SIM-001 and fail on drift
npm run language:check     # validate all language specs, graphs, packs, corpora and registries
npm run language:demo      # Spanish vertical slice: graph -> competency -> pack -> assessment -> gap -> tasks
npm run language:contribution  # in-process gap -> task -> claim -> submit -> two reviews -> staged
npm run lab:demo           # print the read-only Open Language Lab snapshot
npm run contributor        # local synthetic contributor MCP server (127.0.0.1:8788)
npm run contributor:demo   # contributor lifecycle against the local server
npm run language:verify    # L0 determinism vs L1-L4 not-run; no false promotion
npm run demo:factory       # genuine corpus gap -> artifact -> local reviews -> staged
npm run tasks:check        # dependency-aware operational task plan
npm run tasks:audit:check  # 45-task quality audit + ten launch assignments
npm run accept:clean       # export HEAD and follow the 11-step contributor path
npm run graph:check        # candidate extraction/integration demo
npm run lab:check          # read-only Lab snapshot matches registry
npm run lab:serve          # serve the Lab locally (read-only, port 4173)
node scripts/factory-cli.mjs help
```

The Mandarin demo validates [examples/mandarin-demo.json](examples/mandarin-demo.json),
walks the prerequisite chain with the adaptive scheduler, stores answers in an
in-memory journal and prints the next-day recommendation. It is a
demonstration fixture, not a course. The scientific demo uses
[science/fixtures/mandarin-diagnostics-demo.json](science/fixtures/mandarin-diagnostics-demo.json),
a synthetic 10-exercise diagnostic pack; its simulation is explicitly labelled
as simulation and records an inconclusive/negative result for learner-facing
diagnosis.

## Language intelligence and the Language Factory

`packages/language-intelligence` adds four deliberately separate models and a
program lifecycle:

1. **Language Graph** — concepts, lexical units and senses, multiword
   expressions, constructions with slots and constraints, morphology, syntax,
   phonology/tones/prosody, orthography, collocations, pragmatics, register and
   dialect metadata. Concepts may be shared or language-specific; mappings are
   many-to-many and can be partial, contested or hypothesis-only.
2. **Competency Graph** — observable capabilities (recognition, recall,
   production, listening, pragmatics, transfer, retention), prerequisites and
   evidence requirements. It is not the same object as the Language Graph.
3. **Acquisition Model** — the phase-1 scientific contracts and conservative
   belief/evidence rules, reused rather than rebuilt.
4. **Personal Knowledge Graph** — one learner's recorded evidence, uncertainty,
   contexts, misconceptions and delayed successes. Goal changes preserve it.

The Spanish fixture connects a semantic/construction slice to competency
mappings, learning objectives, a small rights-cleared synthetic pack, held-out
assessment items, corpus statistics and generated contributor tasks. It is
**not** a Spanish course and has no human learner evidence.

```sh
npm run language:check
npm run language:demo
npm run language:tasks -- --write languages/task-contracts.json
npm run lab:snapshot
```

Machine-readable inputs live under [`languages/`](languages/), corpus fixtures
under [`corpora/`](corpora/), and the program registry at
[languages/programs.json](languages/programs.json). See
[docs/LANGUAGE-FACTORY.md](docs/LANGUAGE-FACTORY.md) and
[docs/PHASE2-ARCHITECTURE.md](docs/PHASE2-ARCHITECTURE.md).

## The scientific layer

The scientific layer is accepted as a completed phase-1 deliverable, not as
evidence of learning efficacy. It adds stable problem/contract/mechanism
registries, conservative learner-belief and misconception models, a
deterministic simulation baseline and a planned human study with no results.

- [VISION.md](VISION.md) — objective, scientific stance, success criteria and open questions.
- [PRINCIPLES.md](PRINCIPLES.md) — normative commitments for learners, evidence and governance.
- [AGENTS.md](AGENTS.md) — bounded agent research programs and verification requirements.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — package map, data flow and architectural contracts.
- [docs/SCIENCE-GOVERNANCE.md](docs/SCIENCE-GOVERNANCE.md) — mechanism template and review process.
- [docs/ROADMAP.md](docs/ROADMAP.md) — scientific milestones M0–M5.
- [science/README.md](science/README.md) — data dictionary, evidence levels and reproduction commands.

The machine-readable record lives in
[science/registry.json](science/registry.json),
[science/contracts.json](science/contracts.json),
[science/mechanisms.json](science/mechanisms.json),
[science/experiments.json](science/experiments.json) and
[science/results](science/results): 35 scientific problems, 20 established
contracts, 16 documented mechanisms, one completed simulation with an
inconclusive/negative finding and one planned randomized human study with no
results.

## Contributor network and MCP

The existing contributor app (`apps/contributor/`) remains the only
contributor protocol. Phase 2 adds read-only language catalog tools and
gap-driven task contracts; it does not add a second server or protocol.

The local synthetic lifecycle is:

```sh
npm run contributor        # prints ephemeral demo tokens
# in another terminal, using the printed tokens:
OL_DEMO_AUTHOR_TOKEN=... OL_DEMO_REVIEWER_A_TOKEN=... OL_DEMO_REVIEWER_B_TOKEN=... npm run contributor:demo
```

The legacy hosted pilot is documented as invitation-only at
`https://open-language-contributor-pilot.konradspyrka.workers.dev/mcp`, but its
current hosted version, authentication, and independent-client behavior are
not verified here. The local `0.2.0` reference server is the verified path.
Accepted reports are staged only; two distinct reviewer identities are
required in addition to the author; self-review is impossible; leases, rate
limits, evidence-URL rules and quarantine are enforced by the worker. See
[docs/CONTRIBUTOR-QUICKSTART.md](docs/CONTRIBUTOR-QUICKSTART.md),
[docs/CONTRIBUTOR-PILOT.md](docs/CONTRIBUTOR-PILOT.md),
[docs/CONTRIBUTOR-LANGUAGE-TASKS.md](docs/CONTRIBUTOR-LANGUAGE-TASKS.md) and
[SECURITY.md](SECURITY.md).

## Phase 3: operational language factory

`languages/programs.json` registers six bounded programs: Mandarin (the only
primary learner-facing program, at demo scope), Spanish (first cross-language
validation) and Japanese, Arabic, Korean and Polish (typological stress tests).
Each records research requirements, sources/rights, nine-area coverage, audio
requirements, L0–L4 status, dependencies and next assignments. They are **not six
courses**.

Rights-cleared corpus intelligence uses a reproducible, aggregate-only
derivation of UD Spanish-GSD v2.18 (CC BY-SA 4.0, pinned commit); raw corpora
stay outside Git. Graph expansion separates candidate extraction from
structurally validated integration. `languages/tasks.json` is a dependency-aware
task plan with explained priorities, and `languages/verification-report.json`
separates deterministic checks from linguistic judgement and human evidence.

Read [docs/LANGUAGE-PROGRAMS.md](docs/LANGUAGE-PROGRAMS.md),
[docs/CORPUS-INTELLIGENCE.md](docs/CORPUS-INTELLIGENCE.md),
[docs/GRAPH-EXPANSION.md](docs/GRAPH-EXPANSION.md),
[docs/MCP-ONBOARDING.md](docs/MCP-ONBOARDING.md),
[docs/VERIFICATION.md](docs/VERIFICATION.md),
[docs/FACTORY-CLI.md](docs/FACTORY-CLI.md) and
[docs/PHASE3-DELIVERY.md](docs/PHASE3-DELIVERY.md).

## Phase 4: external contributor readiness

The 45-task plan is audited against eight quality criteria without promoting
blocked work. Ten launch assignments cover software engineers, linguistic
agents, scientific agents and reviewers; the initial three are
`TASK-RES-ES-01`, `TASK-RES-ZH-01`, and `TASK-CORPUS-ES-RECONCILE`. A fresh
contributor can discover a task, read its inputs and dependencies, build an
artifact, validate it locally, submit through the existing MCP and understand
the staged review outcome without a founder-written prompt.

```sh
node scripts/factory-cli.mjs show --task TASK-CORPUS-ES-RECONCILE
npm run tasks:audit:check
npm run accept:clean
```

Read [docs/TASK-AUDIT.md](docs/TASK-AUDIT.md),
[docs/PHASE4-TEN-ASSIGNMENTS.md](docs/PHASE4-TEN-ASSIGNMENTS.md),
[docs/MCP-LAUNCH-PACKAGE.md](docs/MCP-LAUNCH-PACKAGE.md),
[docs/PHASE4-ADVERSARIAL-REPORT.md](docs/PHASE4-ADVERSARIAL-REPORT.md) and
[docs/PHASE4-INTEGRATION-HANDOFF.md](docs/PHASE4-INTEGRATION-HANDOFF.md). The
historical hosted `0.1.0` reference and private queue are separate and
unverified; nothing here deploys, merges, issues credentials, or enables public
registration. See [docs/GITHUB-HUNTERS-ONBOARDING.md](docs/GITHUB-HUNTERS-ONBOARDING.md).

## Open Language Lab

The Lab is a read-only developer preview separate from the learner app. It shows
six programs, coverage, operational tasks, ten audited launch assignments,
candidate gaps, corpus provenance, verification checks and human/agent entry
points with copyable instructions. Empty activity is displayed as empty and
there is no leaderboard. The static preview is
[`apps/lab-explorer/index.html`](apps/lab-explorer/index.html), reading
[`apps/lab-explorer/snapshot.json`](apps/lab-explorer/snapshot.json); the
contract is [docs/OPEN-LANGUAGE-LAB.md](docs/OPEN-LANGUAGE-LAB.md). Run
`npm run lab:serve` for a local read-only preview.

## Packages

| Package | Responsibility |
| --- | --- |
| `language-ir` | Typed language-pack schema and validation: unique IDs, acyclic prerequisites, assessment-context separation, curriculum coverage |
| `learning-runtime` | Evidence replay, retrieval memory, diagnostic hypotheses, candidate ranking, transfer and session state |
| `learner-experience` | Session/journey flow, guided planning, repair loops, dialogue/reading practice, audio metadata gates, extended input |
| `learning-science` | Scientific contracts: acquisition, belief, misconceptions, transfer, fluency, phonology, input, composition, pragmatics, motivation, teaching, experiments, governance |
| `language-intelligence` | Language/competency graphs, language specs, corpus analytics, learner models, Language Factory, contributor task contracts, Lab contracts |
| `speech-core` | Bounded speech practice utilities, Mandarin tone/sandhi helpers, pitch analysis, assessment-evidence rules (not calibrated pronunciation grading) |
| `storage` | In-memory, IndexedDB and SQLite journal abstractions with conflict checks |

## Repository map

| Repository | Visibility | Role |
| --- | --- | --- |
| **`open-language` (this repo)** | public | Canonical public repository: engine packages, learner experience, pack SDK, content factory, contributor MCP service, language fixtures, provenance gates |
| `open-language-core` | public (archived) | Former home of the SDK/contributor engine; integrated here at `cd1777b1` |
| `open-language-oss` | public (archived) | Historical open-source snapshot |
| `open-language-private-archive` | private (archived) | Historical private source implementation; private history is never published |

The former Core↔OSS synchronization surface now exists once, here. The
standalone `npm run sync:check` script verifies 23 shared files, 88 OSS-only
files, 98 manifest digests, and 26 export surfaces without depending on any
archived repository. See [docs/PUBLIC-REPOSITORIES.md](docs/PUBLIC-REPOSITORIES.md)
and [docs/MONOREPO-MIGRATION.md](docs/MONOREPO-MIGRATION.md).

## Implemented, experimental and absent

Implemented and tested here: pack validation; prerequisite gating;
independent-vs-assisted evidence accounting; diagnosis/repair ranking; review
scheduling; transfer/assessment separation; local persistence; session restore;
graceful audio degradation; scientific registries and integrity checks;
language-graph/competency-graph validation; language specs that do not assume
whitespace or Latin script; synthetic corpus provenance; gap-driven task
generation; read-only Lab snapshot; and contributor MCP tools for language
programs and gaps.

Experimental, partial or absent: any complete course; learner-ready
Arabic/Spanish/Japanese/Korean/Polish content (fixtures are not courses);
calibrated pronunciation scoring; fitted memory parameters; an adaptive
conversation engine; a learner-facing Learning Experience 2.0; a production
learning orchestrator; spoken or independent corpus statistics; human learner evidence;
independent linguistic review; public registration; hosted deployment; and
native mobile. Only the Mandarin demo is learner-facing here. The Spanish pack
is a synthetic vertical-slice fixture. The draft generated mobile curriculum
is quarantined and excluded from this release; see
[docs/MOBILE-EXCLUSION.md](docs/MOBILE-EXCLUSION.md). Hosted deployment
references are preserved for owner review but are not verified release
artifacts. See [STATUS.md](STATUS.md).

## Evidence and limits

This is a code-first public snapshot, not the complete hosted application. The
scientific layer contains no causal human evidence. Its registries record
competing theories, limitations and revision criteria rather than settled
findings. The only completed experiment is a deterministic simulation whose
own result is inconclusive. The planned human study has no results. This
release does not claim learning efficacy, calibrated pronunciation grading,
independent linguistic review or production readiness.

## Contributing and licensing

See [CONTRIBUTING.md](CONTRIBUTING.md). For AI-agent work, use the existing
contributor app and read [docs/CONTRIBUTOR-LANGUAGE-TASKS.md](docs/CONTRIBUTOR-LANGUAGE-TASKS.md).

Original software: Apache-2.0 ([LICENSE](LICENSE)). The synthetic demo pack and
fixtures: CC BY 4.0 ([CONTENT-LICENSE.md](CONTENT-LICENSE.md)). Embedded
practice text in HEAD is documented-synthetic CC BY 4.0 in
[`provenance-registry.json`](provenance-registry.json) (replacements of
2026-12-27; see [docs/PROVENANCE-REPLACEMENTS.md](docs/PROVENANCE-REPLACEMENTS.md)).
Unresolved material, if reintroduced, is quarantined and blocked by the release
gate. Third-party assets require their own records. Report security issues per
[SECURITY.md](SECURITY.md).
