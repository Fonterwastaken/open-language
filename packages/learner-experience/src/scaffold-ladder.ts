/** How new words are written in a lesson: as character tiles to tap, or typed from memory.
 * The app fades the tiles only after a run of right answers typed without help, and never
 * after one. A miss or an assisted answer breaks the run and the tiles come back at once:
 * going back to help is cheap, and a broken run is the evidence that help is needed.
 * A heuristic ladder over the learner's own answers, not a calibrated estimate. */
export const FADE_RUN=5;
export type Scaffold='tiles'|'typed';
/** One recall answer, newest first: right on the first try, and done without help. */
export type RecallRecord={correct:boolean;independent:boolean};

export function scaffoldFor(records:readonly RecallRecord[]):Scaffold{
 const run=records.slice(0,FADE_RUN);
 return run.length===FADE_RUN&&run.every(r=>r.correct&&r.independent)?'typed':'tiles';
}
