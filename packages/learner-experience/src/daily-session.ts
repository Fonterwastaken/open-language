/** The daily session. Words and phrases lead. Sound and script basics are not a
 * block to get through first: a couple of them ride along in each session, and
 * words met earlier open it. */
import type {Pack,Exercise} from '../../language-ir/src/index.js';
import {introduced,type LearnerState,type Decision,type Evidence} from '../../learning-runtime/src/index.js';
import {curriculumPath,activeLesson,planGuidedCourse,reviewCandidates,courseDemonstrated} from './curriculum.js';
import {courseEligible} from './course.js';
import {lessonTaken,dueForReview} from './lesson-script.js';
import type {LearningGoal} from './adaptive-session.js';
/* the sounds module, and any later lesson that is characters on their own */
const scriptOnly=(pack:Pack,ids:readonly string[])=>{const kinds=new Map(pack.units.map(u=>[u.id,u.kind])),units=new Map(pack.competencies.map(c=>[c.id,c.unitId]));return ids.every(id=>kinds.get(units.get(id)??'')==='grapheme')};
const isFoundation=(pack:Pack,moduleId:string,lesson:{id:string;competencyIds:readonly string[]})=>lesson.id!=='first-greeting'&&(moduleId==='sounds'||scriptOnly(pack,lesson.competencyIds));
const foundationCache=new WeakMap<Pack,Set<string>>();
export function foundationSkills(pack:Pack){
 let ids=foundationCache.get(pack);
 if(!ids){
  const lessons=(pack.learningContent?.curriculum??[]).flatMap(m=>m.lessons.map(l=>({l,basic:isFoundation(pack,m.id,l)})));
  const spoken=new Set(lessons.filter(x=>!x.basic).flatMap(x=>x.l.competencyIds));
  ids=new Set(lessons.filter(x=>x.basic).flatMap(x=>x.l.competencyIds).filter(id=>!spoken.has(id)));
  foundationCache.set(pack,ids);
 }
 return ids;
}
/** The lesson a session is built around: the next one not yet gone through,
 * then whatever still needs work. */
/* A lesson counts as settled when most of its words are written from memory, not just met. */
const settled=(l:{done:number;total:number})=>l.done>=Math.ceil(l.total*.7);
/* Past this many overdue words, the next session is a review of them, not new material. */
const BACKLOG=6;
/* A lesson waiting only for tomorrow: every word still missing was already practised today.
 * Its next step is a written recall on a later day, so today's session moves on. */
const awaitingDay=(pack:Pack,state:LearnerState,lesson:{competencyIds:readonly string[]},now:number)=>{
 const start=new Date(now);start.setHours(0,0,0,0);
 const missing=lesson.competencyIds.filter(id=>!courseDemonstrated(pack,state,id));
 return missing.length>0&&missing.every(id=>(state[id]?.lastAt??0)>=start.getTime());
};
export function dailyLesson(pack:Pack,state:LearnerState,now=Date.now()){
 const rows=curriculumPath(pack,state);
 const overdue=dueForReview(pack,state,[],now);
 if(overdue.length>BACKLOG){
  const holder=rows.flatMap(m=>m.lessons.filter(l=>!l.extension&&l.competencyIds.some(id=>overdue.includes(id))).map(lesson=>({module:m,lesson})))[0];
  if(holder)return holder;
 }
 /* the first lesson not yet settled: a new lesson waits for the ones before it */
 for(const extension of [false,true])for(const m of rows){const lesson=m.lessons.find(l=>!!l.extension===extension&&!settled(l)&&!isFoundation(pack,m.id,l)&&!awaitingDay(pack,state,l,now));if(lesson)return {module:m,lesson}}
 return activeLesson(pack,state);
}
export function nextFoundation(pack:Pack,state:LearnerState){
 for(const m of curriculumPath(pack,state)){const lesson=m.lessons.find(l=>!l.complete&&isFoundation(pack,m.id,l));if(lesson)return {module:m,lesson}}
 return undefined;
}
export const WARM_UP=3;
const RESTED=12*3_600_000;
/** What to bring back first: what is due, then words not seen since the last sitting. */
export function warmUp(pack:Pack,state:LearnerState,candidates:Decision[],seen:string[],now:number){
 const basics=foundationSkills(pack),mine=(d:Decision)=>!d.exercise.competencyIds.every(id=>basics.has(id));
 const due=reviewCandidates(pack,state,candidates,now,seen).find(d=>mine(d)&&d.exercise.competencyIds.every(id=>now-(state[id].lastAt??now)>=RESTED));
 if(due)return due.exercise;
 const rested=candidates.filter(d=>{const e=d.exercise;return mine(d)&&!seen.includes(e.id)&&!e.guidedStage&&!e.probeFor?.length&&!e.scenario&&!e.readingStoryId&&courseEligible(pack,e,state)&&e.competencyIds.every(id=>introduced(state[id])&&now-(state[id].lastAt??now)>=RESTED)});
 const oldest=(d:Decision)=>Math.min(...d.exercise.competencyIds.map(id=>state[id].lastAt??0));
 return rested.sort((a,b)=>oldest(a)-oldest(b)||Number(!!a.exercise.choices)-Number(!!b.exercise.choices))[0]?.exercise;
}
/** A session: warm up on earlier words, learn the next ones, and every few
 * answers meet one sound or script basic. */
export function planDailySession(pack:Pack,state:LearnerState,candidates:Decision[],seen:string[],events:readonly Evidence[],anchorId:string|undefined,goal:LearningGoal,sessionEvents:readonly Evidence[],now:number):Exercise|null{
 const returning=events.length>sessionEvents.length;
 if(returning&&seen.length<WARM_UP){const again=warmUp(pack,state,candidates,seen,now);if(again)return again}
 const basics=foundationSkills(pack),basic=(d:Decision)=>d.exercise.competencyIds.every(id=>basics.has(id));
 /* no word more than twice in one sitting: a session ends rather than grinds */
 const asked=new Map<string,number>();for(const id of seen)for(const c of pack.exercises.find(e=>e.id===id)?.competencyIds??[])asked.set(c,(asked.get(c)??0)+1);
 candidates=candidates.filter(d=>d.exercise.competencyIds.some(c=>(asked.get(c)??0)<2));
 const plan=(pool:Decision[],lessonId?:string)=>planGuidedCourse(pack,state,pool,seen,events,lessonId,goal,sessionEvents,now,lessonId?undefined:anchorId);
 if(returning&&(seen.length===6||seen.length===11)){const next=nextFoundation(pack,state);const taste=next&&plan(candidates.filter(basic),next.lesson.id);if(taste)return taste}
 return plan(candidates.filter(d=>!basic(d)))??(seen.length?null:plan(candidates));
}
