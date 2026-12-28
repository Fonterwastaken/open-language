// Contributor seed builder (public repository).
//
// The seven legacy draft-source files previously consumed here
// (content/mandarin/r93-contexts.tsv, content/mandarin/r99-contexts.tsv, and
// language-packs/preview-{ar,es,ja,ko,pl}.json) are excluded from the public
// repository because their redistribution provenance is unresolved.
// See docs/MANDARIN-MIGRATION-EXCLUSIONS.md.
//
// Use the rights-cleared operational task plan in languages/tasks.json for
// public contributor workflows, or pass synthetic fixtures during local tests.
console.error(
  'Refusing to build contributor seed from excluded draft sources. ' +
  'See docs/MANDARIN-MIGRATION-EXCLUSIONS.md and use languages/tasks.json instead.'
);
process.exitCode = 1;
