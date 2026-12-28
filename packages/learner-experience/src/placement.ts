// Short, adaptive placement check for the public Mandarin Diagnostic.
//
// This is a *placement* aid, not a certified proficiency assessment. It reuses
// the existing evidence/replay machinery (learning-runtime) so answers given
// here are ordinary Evidence records: the main learning space can pick up
// exactly where this check leaves off, with no format conversion.
//
// Honesty rules baked into this module:
//  - No microphone is ever required. Only typed/choice exercises whose
//    competencies do not depend on listening or pronunciation are offered.
//  - Results are reported as coarse bands derived from demonstrated skills.
//    We never emit CEFR levels, scores out of 100, or percentile claims.
//  - With too few answers the result is "insufficient evidence", not a guess.

import type { Exercise, Pack } from '../../language-ir/src/index.js';
import {
  POLICY_VERSION,
  rankCandidates,
  replay,
  demonstrated,
  introduced,
  masteryEstimate,
  summarize,
  type Evidence,
  type LearnerState,
} from '../../learning-runtime/src/index.js';

export type PlacementBand =
  | 'insufficient-evidence'
  | 'starting-out'
  | 'foundations'
  | 'developing'
  | 'established';

export interface PlacementOptions {
  maxItems?: number;
  now?: () => number;
  idgen?: () => string;
}

export interface PlacementResult {
  band: PlacementBand;
  /** Plain-language explanation of the band. Never a certified level. */
  bandLabel: string;
  caveat: string;
  itemsAnswered: number;
  estimatedMinutes: number;
  correctCount: number;
  /** Competency labels the learner showed strength on (max 3). */
  strengths: string[];
  /** Competency labels to focus on next in the learning space (max 3). */
  focusNext: string[];
  summary: ReturnType<typeof summarize>;
  evidence: Evidence[];
}

const NO_MIC_MODALITIES = new Set(['pronunciation', 'listening']);

/** True when an exercise can be completed without audio playback or a mic. */
export function playableWithoutMic(pack: Pack, e: Exercise): boolean {
  if (e.partition === 'assessment') return false;
  const byId = new Map(pack.competencies.map((c) => [c.id, c]));
  return e.competencyIds.every((id) => {
    const c = byId.get(id);
    return !!c && !NO_MIC_MODALITIES.has(c.modality);
  });
}

const BAND_COPY: Record<PlacementBand, string> = {
  'insufficient-evidence': 'Not enough answered yet to place you — try a few more questions.',
  'starting-out': 'You appear to be starting from the beginning. Perfect — the learning space builds from exactly there.',
  foundations: 'You have some foundations in place. Your learning space will consolidate these and add new ground.',
  developing: 'You already demonstrate a solid core. Your learning space will fill the gaps and push into new material.',
  established: 'You demonstrate a broad base already. Your learning space will deepen retention and add advanced material.',
};

export class PlacementSession {
  private pack: Pack;
  private maxItems: number;
  private now: () => number;
  private idgen: () => string;
  private evidence: Evidence[] = [];
  private seen: string[] = [];
  private state: LearnerState;
  private counter = 0;

  constructor(pack: Pack, options: PlacementOptions = {}) {
    this.pack = pack;
    this.maxItems = options.maxItems ?? 14;
    this.now = options.now ?? Date.now;
    this.idgen =
      options.idgen ??
      (() => `placement-${pack.id}-${this.counter}-${this.now()}`);
    this.state = replay(pack, []);
  }

  get answeredCount(): number {
    return this.evidence.length;
  }

  get done(): boolean {
    return this.answeredCount >= this.maxItems || this.nextExercise() === null;
  }

  /** Next exercise to present, or null when the check is over. */
  nextExercise(): Exercise | null {
    if (this.answeredCount >= this.maxItems) return null;
    const candidates = rankCandidates(this.pack, this.state, this.now(), this.seen)
      .map((d) => d.exercise)
      .filter((e) => playableWithoutMic(this.pack, e));
    return candidates[0] ?? null;
  }

  /** Estimated total minutes for the check so far (from pack durations). */
  estimatedMinutesSoFar(): number {
    const byId = new Map(this.pack.exercises.map((e) => [e.id, e]));
    const secs = this.evidence.reduce(
      (n, ev) => n + (byId.get(ev.exerciseId)?.durationSec ?? 0),
      0,
    );
    return Math.round((secs / 60) * 10) / 10;
  }

  /**
   * Record one answer. Returns the stored evidence.
   * `correct` should be produced by the caller's evaluate() against the pack,
   * which keeps grading logic identical to the main learning space.
   */
  record(
    exercise: Exercise,
    correct: boolean,
    opts: { hintsUsed?: number; durationMs?: number } = {},
  ): Evidence {
    const ev: Evidence = {
      id: this.idgen(),
      packId: this.pack.id,
      packVersion: this.pack.version,
      exerciseId: exercise.id,
      at: this.now(),
      correct,
      hintsUsed: opts.hintsUsed ?? 0,
      durationMs: opts.durationMs ?? Math.round(exercise.durationSec * 1000),
      policyVersion: POLICY_VERSION,
      responseForm: exercise.type === 'recognize' ? 'choice' : 'other',
    };
    this.counter += 1;
    this.evidence.push(ev);
    this.seen.push(exercise.id);
    this.state = replay(this.pack, this.evidence);
    return ev;
  }

  currentState(): LearnerState {
    return this.state;
  }

  result(): PlacementResult {
    const summary = summarize(this.pack, this.state, this.now());
    const labels = new Map(this.pack.competencies.map((c) => [c.id, c.label]));
    const byMastery = this.pack.competencies
      .map((c) => ({ id: c.id, mastery: masteryEstimate(this.state[c.id]) }))
      .sort((a, b) => b.mastery - a.mastery);

    const strengths = byMastery
      .filter((r) => r.mastery >= 0.6 && this.state[r.id].attempts > 0)
      .slice(0, 3)
      .map((r) => labels.get(r.id) ?? r.id);

    let focusNext = byMastery
      .filter((r) => r.mastery < 0.5 && this.state[r.id].attempts > 0)
      .slice(0, 3)
      .map((r) => labels.get(r.id) ?? r.id);
    if (focusNext.length === 0) {
      focusNext = this.pack.competencies
        .filter((c) => !introduced(this.state[c.id]))
        .slice(0, 3)
        .map((c) => c.label);
    }

    const correctCount = this.evidence.filter((e) => e.correct).length;
    let band: PlacementBand;
    if (this.evidence.length < 3) {
      band = 'insufficient-evidence';
    } else if (summary.demonstrated === 0 && summary.introduced === 0) {
      band = 'starting-out';
    } else {
      const ratio = summary.total > 0 ? summary.demonstrated / summary.total : 0;
      band = ratio < 0.15 ? 'foundations' : ratio < 0.4 ? 'developing' : 'established';
    }

    return {
      band,
      bandLabel: BAND_COPY[band],
      caveat:
        'This short check gives a rough placement only. It is not a certified language level, and your learning space keeps adapting as you practice.',
      itemsAnswered: this.evidence.length,
      estimatedMinutes: this.estimatedMinutesSoFar(),
      correctCount,
      strengths,
      focusNext,
      summary,
      evidence: this.evidence.slice(),
    };
  }
}
