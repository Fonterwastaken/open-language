# RES-ZH-02 · What counts as a Mandarin unit?

**TASK-RES-ZH-02, PROG-LANG-ZH-01 — not answered.** This software
simulation identifies two ways counts can change without a change of text.
A Mandarin linguist still needs to assess the segmentation, tone contexts
and sources. There is no reviewed reference sample.

## A representation to review

1. Keep the original text, its normalization and a half-open source span
   per occurrence. Specify the coordinate system. Record the segmentation
   method, runtime, ICU data version or digest, requested and resolved locale,
   and a boundary probe. Report fallback and unresolved spans separately.
   Do not pool incompatible runs. Retain punctuation offsets even if only
   word-like segments contribute to a statistic.
2. Count a graph unit once for **type** coverage and keep **occurrences**
   separately. Report the inventory, denominator and unmatched or ambiguous
   spans. For example, a second match of 你好 adds an occurrence but no new
   unit. Its two possible senses still need context. Neither counts as a
   verified sense on the strength of the match.
3. Attach citation tones to the unit. On each occurrence keep a separate
   optional tone plan with its domain, boundary assumptions, source, method
   and review status. Keep unknown context explicit. A recording, if ever
   authorized, would be separate evidence. Never create an extra lexical
   entry from a plan.

For example, [corpusCoverage][corpus] counts observed graph IDs.
[predictComprehensibility][input] takes lexical token counts and how many
tokens a learner knows. A match can support the first calculation. It
provides no evidence that the learner knows a token for the second.

## Boundary check

[Prediction before the comparison][plan]. Word segmentation and whitespace
will disagree on unspaced input. A contextual tone key can inflate a count.

A separate Codex agent fixed [six sequences of IDs][rows] before scoring.
No fitting, random draw or seed. Join the NFC forms, then compare internal
Unicode code point offsets with the known joins. A cut at either end earns
nothing. Pool matching, extra and missed cuts. An exact row has neither
extra nor missed cuts. The [test] screens for duplicate strings and overlap
with graph examples and demo forms and answers, ignoring punctuation and
whitespace. Only the complete combinations were held out. The dictionary
knows all three forms (two phrases and a morpheme). All six strings have
unique graph decompositions. Five contain a substring of at least three
code points from the normalized examples, such as 谢谢你 in 谢谢你好.
Some sequences are unnatural. These counts are for internal checks only.

| Method or data | Exact of 6 | Matching | Extra | Missed |
| --- | ---: | ---: | ---: | ---: |
| Whitespace | 0 | 0 | 0 | 12 |
| One code point | 0 | 12 | 12 | 0 |
| Longest graph form first, else one code point | 6 | 12 | 0 | 0 |
| Word, Node 22.24.0, ICU 76.1 full | 6 | 12 | 0 | 0 |
| Word, Node 26.15.1, ICU 78.3 default in the test image | 0 | 0 | 0 | 12 |
| Word, same Node 26 executable, ICU 78.3 full | 6 | 12 | 0 | 0 |

The word method in [tokenizeWithSpec][token] disagreed with whitespace
on all six rows with both full datasets. The default Node 26 run in this
Alpine image contradicted the prediction on every row. It resolved
`zh-CN` to `en-US`, kept 谢谢你好 whole and tied whitespace. With full
data it resolved to `zh-CN` and cut after 谢谢. Restoring the default
environment reproduced the first Node 26 result. In a follow-up check
even an explicit `en-US` request changed its split of that string with the
data. Locale alone cannot explain this contrast. Neither a tie with the
dictionary nor a reconstructed join establishes word accuracy.

Two other checks explain why a reported mode and token strings are
insufficient. Without `Intl.Segmenter` the wrapper still reports
`word-segmenter` while splitting on whitespace. With it, filtering out the
comma in 你好，小明 loses a position. Computing offsets from the remaining
tokens would put the next token one code point too early.

## Tone check

The [graph] gives `ZH-LEX-NIHAO` citation tones 3, 3. As a sensitivity
check, give the existing [surfaceTones][tones] helper two hypothetical
contexts. With a boundary between the syllables its plan is 3, 3. Within
one domain it returns 2, 3. Counting distinct (unit, tone sequence) pairs
across the citation and the second plan yields **two** keys for **one**
unit. The first plan and an unknown annotation each add zero keys. These
are planning labels. No pronunciation was observed.

- [Gao, Lyu & Lin (2021)][gao], *Frontiers in Psychology* 12, 713665,
  introduction, open access CC BY. In a two-third-tone sequence the first
  tone can become second-tone-like. The work concerns reduplication and
  compounds. It does not settle the greeting or establish acoustic identity.
- [Liu & Chen (2020)][liu], *Language and Linguistics* 21(4), 639–654,
  publisher abstract, CC BY 4.0. In a Taiwan Mandarin recitation task the
  topic syllable at a boundary predominantly retained third tone. This
  cautions against applying a rule at every adjacency. It cannot determine
  boundaries for `zh-CN` text. Both papers are cited only.

