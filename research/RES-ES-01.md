# RES-ES-01 · Spanish at a ticket counter and a café

**Result for TASK-RES-ES-01 — not answered.** This draft for
`PROG-LANG-ES-01` (es-ES) needs independent human linguistic review.
The examples show possible readings. They cannot establish which ones
a traveller needs most.

## A comparison a reviewer can repeat

[Hypothesis recorded before inspecting the Spanish entries][plan]. Both
scenes should support availability, requesting, price, location and repair
by changing one slot per frame. Test whether a change of intent affects
what counts as a useful next turn. Check each function against the graph.

The customer speaks to a staff member they do not know. A particular train
to Cuenca is under discussion. The café has a separate till. For each pair,
first predict a helpful reply and a competing reading. In the last row the
customer missed the price just quoted. Try it again after only a greeting.

| Function | En la taquilla | En la cafetería |
| --- | --- | --- |
| Disponibilidad | ¿Hay billetes para Cuenca? | ¿Hay café descafeinado? |
| Petición | Un billete para Cuenca, por favor. | Un café con leche, por favor. |
| Precio | ¿Cuánto cuesta el billete de ida? | ¿Cuánto cuesta el café con leche? |
| Localización | ¿Dónde está el andén cuatro? | ¿Dónde está la caja? |
| Reparación | ¿Puede repetir el precio del billete, por favor? | ¿Puede repetir el precio del café, por favor? |

## Proposed scope and failure cases

**First review the difference between checking availability and ordering.**
Confusing the two could start an unwanted transaction or leave the customer
waiting. This priority is a proposal made after the comparison. The examples
do not establish necessity. A customer who sees the price may order directly
and need no repair. No lesson sequence follows from this comparison.

1. **Disponibilidad** — *¿Hay…?* works here with a nonspecific bare plural
   (*billetes*) or mass noun (*café*). *Sí, quedan dos* and *Sí, nos queda un poco*
   report availability. At the point of ordering, the question can itself
   initiate a request. But *¿Para llevar?* followed by *Solo preguntaba*
   overturns that reading. Leave intent open where the context is ambiguous.
   [Gramática][G] §§3.1, 3.3 describe typical determiner patterns.
2. **Petición** — both noun phrases fit the stated slot of
   `ES-CXN-POLITE-REQUEST`. *¿Solo ida?* and *¿Para llevar?* advance the
   transaction. *Sí* alone might acknowledge either order without completing
   it. Reuse the frame. The slot constraint is prose. Neither full request
   is a stored example and the ticket counter would be a new context.
   The graph's *un café, gracias* fails this template but could select a
   drink after an offer. [Funciones][F] §4.3.
3. **Precio** — pair *¿Cuánto cuesta…?* with a singular priced item.
   *Doce euros* and *Dos euros* would answer the respective questions.
   *¿Cuánto cuestan dos billetes?* changes the verb but keeps *cuánto*.
   *Me cuesta elegir* concerns effort. [Funciones][F] §1.2 and DLE *costar*.
4. **Localización** — *¿Dónde está…?* works for a singular identifiable
   referent. *Al fondo* and *A la derecha* give directions. Compare
   *¿Dónde están las cajas?* and *¿Hay una caja aquí?* The latter can also
   invite directions, though *sí* supplies no location. [Funciones][F] §§1.2–1.3.
5. **Reparación** — pair a price question with *¿Puede repetir…?* plus the
   missed information. The same amounts now restore what was missed.
   After only a greeting there is no shared price to repeat. **Slot substitution
   alone fails.** A prior turn matters, even with *por favor*. [Funciones][F]
   §4.1 and DLE *repetir* support the form. The context test is a hypothesis.

### Senses and register

- Propose the travel-ticket sense of *billete*. It has no graph unit.
  Keep *un billete de veinte euros* as a payment contrast. The graph's
  `ES-SENSE-CAFE-BEVERAGE` covers the drink. Ask whether *dos cafés* needs
  a serving sense or follows from context. Contrast the venue in *nos vemos
  en el café*. Defer money and venue as targets. [Nociones específicas][N]
  §§5.2, 12.4, 14.1 and DLE.
- Only the item request has a matching construction in `GRAPH-ES-01`.
  `ES-SENSE-PORFAVOR-REQUEST` alone cannot distinguish an item from a request
  for repetition. Retain the greeting and thanks functions.
- Compare *puede* (usted) and *puedes* (tú) in direct address. Check prosody,
  relationship and local practice. In Valencia campus cafés, [Bataller Fuster][B]
  reports more elliptical orders in natural interactions and a preference for
  simple interrogatives in role-play. The groups and conditions differed.
  Test a bare order and *¿Me pone…?* alongside the template. Avoid making
  *por favor* mandatory or generalising these findings to railway counters.

## Evidence and limits

