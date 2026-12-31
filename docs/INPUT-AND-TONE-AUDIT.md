# Input volume and tone training audit

Status: read-only measurement of the built course. Nothing in the course was changed.

Problem IDs: `SCI-ACQ-001`, `SCI-ACQ-002` (both theory level).
Contract IDs: none changed.
Hypothesis: none tested. This describes the course as shipped.
Evidence level: `none` for learning outcomes. These are structural counts only.
Artifacts: [scripts/audit-input-and-tones.mjs](../scripts/audit-input-and-tones.mjs), [tests/audit-input-and-tones.test.mjs](../tests/audit-input-and-tones.test.mjs), this file.
Commands: `npm run build`, then `node scripts/audit-input-and-tones.mjs > work/audit-input-tones.json`, then `node --test tests/audit-input-and-tones.test.mjs`.
Verification: the tone-lesson and listen-distractor results were checked a second time with an independent one-off query. No second reviewer yet.
Limitations: see the last section.
Negative results: input share is not low overall, but 145 lessons have little input, and tone training has no audio contrast in the course as built.
Conflicts: the author is an AI agent that helped build the course.
Data and privacy: no learner data. The audit runs on the course pack and speech-lab content only.
Human review: required before changing any lesson, and before any claim about learning.

## Method

Every lesson is generated with `lessonScript` using an empty learner state, so review items are not counted. Each step is classed as:

- **exposure:** `sounds`, `ear`, `writing`, `meet`, `story`
- **recognition:** `listen`, `read`, `match`, and `scene` when the learner chooses a reply
- **production:** `trace`, `write`, `dictation`, `hand`, `build`, `gap`, `check`, `pattern`, `context`, and `scene` when the learner types

Input share is (exposure + recognition) divided by all classed steps. This is a judgement about step kinds, not a measurement of learner attention or time. Minutes are not measured.

## Results

| Measure | Value |
| --- | --- |
| Lessons audited | 597 of 597, no errors |
| Steps: exposure / recognition / production | 2 116 / 2 019 / 3 009 |
| Input share, all steps | 58% |
| Input share, median per lesson | 63% |
| Lessons with input share below 30% | 145 of 597 (24%) |
| Lessons with production and no input step | 133 |
| Story texts / story lines | 16 / 74 |
| Tone units / sandhi units | 5 / 4 |
| Lexemes that share syllables with a different tone | 357 |
| Listen steps | 1 615 |
| Listen steps whose distractors share a syllable with the target | 0 |
| Speech-lab tone rows (practice / assessment) | 12 (8 / 4) |
| Speech-lab practice speakers / assessment speakers | 0 / 0 |

Lessons with the least input include `tone-pinyin` and `tone-changes`, each with six `check` steps. Other low-input lessons include `read-greeting`, `read-food`, `read-school`, `questions`, `possessive`, and `characters-extra-*`.

## What this means against the research

- **Tone training has no audio contrast in the course.** The tone lessons ask "Which tone number is written here? (5 = neutral)" on written pinyin. No listening step pairs a target with a same-syllable, different-tone distractor (0 of 1 615). The research on high-variability perception training relies on hearing contrasts across speakers. The course as built does not do that. This is the clearest gap found.
- **Speech-lab tone recordings have no speakers in the data.** Practice and assessment speaker lists are both empty, so the tone audio in the lab cannot be traced to a speaker set. Check whether the audio exists elsewhere before concluding that none exists.
- **Input is not clearly short overall.** About 58% of classed steps are exposure or recognition. The concern is concentrated: 145 lessons sit below 30%, and 133 have production with no input at all.
- **Story input is small.** Sixteen stories and 74 lines are a thin base for comprehensible reading, whatever the step share.

## Limitations

- Step classes are a judgement. A `listen` step may be easy or hard, and a `check` may be a real retrieval.
- Counts describe the course, not what learners do with it.
- Learner state is empty, so the review load in real use is not measured.
- Minutes, attention and fatigue are not measured.

## Next steps (status, 2026-12-31)

1. **Tone contrasts as listening items: done, without native review.** PR #59 (merged as `6c97a4a`) pairs listen steps with a same-syllable, different-tone distractor (1,502 of 1,615 listen steps). The owner chose to ship without native review. The content has not been checked by a native speaker.
2. **Speech-lab tone audio and speakers: answered, no bug.** The tone audio is synthetic. `practice-media/manifest.json` lists 1,410 `synthetic-preview` clips. `dist/audio-manifest.json` has zero reviewed assets. `recording-queue.json` has status `recordings-not-yet-produced` and requires several reviewed native speakers with permission. The empty speaker lists are the accurate state. The lab shows "No eligible listening check" until a held-out human speaker exists.
3. **Low-input lessons: open, needs a decision.** 145 of 597 lessons have under 30% input, and 133 have production with no input. Options: (a) keep them as drills; (b) add a listen or read step before the first production step, using the synthetic practice audio, labelled synthetic. Option (b) changes lesson structure and needs a learning evaluation before any claim.
4. **Conversation route: open, needs a decision.** The "Longer conversations" chapter starts at lesson 167 of 597 in curriculum order (counting extension lessons, at `connected-people-1`). By then the learner has met about 530 distinct words. An earlier estimate of about 190 did not match this count. Chapter order is course content, so it stays as it is until someone decides to move it.
5. Any claim about learning from these changes needs a registered human study. These counts cannot support one.
