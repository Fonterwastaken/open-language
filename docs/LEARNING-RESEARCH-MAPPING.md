# Learning research mapping

Status: literature scout and mapping note. Not a claim that the app works for learners.

Problem IDs: `SCI-ACQ-001` (acquisition process model, theory), `SCI-ACQ-002` (interventions and uncertainty, theory).
Contract IDs: none changed. This note reads the learner runtime and content pack; it does not alter them.
Hypothesis: none tested. This is a mapping, not an experiment.
Evidence level: `none` for the app's effectiveness. Literature cited below is at the level stated per row.
Artifacts: this file only.
Commands used to check the app (read-only): `node -e` queries against `dist/packs/mandarin.json`, `grep` over `packages/learning-runtime/src/memory.ts`, `packages/learner-experience/src/*.ts` and `scripts/mandarin-curriculum.mjs`.
Verification: none independent. Written by an AI agent from its own reading. Needs a second reader.
Limitations: search snippets were the main source. Two primary sources could not be read (see Verification status). The app mapping is from code and pack counts, not from playing lessons.
Negative results: the app does not show evidence of being better than other apps; the mapping found several gaps listed below.
Conflicts: the author is an AI agent that also helped build the app. Treat the "aligned" labels as self-assessment.
Data and privacy: no human data. No learner data was read.
Human review: required before any learner-facing change, and for any claim about learning outcomes.

## Verification status of the sources

| Source | What was checked | Status |
| --- | --- | --- |
| Cepeda et al. 2006, Psychological Bulletin 132(3) | Abstract-level details via search (839 assessments, 317 experiments) | Partly checked |
| Kim and Webb 2022, *Language Learning* 72(1), 269–319 | Bibliographic record from search results (published 6 Feb 2022; authors Su Kyung Kim and Stuart Webb). Snippets give 98 effect sizes from 48 experiments (N = 3,411) in one and 37 studies in another; full text not read | Record confirmed; effect sizes not verified |
| Dunlosky et al. 2013, PSPI 14(1), 4–58, DOI 10.1177/1529100612453266 | Bibliographic record from the publisher listing in search results. Utility ratings from search snippets; primary PDF returned 403 earlier | Record confirmed; ratings not verified at primary level |
| Chen and Zhao 2022, Frontiers in Psychology | Abstract numbers confirmed (r = 0.41, 0.36, 0.38; 42 effect sizes, 1103 participants); details from a summary | Partly checked |
| Xu and Ke 2025, Reading and Writing | Search snippet (13 studies, 26 samples, N = 1403) | Not verified |
| Dong et al. 2019, PeerJ, and HVPT aptitude study 2014 | Search snippets | Not verified |
| Mainz corpus study on 20 000 / 70 000 words | Search snippet | Not verified |

Do not cite any row marked "Not verified" as settled. Get the PDF, then check the numbers.

## Literature, by strength of evidence

1. **Spacing and retrieval practice.** The most consistent finding in the field is that spaced practice and retrieval practice beat massed study and rereading, for retention. The optimal gap grows with the time to the final test. Evidence for delays longer than a week is thin.
2. **Chinese reading depends on sound and form awareness.** Phonological, morphological and orthographic awareness each correlate moderately with reading in learners of Chinese (Chen and Zhao 2022). Most participants in that work had alphabetic first languages.
3. **Characters are learned through components and writing.** Knowing phonetic and semantic radicals helps (Xu and Ke 2025, not verified). Writing helps form recognition and recall in several small studies. Phonetic components are a weak guide to pronunciation for many characters.
4. **Interaction and form-focused instruction help.** Meta-analyses report large effects for interaction. Pure input (Krashen's strong form) is contested.
5. **Tones are hard, and training helps unevenly.** High-variability perception training helps some learners, depends on aptitude, and generalizes unevenly.
6. **Vocabulary needs are large and frequency-driven.** One corpus study estimates about 20 000 high- and mid-frequency words for basic news reading in Chinese, and about 70 000 for full proficiency. Depth of knowledge predicts reading as well as size does.

## What the app does now (read from code and the shipped pack)

Pack counts (`dist/packs/mandarin.json`, 12 923 exercises): practice recognition 4 440 (34%), practice recall 7 046 (55%), practice construction 1 045 (8%), assessment construction 392 (3%). Stories: 16, with 74 lines in total.

Memory model (`packages/learning-runtime/src/memory.ts`): a transparent half-life baseline, not FSRS. New items start with a half-life of 0.25 days. Assisted exposure does not count as a successful retrieval. Due time is set for 85% predicted recall.

## Mapping

| Research point | App feature | Status | Gap |
| --- | --- | --- | --- |
| Spaced practice (point 1) | Half-life memory model, repair spacing, delayed recall policy | Aligned in principle | Half-life parameters are not fitted to any learner data. Intervals beyond a few days are unvalidated. |
| Retrieval over recognition (point 1) | Recall items are 55% of practice; assisted reviews are excluded | Partly aligned | Recognition items are 34% of practice. Some of that may be fine for onboarding; the share has not been justified. |
| Sound and form awareness (point 2) | Tone-marked pinyin accepted in recall prompts; tone units in the pack; speech lab with tone rows | Partly aligned | No dedicated tone-contrast drills were found in the course. Speech-lab assessment speakers table is empty. |
| Components and writing (point 3) | `character-families.ts` (23 sound and shape families); trace, write and dictation lesson steps | Partly aligned | The family notes are AI drafts with no native review. No retention test compares writing with recognition. |
| Interaction and form focus (point 4) | Grammar notes; construction and composition items | Partly aligned | The 94 composition drafts are now held (see below), which removes much of the productive grammar practice. |
| Vocabulary by frequency (point 6) | Hand-ordered curriculum in `scripts/mandarin-curriculum.mjs`; topic-grouped lexicon | Not aligned | Lesson order is not frequency-based. The corpus-derive script exists but does not drive lesson order. |
| Depth of vocabulary (point 6) | 67 lexeme transfer probes held out for assessment | Partly aligned | Probes cover 67 of about 2 000 uncovered lexemes. |
| Input volume (point 4) | 16 stories, 74 lines; reading path and listening exist | Gap | Input volume is small compared with production. No budget is measured per lesson. |

## Trade-offs created by today's holds

- The 40 `r49.compose.*` and 54 `r49b.compose.*` drafts are held. They were the main source of productive grammar practice in the composition set. Their removal lowers the share of grammar production. This is the right call while they are unreviewed, but it has a cost that should be tracked.

## What to do next (proposals, nothing implemented)

1. Get the primary PDFs for Kim and Webb 2022, Dunlosky et al. 2013 and Xu and Ke 2025, and replace the "Not verified" rows.
2. Native or teacher review of the 94 held drafts, then decide which to release.
3. Measure input volume per lesson (reading and listening minutes) against production, and report it.
4. Audit the tone content: whether minimal-pair and tone-contrast items exist, and how many speakers the speech lab uses in practice and in assessment.
5. Test a frequency-based ordering as a hypothesis, outside production, before any change to the live curriculum.
6. Any claim about retention or efficacy needs a registered human study with consent. The app's own telemetry cannot provide it. Simulation is not human evidence.
