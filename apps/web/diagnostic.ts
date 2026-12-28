// Public Mandarin Diagnostic (<origin>/diagnostic).
//
// A short (about 5-8 minutes), adaptive placement check. No account, no
// paywall, no microphone: every question is typed or multiple-choice.
// Answers are ordinary Evidence records saved to the same local store the
// learning space uses, so continuing at /learn picks up where this ends.
//
// Honesty: results are coarse placement bands from PlacementSession — never a
// certified level, score, or percentile. See /study for methodology.

import { validatePack, type Exercise, type Pack } from '../../packages/language-ir/src/index.js';
import { evaluate } from '../../packages/learning-runtime/src/index.js';
import { PlacementSession, type PlacementResult } from '../../packages/learner-experience/src/placement.js';
import { IndexedEventStore } from '../../packages/storage/src/index.js';

const MAX_ITEMS = 14;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function track(name: 'diagnostic_started' | 'diagnostic_completed', props: Record<string, unknown>) {
  try {
    window.__olTelemetry?.track(name, props as never);
  } catch {
    /* telemetry must never break the diagnostic */
  }
}

function attributionFromUrl(): Record<string, string> {
  const p = new URLSearchParams(location.search);
  const out: Record<string, string> = {};
  const src = p.get('utm_source') ?? p.get('source');
  const med = p.get('utm_medium') ?? p.get('medium');
  const camp = p.get('utm_campaign') ?? p.get('campaign');
  if (src) out.source = src;
  if (med) out.medium = med;
  if (camp) out.campaign = camp;
  return out;
}

class DiagnosticUI {
  private root: HTMLElement;
  private pack: Pack;
  private session: PlacementSession;
  private store: IndexedEventStore;
  private startedAt = 0;
  private questionStartedAt = 0;
  private hintsUsed = 0;
  private current: Exercise | null = null;

  constructor(root: HTMLElement, pack: Pack) {
    this.root = root;
    this.pack = pack;
    this.session = new PlacementSession(pack, { maxItems: MAX_ITEMS });
    this.store = new IndexedEventStore('open-language-v1');
  }

  renderIntro(): void {
    this.root.replaceChildren();
    const section = el('section', 'stack diagnostic');
    section.append(
      el('span', 'eyebrow', 'MANDARIN DIAGNOSTIC'),
      el('h1', undefined, 'Where should your Mandarin start?'),
      el('p', undefined, `Answer ${MAX_ITEMS} short questions (about 5-8 minutes). They adapt as you go, so there is no need to guess everything perfectly.`),
      el('p', undefined, 'No microphone, no account, and nothing to pay for. Your answers stay on this device and continue into the free learning space.'),
    );
    const note = el('p', 'small', 'This is a rough placement check, not a certified language level. Methodology: /study');
    const start = el('button', 'primary', 'Start the check');
    start.type = 'button';
    start.addEventListener('click', () => {
      this.startedAt = performance.now();
      track('diagnostic_started', { route: 'diagnostic', lang: 'mandarin', ...attributionFromUrl() });
      this.renderQuestion();
    });
    section.append(start, note);
    this.root.append(section);
    start.focus();
  }

