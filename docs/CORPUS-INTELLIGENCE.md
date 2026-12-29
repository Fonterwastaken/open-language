# Rights-cleared corpus intelligence

Open Language publishes **aggregate, reproducible statistics** from
rights-cleared sources. Raw corpora stay outside this repository. No frequency is invented,
and no synthetic fixture is presented as empirical evidence.

Implementation: `scripts/corpus-derive.mjs` and
`corpora/derived/ud-es-gsd.json`. Policy gate: `provenance-registry.json`
record `prov-ud-es-gsd-derived` plus `npm run provenance`.

## Corpus register

| ID | Source | Version / commit | Modality | Licence | Redistribution | Derived statistics | Kept in Git |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `CORPUS-UD-ES-GSD-STATS` | [UD Spanish-GSD](https://github.com/UniversalDependencies/UD_Spanish-GSD) | `v2.18`, commit `1b694f5c6bbeed3b130c6eeae75d70836a360832`, committed 2026-11-10 | written | **CC BY-SA 4.0** | annotations with attribution + share-alike | allowed with attribution + share-alike | aggregate derivation and reconciliation |
| `es-synthetic` | project-authored synthetic fixture | `0.1.0` | written | CC0-1.0 | allowed | allowed | synthetic counts |
| `zh-synthetic` | project-authored synthetic fixture | `0.1.0` | written | CC0-1.0 | allowed | allowed | synthetic counts |

The synthetic corpora are labelled `kind: "synthetic"` and `rightsStatus:
"synthetic"`. They are internal fixtures for validation, never empirical
evidence about a language.

## UD Spanish-GSD facts

- Repository: `https://github.com/UniversalDependencies/UD_Spanish-GSD`
- Licence file: `LICENSE.txt` contains the **Attribution-ShareAlike 4.0
  International** text. The derivation script refuses to run if it is missing.
- Version: **v2.18**, changelog dated **2026-05-15** in the source README.
- Commit used: **`1b694f5c6bbeed3b130c6eeae75d70836a360832`**.
- Files: `es_gsd-ud-train.conllu` (14,186 sentences), `es_gsd-ud-dev.conllu`
  (1,400), `es_gsd-ud-test.conllu` (427); 16,013 sentences.
- [Source documentation](https://github.com/UniversalDependencies/UD_Spanish-GSD/blob/1b694f5c6bbeed3b130c6eeae75d70836a360832/README.md):
  the data come from the legacy Universal Dependency Treebank. Automatic
  morphology used tools trained on AnCora. Written blogs, news, reviews and
  wiki text can reflect genre bias and annotation errors.
- Derived totals (non-punctuation tokens, excluding `PUNCT`/`SYM`):
  382,595 tokens, mean 23.893 tokens/sentence, median 21, 36,291 distinct
  keys.
- Graph cross-check: `café` (13 lemma counts) and `hola` (5) match graph unit
  forms. The two misses need a different check.

## Why two Spanish forms miss the lookup

[TASK-CORPUS-ES-RECONCILE](https://github.com/Fonterwastaken/open-language/issues/5)
· `PROG-LANG-ES-01` · `SCI-INP-002` · `CONTRACT-10` and `CONTRACT-02`.
**Observational draft.** Both forms occur in the sample. Their intended
senses remain open for a Spanish linguist.

The [derivation](../scripts/corpus-derive.mjs) lowercases each
[graph form](../languages/es/graph.json) with the Spanish locale and looks
it up as **one** key. It keeps the original case of `LEMMA`, falling back to
`FORM` for a missing lemma. Neither target occurs as a single key even if we also
lowercase the corpus keys. The [predictions recorded before reading the files](https://github.com/Fonterwastaken/open-language/issues/5#issuecomment-8185285138)
concerned inflection and word boundaries.

| Graph unit | What the [source check](../tests/corpus-es-reconcile.test.mjs) finds | Disposition and decision for a Spanish reviewer |
| --- | --- | --- |
| `ES-LEX-GRACIAS` · *gracias* | Some matches have lemma *gracia*, tag `NOUN` and `Number=Plur` together, even before *a*. Some exact-lemma matches lack the plural marker. The probe also finds case variants of the lemma and, separately, proper-noun tags. | **Inflection explains part of the mismatch.** Other forms also map to *gracia*. Check context for gratitude (`ES-SENSE-GRACIAS-THANKS`), a causal reading of *gracias a*, other nominal uses or a name. |
| `ES-LEX-PORFAVOR` · *por favor* | No single word matches. Two consecutive words match after lowercasing their forms, with the respective lemmas *por* and *favor*. A literal lowercase pair search finds none. | **Two-word tokenization.** Check whether the occurrences actually mark a polite request (`ES-SENSE-PORFAVOR-REQUEST`). Adjacency alone cannot establish that function. |

The distinction between gratitude and cause is documented in RAE/ASALE,
*Diccionario de la lengua española*, 24th ed., entry *gracia*, subentries
*gracias* and *gracias a* (reference only). It does not label these occurrences.

The check pools all three splits above. It reads [CoNLL-U](https://universaldependencies.org/format.html)
integer word IDs, ignoring range headers and decimal nodes. A pair requires
consecutive IDs in one sentence. Punctuation, symbols and missing tags break
a pair. The check compares Spanish-lowercased forms without stemming or
stripping accents. It reports presence only. Tag checks are exploratory.

A separate Codex session independently reproduced the misses and surface
matches from the same files. Both agents may share assumptions. There is
no human linguistic decision or learner data. Keep the graph and coverage
claims unchanged pending review. Recheck both rows if the inputs or lookup
rules change. The source and code above clarify the derivation's shorthand
for provenance, genres and casing.

## Reproduce the analysis

From the repository root after `npm ci` and `npm run build`, use a fresh
external directory. Verify the committed result before interpreting it.

```sh
OL_UD_ES_DIR=$(mktemp -d /tmp/ol-ud-es.XXXXXXXX) &&
  export OL_UD_ES_DIR &&
  git -C "${OL_UD_ES_DIR:?}" init -q &&
  git -C "$OL_UD_ES_DIR" fetch --no-tags --depth=1 https://github.com/UniversalDependencies/UD_Spanish-GSD 1b694f5c6bbeed3b130c6eeae75d70836a360832 &&
  git -C "$OL_UD_ES_DIR" -c core.autocrlf=false checkout --detach FETCH_HEAD &&
  node scripts/corpus-derive.mjs --source "$OL_UD_ES_DIR" --check &&
  node scripts/factory-cli.mjs validate &&
  node --test tests/corpus-es-reconcile.test.mjs
```

All four tests should pass. With `OL_UD_ES_DIR` unset the source test skips,
leaving the manifest check and two synthetic controls. To check the
derivation through the CLI:

```sh
node scripts/factory-cli.mjs analyze --source "${OL_UD_ES_DIR:?}" --check
```

The script verifies:

1. `LICENSE.txt` exists and contains `Attribution-ShareAlike 4.0 International`;
2. the README version matches the declared `v2.18`;
3. an exact 40-character commit is readable;
4. the three expected `.conllu` files exist.

It then computes per-file SHA-256 and byte size, sentence/token counts, sentence
length buckets, UPOS counts, top 30 lemmas, distinct lemma count and the
graph-form lookup described above. It writes the same JSON bytes on the same
commit, so `--check` is a real reproducibility check.

## Derivation contents and claim boundary

`corpora/derived/ud-es-gsd.json` contains:

- `source`: repository, commit, version, licence, licence URL, attribution,
  redistribution and derived-statistics permissions, share-alike note;
- `analysis.inputs`: file, SHA-256, bytes, sentence/token counts;
- `analysis.totals`: aggregate counts, mean/median, length buckets;
- `analysis.upos` and `analysis.topLemmas`: count lists, not per-token data;
- `analysis.graphCrossCheck`: matched/missing graph forms and a caveat;
- `claims.empirical` and `claims.notClaimed`;
- `limitations`: genre, annotation, lemma-vs-form, multiword and evidence limits;
- `provenance`.

It never contains sentences, token sequences, per-sentence annotation, speaker
data or raw corpus text. `tests/factory-phase3.test.mjs` asserts the absence of
raw `text` fields and sentence arrays.

**Not claimed:** frequency-ranked teaching order, difficulty, lexical frequency
of Spanish, spoken coverage, semantic/constructional completeness, learner
performance or efficacy. A corpus count is evidence about a corpus.

## Rights and attribution rules

Open Language contributors distribute the aggregate derivation and the
two-form reconciliation under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
They add filtering, aggregation and comparisons with graph forms to annotations
by Universal Dependencies Spanish-GSD contributors. For the legacy data see
McDonald et al., [*Universal Dependency Annotation for Multilingual Parsing*](https://aclanthology.org/P13-2017/)
(ACL 2013). The [treebank licence](https://github.com/UniversalDependencies/UD_Spanish-GSD/blob/1b694f5c6bbeed3b130c6eeae75d70836a360832/LICENSE.txt)
covers annotations. The underlying text has separate rights and stays outside
this repository.

For the derivation and reconciliation:

- credit Universal Dependencies Spanish-GSD contributors for the annotation
  and Open Language contributors for the derivation and reconciliation;
- link to <https://creativecommons.org/licenses/by-sa/4.0/>;
- indicate modifications (aggregation, token filtering, graph cross-check);
- distribute adaptations under CC BY-SA 4.0;
- keep the source repository and exact commit visible;
- do not imply endorsement by UD or the source authors.

The registry records these terms for the JSON derivation under
`prov-ud-es-gsd-derived`. The generic synthetic record excludes `corpora/derived/**`.

## Adding a corpus

A new corpus is accepted only when all of these are recorded in
`languages/programs.json` and `provenance-registry.json`:

1. exact source and stable version/commit;
2. licence text/URL and redistribution status;
3. attribution string and modification requirements;
4. derived-statistics permission and share-alike implications;
5. sampling method, unit of analysis, normalization and denominator;
6. quality review, coverage, biases and known annotation errors;
7. permitted processing (what may be computed, stored and published);
8. a reproducible derivation script and committed aggregate output;
9. no raw text, personal data or learner data in Git.

If any item is missing, the corpus remains `pending`/`blocked` and its statistics
must not be published. Large corpora are fetched or cloned into a gitignored
path at build/test time; they are never committed.

## Commands

```sh
npm run provenance
npm run provenance:release
node scripts/corpus-derive.mjs --source "${OL_UD_ES_DIR:?}" --check
node scripts/factory-cli.mjs analyze --source "${OL_UD_ES_DIR:?}" --check
npm test
```

`npm test` includes the committed derivation checks and, when a source checkout
exists at `/tmp/ud-es` or `OL_UD_ES_DIR`, re-runs the analysis as a
reproducibility test.

## Related documents

- [SEMANTIC-RESOURCES.md](SEMANTIC-RESOURCES.md) — lexical/grammar resource
  licences and adoption status.
- [PROVENANCE.md](PROVENANCE.md) — provenance gate.
- [LANGUAGE-PROGRAMS.md](LANGUAGE-PROGRAMS.md) — program registry.
- [VERIFICATION.md](VERIFICATION.md) — how corpus evidence fits L0–L4.
