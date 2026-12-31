# Learning design: how the course is meant to teach

Status: design note with theory-level grounding. Not validated. Nothing here shows that the app teaches anyone.

Problem IDs: `SCI-ACQ-001` (acquisition process model, theory), `SCI-ACQ-002` (interventions and uncertainty, theory).
Contract IDs: none changed. Lesson step kinds changed (see Changes); the pack format did not.
Hypothesis: none tested. Predictions are below, written before any data exists.
Evidence level: `none` for learning outcomes. Literature grounding is `theory` or `observational` at most, as stated per row in [LEARNING-RESEARCH-MAPPING.md](LEARNING-RESEARCH-MAPPING.md).
Artifacts: `packages/learner-experience/src/lesson-script.ts`, `packages/learner-experience/src/word-strength.ts`, `packages/learner-experience/src/path-reading.ts`, `apps/web/lesson-player.ts`, `apps/web/screens.ts`, `apps/web/web-graph.ts`, `apps/web/styles.css`, tests under `tests/`.
Commands: `npm run build:static && npm test`.
Verification: none independent. The author is an AI agent that also wrote the content. Needs a second reader and, for any claim about learning, a registered study.
Limitations: see the last section.
Negative results: the drawing steps were removed without evidence that they hurt learning. They were judged to add little. That judgement is not tested.
Conflicts: the author helped build the app and wrote its content. Treat "grounded" as a design intent, not a finding.
Data and privacy: no learner data. No human participants.
Human review: required before any change to learner-facing content, and before any claim about learning outcomes.

## Design principles, with the research behind each

| Principle | Why (theory level unless stated) | What the app does |
| --- | --- | --- |
| Retrieve, do not re-read | Retrieval practice beats restudy for retention; the most consistent finding in the field (Cepeda et al. 2006, partly checked). | Each new word comes back as a typed or tile recall, not as a recognition tap alone. |
| Space it out | Spaced practice beats massed practice; the gap should grow with the delay to the test (Cepeda et al. 2006). | Half-life memory model (`packages/learning-runtime/src/memory.ts`). The half-life is not fitted to learner data. |
| Explain the shape, do not draw it | Elaboration of why a character looks as it does may help form and retain it (theory). Drawing strokes trains reproduction of a shape, not recall of a word (theory). | Stroke tracing and drawing from memory were removed. An origin card per new word says how its characters were made, using the type and hint from Make Me a Hanzi (LGPL-3.0, see `content/mandarin/character-origins.json`). |
| Comprehensible text, with a story | Meaningful input and interaction matter; the strong form of input-only learning is contested (point 4 in the mapping). | Readings are a separate page, not the end of a lesson. Each text may have at most one word the learner has not met. The first text opens at lesson 13 and has a plot (a dog and a bun). |
| Show progress as numbers | Visible progress and specific feedback are motivating; the evidence for specific effects is thin (theory). | Progress shows a five-level colour per word, percentages per chapter and per text, and a count of what each lesson moved. |
| Do not promote on one response | AGENTS.md rule: no mastery from one response; assistance is not independence. | A word is "learned" only after it is written unaided on a later day. "Durable" needs a memory half-life of at least 7 days. |
| Small rewards, no punishment | Micro-feedback is cheap and can help attention; penalty mechanics (streak loss, timers) can push learners to skip the task. | Short pop on a right answer, a count line at the end of a lesson. No streak penalty, no timer. |

## Changes in this branch

1. **Stroke drawing removed.** The `trace` and `hand` lesson steps are gone, the "Now write it" step between exercises is now a look card (`openOriginStep`), and the character explorer shows the origin instead of a stroke pad. `apps/web/trace.ts` is deleted. Character-tile recall of words (typing or tapping the characters of a word) stays: it is retrieval of the word, not drawing.
2. **Origin step added.** `origin` is an exposure step: no answer is marked. At most two per lesson. The first word's card comes before any hearing of that word. A word with no origin in the source still gets a card that breaks it into its parts.
3. **Readings out of lessons.** The closing `story` step is gone. Readings open from the Reading page. The first text, which only had three words, is out of the path. The interview text (`path-14`) declares its three new words, so it passes the vocabulary rule.
4. **Word strength.** `word-strength.ts` gives five levels per word and chapter counts. It is shown on the Progress page.
5. **Calmer type.** The rounded display face is replaced by the system UI face. No weight is above 600. Body labels use 500.
6. **Graph nodes drag.** Dragging a node moves it; linked nodes follow on a spring. Dragging empty space still pans.

## Tone contrasts, unlocked readings, native review

- **Tone contrasts in listening.** Before this change, none of the 1,615 listening steps offered a word that shared a syllable and differed only in tone (see the audit in [INPUT-AND-TONE-AUDIT.md](INPUT-AND-TONE-AUDIT.md)). Now 1,502 of them do, when a taught word of that kind exists. The two tone lessons open with a step that plays one sound in four tones and asks which tone was heard. Basis: high-variability perception training relies on hearing the contrast across instances (theory, point 5 in the mapping). Audio quality is not checked here: see the review packet.
- **Unlocked reading.** A text whose words are all met and which is not read yet is shown on Today, until it is read. A text cannot be missed this way.
- **Native review packet.** `node scripts/build-review-packet.mjs` writes `work/review/native-review.md`: the reading texts, a sample of origin hints, same-syllable tone pairs for audio checks, and the held drafts. It is not committed, and nothing in it is reviewed until a named reviewer signs it.

Not changed here: the conversation route and the order of chapters. Moving conversation earlier changes the course, so it waits for review.

## Adaptive rules

Two rules adapt the course to the learner's own record. Both are heuristics, with thresholds chosen by hand. Neither is calibrated.

- **Fading the tiles.** New words are written as character tiles to tap until the learner gets five recall answers in a row right, typed without help. Then they are typed. A miss, or an answer given with help, brings the tiles back at once. One response never moves the level forward. Only first-try answers count. Basis: gradual release of support is a common instructional principle (theory). Challenge still types from the start.
- **Brief lessons.** After two unfinished lessons in a row, the next lesson has at most three checks and two reviews, and no scene or context step. A finished lesson ends the rule. Basis: a lesson the learner cannot finish teaches less than one they can (theory). The signal is whether the learner finished, not how well they answered.

Both rules run inside the release gates. Both are visible: the settings say when typing comes on, and a brief lesson looks like any other.

## Predictions, untested

These are predictions, written before any data exists. Each needs a registered study before it counts as evidence.

- P1: learners who see the origin card for a new character recall it more often one day later than learners without the card. Null or reversed result is possible. Registration needed.
- P2: readings with at most one new word per text are finished more often than the old texts. Registration needed.
- P3: showing the five-level colour does not lower return rate. This guards against the progress view making learners quit. Registration needed.
- P4: learners whose tiles fade under the rule recall words in typing better one day later than learners kept on tiles. Registration needed.
- P5: after a brief lesson, the next lesson is finished more often than after a full lesson, for learners who had two unfinished lessons. Registration needed.

## Limitations

- Every grounding claim is theory level or from a source the mapping marks as not verified.
- The origin hints are learning aids from a dictionary, not checked etymology. The UI says so.
- The reading texts are AI drafts without native review.
- The half-life parameters, the 0.5 and 7-day thresholds and the five levels are design choices, not fitted values.
- Counts describe the course and the learner's record. They do not measure attention, time or transfer.

## Not claimed

No claim that the app teaches more than other apps. No claim of efficacy. No claim that the course is complete. Simulation is not human evidence.