**Level `theory`** for `SCI-PRG-001` and `SCI-CMP-001`. Apply `CONTRACT-17`
(context and interpretation), `CONTRACT-05` (no universal sequence) and
`CONTRACT-02` (claim strength). OpenAI Codex via OpenQuota authored these
synthetic probes autonomously under CC0-1.0. The author chose both prompts
and replies. Two separate Codex sessions checked the initial draft for
structural and source errors. They may share the author's assumptions.
No participant data collected. No human review claimed.

References checked 2026-12-29. External sources retain their terms. No
dictionary entries, teaching examples, transcripts or corpus data imported.

- Open Language contributors, [Spanish graph][graph] (`src-fixture-es`,
  2026-12-27, CC0-1.0). Synthetic. [Program][program] and [task plan][tasks]
  at `dee2a111917be347da2c17a25569f0a5f4186d1f`.
- Instituto Cervantes, *Plan curricular*, 2006, A1–A2 inventories linked
  above. [Rights reserved][C]. The inventories support forms and domains,
  with no attestation implied for the invented exchanges or their prevalence.
- RAE and ASALE, *Diccionario de la lengua española* (DLE), 24th ed., online.
  *billete* 1.a/2.a, *café* 1.b–d, *costar* 1.b/2, *repetir* 1.a.
  Lexical distinctions only. © RAE, bibliographic reference only.
- [Bataller Fuster, 2013][B], *Íkala* 18(2), 111–126,
  [discussion and limitations, pp. 122–123][BP]. © Íkala, CC BY-NC-SA 4.0.
- [Universal Dependencies Spanish-GSD contributors][U], v2.18,
  [CC BY-SA 4.0][UL], [McDonald et al., ACL 2013][ACL]. Open Language
  contributors' [aggregate][A] carries the same share-alike terms.
  The [lookup][lookup] lowercases graph forms and compares them with lemma
  keys (surface form if missing). Its reported match for *café* leaves the
  sense unknown. Missing *por favor* as a single key cannot rule out a phrase.
  Before reuse check the narrower genre description and “AnCora-derived”
  label against the upstream README. It lists blogs, news, reviews and wiki,
  describes AnCora training for morphology and flags separate underlying text
  rights. Counts were not regenerated or used for ranking.

## Reproduction and review

From the repository root with Node 22+, inspect the committed inputs
and run the structural checks. The validator does not read this note.

```sh
npm ci
npm run build
node scripts/factory-cli.mjs show --task TASK-RES-ES-01
node scripts/factory-cli.mjs show --task TASK-ASSIGN-ES-01
node scripts/factory-cli.mjs show --task TASK-ASSIGN-ES-02
node scripts/factory-cli.mjs validate
node -e 'const g=require("./languages/es/graph.json"); console.log(g.units.map(u=>u.form),g.senses.map(s=>s.id)); console.dir(g.constructions,{depth:4})'
node -e 'console.log(require("./corpora/derived/ud-es-gsd.json").analysis.graphCrossCheck)'
npm test
npm run science:check
```

Ask a named, independent Spanish linguist to check sources, limitations
and both scenes. For each row record **keep, revise or defer** with variety,
register, a counterexample and rationale. Split or narrow a frame if changing
only its slot changes the intended action. Retain disagreement. Comparable
spoken ticket-counter data and participant judgments are also missing.

Only this note changes. Keep `RES-ES-01` in progress. The program lists
`ASSIGN-ES-01` and `ASSIGN-ES-02` as ready, but the generated tasks remain
blocked by this question. After an independent review, maintainers can
record a supported answer and regenerate the task plan. Review any graph
patch separately. Preserve coverage, verification levels, mappings, packs,
assessments, audio and publication status. No mastery or efficacy claim.

[plan]: https://github.com/Fonterwastaken/open-language/issues/1#issuecomment-8184120957
[graph]: ../languages/es/graph.json
[program]: ../languages/programs.json
[tasks]: ../languages/tasks.json
[F]: https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/niveles/05_funciones_inventario_a1-a2.htm
[G]: https://cvc.cervantes.es/Ensenanza/biblioteca_ele/plan_curricular/niveles/02_gramatica_inventario_a1-a2.htm
[N]: https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/niveles/09_nociones_especificas_inventario_a1-a2.htm
[C]: https://cvc.cervantes.es/sitio/
[B]: https://revistas.udea.edu.co/index.php/ikala/article/view/15142
[BP]: https://revistas.udea.edu.co/index.php/ikala/article/download/15142/13838#page=12
[U]: https://github.com/UniversalDependencies/UD_Spanish-GSD/blob/1b694f5c6bbeed3b130c6eeae75d70836a360832/README.md
[UL]: https://github.com/UniversalDependencies/UD_Spanish-GSD/blob/1b694f5c6bbeed3b130c6eeae75d70836a360832/LICENSE.txt
[ACL]: https://aclanthology.org/P13-2017/
[A]: ../corpora/derived/ud-es-gsd.json
[lookup]: ../scripts/corpus-derive.mjs
