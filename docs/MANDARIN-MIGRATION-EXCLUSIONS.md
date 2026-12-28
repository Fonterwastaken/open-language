# Mandarin and contributor source migration: exclusions

This is a release checklist, not evidence that the full curriculum is cleared. Source candidate: private integrated release commit `f499a81d378fea6d91d2ad8f6a831a54e7f947ff`. Do not publish private Git history, study data, account records, credentials, or protected assessments.

## Seven excluded task-source files

The candidate's `scripts/build-contributor-seed.mjs` reads these seven paths to create the contributor task seed. Their individual redistribution provenance was not documented in that candidate; the owner authorized excluding them:

- `content/mandarin/r93-contexts.tsv` — origin and per-record redistribution rights unresolved.
- `content/mandarin/r99-contexts.tsv` — origin and per-record redistribution rights unresolved.
- `language-packs/preview-ar.json` — draft language pack; origin and redistribution status unresolved.
- `language-packs/preview-es.json` — draft language pack; origin and redistribution status unresolved.
- `language-packs/preview-ja.json` — draft language pack; origin and redistribution status unresolved.
- `language-packs/preview-ko.json` — draft language pack; origin and redistribution status unresolved.
- `language-packs/preview-pl.json` — draft language pack; origin and redistribution status unresolved.

**Derived exclusions:** `deploy/contributor/seed.mjs` embeds rows from the first two files; `deploy/contributor/preview-seed.mjs` embeds units from the five preview packs. Exclude both generated files, generated databases or exports containing their rows, and any compiled learning pack that still contains material from excluded sources. Use the existing public operational task plan in `languages/tasks.json` and locally generated synthetic fixtures as substitutes only after their existing provenance checks pass. These are not evidence of an externally completed contribution.

The seven paths were identified from the seed-builder's inputs. They describe the pilot queue's sources; they are **not** a complete list of all potential rights questions in the full course. A task row's filename and line number do not establish authorship, rights or linguistic accuracy.

## Eligible original material and unresolved dependencies

The owner approved Apache-2.0 for original code and CC BY 4.0 for original educational content whose rights the project controls. The candidate `content/factory/sources.json` describes these six foundation files as project-original AI-assisted draft: `content/mandarin/foundation-v02.json`, `content/mandarin/lexicon.tsv`, `content/mandarin/constructions.json`, `content/mandarin/characters.tsv`, `content/mandarin/phonology.json`, and `content/mandarin/stories.json`. This original-draft assertion and the owner's authorization support evaluating those files for inclusion; retain attribution and draft status and scan the exact files before copying. The base foundation alone contains 9 units, 9 competencies and 26 exercises; it is not the complete curriculum.

The full candidate builder also reads many later expansion files and imports generation modules. The six-file registry does not establish their origin or the provenance of each item in a generated pack. Before publishing a substantial pack, enumerate and fingerprint every input and embedded item, map each to an eligible source and license, remove or replace unresolved inputs, then rebuild and validate the resulting pack. A complete authorisation for rights-controlled original work does not transfer third-party rights.

Third-party material remains governed by its own terms:
- HSK-derived lexical candidates: verify the pinned source, attribution, modifications and all downstream outputs.
- Wikimedia Commons/Shtooka recordings: verify each record's source, creator and applicable license; preserve any share-alike and attribution conditions.
- AISHELL-3: verify the exact version, Apache-2.0 license, notices and modification requirements before redistributing any recording or transcript.
- Hanzi-writer / Make Me a Hanzi: verify the exact distributed data and applicable Arphic Public License/notice.
- eSpeak NG generated previews: verify voice and generated-audio redistribution requirements separately. Synthesis is not human pronunciation review.

If any source cannot be traced, omit it or replace it with independently authored material or a verified compatible source. Never state that human linguistic review or human efficacy has been established merely because a file passes provenance or code tests. Maintain release and provenance checks and test the exact published artifact after exclusions.