  private renderQuestion(): void {
    const ex = this.session.nextExercise();
    if (!ex) {
      void this.finish();
      return;
    }
    this.current = ex;
    this.hintsUsed = 0;
    this.questionStartedAt = performance.now();
    this.root.replaceChildren();
    const section = el('section', 'stack diagnostic');

    const progressWrap = el('div', 'bar');
    progressWrap.setAttribute('role', 'progressbar');
    progressWrap.setAttribute('aria-label', 'Diagnostic progress');
    progressWrap.setAttribute('aria-valuemin', '0');
    progressWrap.setAttribute('aria-valuemax', String(MAX_ITEMS));
    progressWrap.setAttribute('aria-valuenow', String(this.session.answeredCount));
    const fill = el('span');
    fill.style.width = `${Math.round((this.session.answeredCount / MAX_ITEMS) * 100)}%`;
    progressWrap.append(fill);

    const counter = el('p', 'small', `Question ${this.session.answeredCount + 1} of about ${MAX_ITEMS}`);
    const prompt = el('h2', 'diagnostic-prompt', ex.prompt);
    prompt.setAttribute('lang', 'zh-Hans');
    section.append(progressWrap, counter, prompt);
    if (ex.display) {
      const display = el('p', 'diagnostic-display', ex.display);
      display.setAttribute('lang', 'zh-Hans');
      section.append(display);
    }

    const form = el('form', 'diagnostic-form');
    const feedback = el('div', 'feedback');
    feedback.setAttribute('aria-live', 'polite');
    const hint = el('button', 'textbutton', 'Show a hint');
    hint.type = 'button';
    const hintText = el('p', 'small');
    hint.addEventListener('click', () => {
      this.hintsUsed = 1;
      hintText.textContent = ex.transliteration ? `${ex.hint} (${ex.transliteration})` : ex.hint;
      hint.disabled = true;
    });

    const submitTyped = (value: string) => {
      if (!value.trim()) {
        feedback.textContent = 'Type an answer, or choose “I don\'t know yet” below.';
        return;
      }
      this.answer(ex, value);
    };

    if (ex.type === 'recognize' && ex.choices) {
      const group = el('div', 'options diagnostic-choices');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'Answer choices');
      for (const choice of ex.choices) {
        const b = el('button', 'choice', choice);
        b.type = 'button';
        b.addEventListener('click', () => this.answer(ex, choice));
        group.append(b);
      }
      form.append(group);
      const dontKnow = el('button', 'textbutton', 'I don’t know yet');
      dontKnow.type = 'button';
      dontKnow.addEventListener('click', () => this.answer(ex, ''));
      form.append(dontKnow);
    } else {
      const label = el('label', undefined, 'Your answer');
      const input = el('input', 'diagnostic-input');
      input.type = 'text';
      input.setAttribute('lang', 'zh-Hans');
      input.setAttribute('autocomplete', 'off');
      input.setAttribute('autocapitalize', 'off');
      label.append(input);
      const check = el('button', 'primary', 'Check');
      check.type = 'submit';
      const dontKnow = el('button', 'textbutton', 'I don’t know yet');
      dontKnow.type = 'button';
      dontKnow.addEventListener('click', () => this.answer(ex, ''));
      form.append(label, check, dontKnow);
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        submitTyped(input.value);
      });
      section.append(form, hint, hintText, feedback);
      this.root.append(section);
      input.focus();
      return;
    }

    section.append(form, hint, hintText, feedback);
    this.root.append(section);
  }

  private answer(ex: Exercise, value: string): void {
    const durationMs = Math.max(0, Math.round(performance.now() - this.questionStartedAt));
    const correct = value.trim() ? evaluate(this.pack, ex, value) : false;
    const evidence = this.session.record(ex, correct, {
      hintsUsed: this.hintsUsed,
      durationMs,
    });
    // Persist immediately (idempotent by id) so progress survives a closed tab.
    void this.store.append(evidence).catch(() => {
      /* storage failure must not break the check; learning space still works */
    });
    this.renderQuestion();
  }

  private async finish(): Promise<void> {
    const result: PlacementResult = this.session.result();
    track('diagnostic_completed', {
      route: 'diagnostic',
      lang: 'mandarin',
      itemCount: result.itemsAnswered,
      correctCount: result.correctCount,
      minutes: result.estimatedMinutes,
      ...attributionFromUrl(),
    });
    this.root.replaceChildren();
    const section = el('section', 'stack diagnostic');
    section.append(
      el('span', 'eyebrow', 'YOUR PLACEMENT'),
      el('h1', undefined, 'Here is where to start'),
      el('p', 'diagnostic-band', result.bandLabel),
    );
    const facts = el('div', 'plan-facts');
    const fact = (label: string, value: string) => {
      const d = el('div');
      d.append(el('small', undefined, label), el('strong', undefined, value));
      return d;
    };
    facts.append(
      fact('QUESTIONS ANSWERED', String(result.itemsAnswered)),
      fact('CORRECT', `${result.correctCount} of ${result.itemsAnswered}`),
      fact('EST. TIME', `${result.estimatedMinutes} min`),
    );
    section.append(facts);
    if (result.strengths.length) {
      const h = el('h2', undefined, 'Already working');
      const ul = el('ul');
      for (const s of result.strengths) ul.append(el('li', undefined, s));
      section.append(h, ul);
    }
    if (result.focusNext.length) {
      const h = el('h2', undefined, 'Focus next in your learning space');
      const ul = el('ul');
      for (const s of result.focusNext) ul.append(el('li', undefined, s));
      section.append(h, ul);
    }
    section.append(el('p', 'small', result.caveat));
    const cta = el('a', 'primary button-link', 'Continue in your learning space →');
    cta.href = '/learn';
    cta.dataset.primaryCta = 'diagnostic_continue';
    const retake = el('button', 'secondary', 'Retake the check');
    retake.type = 'button';
    retake.addEventListener('click', () => location.reload());
    const method = el('a', 'secondary button-link', 'How this check works');
    method.href = '/study';
    section.append(cta, retake, method);
    this.root.append(section);
    cta.focus();
  }
}

async function boot(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) return;
  try {
    const res = await fetch('/packs/mandarin.json');
    if (!res.ok) throw new Error('Language pack unavailable');
    const pack = validatePack(await res.json());
    new DiagnosticUI(root, pack).renderIntro();
  } catch (err) {
    root.replaceChildren();
    const section = el('section', 'stack diagnostic');
    section.append(
      el('h1', undefined, 'The diagnostic could not load.'),
      el('p', undefined, err instanceof Error ? err.message : 'Please try again.'),
    );
    const retry = el('button', 'primary', 'Try again');
    retry.type = 'button';
    retry.addEventListener('click', () => location.reload());
    const learn = el('a', 'secondary button-link', 'Go to the learning space');
    learn.href = '/learn';
    section.append(retry, learn);
    root.append(section);
  }
}

void boot();
