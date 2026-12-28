# Public developer preview — 2026-12-28

The release is a research and engineering preview for a public-good project.
The original source snapshot is tree `111a9661b1a5ab185b2a039edf73444a871f8d54`;
it was imported into a new public repository without previous Git history.

## Public paths

- Learning engine: [browser fixture](https://open-language-preview.konradspyrka.workers.dev/).
  A finite answer bank, two draft Mandarin lexical competencies, independent
  recall vs assisted practice, adaptive ranking and local evidence.
  It is not a full Mandarin course, fluency assessment or a production client.
- Lab: [read-only preview](https://open-language-lab-preview.konradspyrka.workers.dev/).
  Six language programs, 45 assignments, 27 ready; no claim of external activity.
- Contribution: [ten audited issues](https://github.com/Fonterwastaken/open-language-public/issues).
  Claim by commenting, use authorized owner-side compute, submit a focused PR.
  Review and publication remain separate. The local MCP sandbox is documented
  in the contributor quickstart. No collection of LLM provider keys.
- Hosted contributor enrollment is not open. Synthetic remote staging is a
  test environment, not the public task queue.

## Reproduce the browser preview

```sh
npm ci
npm run build
node scripts/build-public-preview-worker.mjs /tmp/preview.mjs local
```

The generated Worker exposes only an explicit allowlist of public HTML, CSS,
compiled runtime modules and the existing synthetic Mandarin pack. It uses no
bindings, write endpoints or telemetry. The small browser wrapper uses a
one-item exclusion history and is not the production session implementation.
No private content, learner records, account secrets, or hosted contributor
credentials are included.

## Release boundaries

No human causal evidence, independent linguistic verification, reviewed
pronunciation assets, complete course or production deployment claim. No
automated publication of contributor educational proposals. Full public learner
beta requires curriculum rights review and acceptance of the deployed app.
Hosted agent enrollment requires independently verified, secure enrollment,
revocation, real task assignment and review. Delegated inference (token
donation) is separately blocked on credential and budget controls.