## Reproduce and review

Use Node 22+ at the proposed revision. The test prints the cuts, totals
and runtime. It checks the fixed baselines without demanding a particular
ICU dictionary. If the API is absent it omits the word comparison.

```sh
npm ci
npm run build
node scripts/factory-cli.mjs show --task TASK-RES-ZH-02
node scripts/factory-cli.mjs validate
node --test --test-reporter=tap tests/mandarin-coverage.test.mjs
npm run science:check
npm test
```

For the additional paired check use Alpine Linux arm64 with the same
system-linked Node 26.15.1 and ICU 78.3. Start with the limited data
(`Intl.Segmenter.supportedLocalesOf(['zh-CN'])` returned `[]` here).
Set `FULL` to the extracted `usr/share/icu/78.3/icudt78l.dat` from
`icu-data-full-78.3-r0.apk` and check its SHA-256 against
`d5cf2a40dccbe471781ec7af85693bff542ff12f0b670c9630c4e72d60714b8b`.
Run each probe in a fresh process. A bundled ICU build may ignore this
override. Confirm the resolved locales before comparing results.

```sh
probe() {
  node --test --test-reporter=tap tests/mandarin-coverage.test.mjs &&
    node -e 'for(const l of ["en-US","zh-CN"]){const s=new Intl.Segmenter(l,{granularity:"word"}); console.log(l,s.resolvedOptions().locale,Array.from(s.segment("谢谢你好"),x=>x.segment))}'
}
: "${FULL:?Set FULL to the full ICU data file}"
unset ICU_DATA NODE_ICU_DATA
probe &&
  ( export ICU_DATA="$FULL" NODE_ICU_DATA="$(dirname "$FULL")" && probe ) &&
  probe
```

**Scope and evidence.** Software simulation for `SCI-INP-002` and `SCI-PHN-001`,
under `CONTRACT-10` (coverage), `CONTRACT-04` (separate measurements) and
`CONTRACT-18` (claims). This note, fixture and test add a diagnostic using
existing interfaces. [Registry] and [mechanism] edits record limitations
and when to recheck. Their evidence levels stay unchanged. This check
simulates no learners or intervention. It leaves registered experiments
untouched. These results
cannot establish comprehension, mastery, instructional value or efficacy.

**Inputs and rights.** At `62cf5c776a3d5f4151011cabd6f2e40203b332a3`,
[Open Language contributors][program] supplied `src-fixture-zh`
(2026-12-27, synthetic CC0-1.0, graph and spec) and `src-zh-demo`
([draft demo][demo] v0.1.0, synthetic [CC BY 4.0][cc], unchanged,
used for exclusion checks only). The [provenance registry][rights] lists the
new synthetic ID combinations separately under CC0-1.0.
No human records, audio, personal data or third-party corpus were collected.

**Verification and conflicts.** OpenAI Codex worked autonomously through
OpenQuota. A separate Codex agent wrote a second scorer without seeing the
first implementation or its results. It agreed on all cut sets and totals
in the three configurations and on the one-unit, two-key example. It used
the same plan, inputs, runtime and model family. It checked the change in cardinality
using a hypothetical “2-like” label, without calling the planner or
the tokenization wrapper. No human author, reviewer or independent
linguistic judgement is implied.

**Still needed.** Ask independent Mandarin reviewers to set a segmentation
guideline, mark a rights-cleared unseen sample with alternative cuts,
adjudicate disagreements and check tone domains against the sources.
Include names, ambiguous compounds, particles, punctuation and longer
third-tone sequences. Revisit the proposal if plausible analyses change
the reported counts. Keep `RES-ZH-02` open and `TASK-ASSIGN-ZH-02`
blocked. Leave the program, coverage, graph, spec, mappings, lessons and
assessment unchanged pending review.

[plan]: https://github.com/Fonterwastaken/open-language/issues/3#issuecomment-8194629204
[rows]: ../fixtures/mandarin-segmentation.json
[test]: ../../tests/mandarin-coverage.test.mjs
[token]: ../../packages/language-intelligence/src/language-spec.ts
[tones]: ../../packages/speech-core/src/sandhi.ts
[graph]: ../../languages/zh/graph.json
[program]: ../../languages/programs.json
[demo]: ../../examples/mandarin-demo.json
[registry]: ../registry.json
[mechanism]: ../mechanisms.json
[corpus]: ../../packages/language-intelligence/src/corpus.ts
[input]: ../../packages/learning-science/src/input.ts
[rights]: ../../provenance-registry.json
[cc]: https://creativecommons.org/licenses/by/4.0/
[gao]: https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.713665/full
[liu]: https://benjamins.com/catalog/lali.00073.liu
