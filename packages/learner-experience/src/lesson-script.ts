/** A lesson in a set order: meet a word, hear it, say it, read it, use it.
 * Each step asks for something different, so nothing is drilled twice in the
 * same way. The course supplies the words and the checked exercises. */
import type {Pack,Exercise,Unit} from '../../language-ir/src/index.js';
import {DAY,dueAt,type LearnerState} from '../../learning-runtime/src/index.js';
import {promptCard} from './prompt-card.js';
import {characterNotes,scenes,type Scene} from './lesson-content.js';
import {readingPath} from './path-reading.js';

export type Word={form:string;pinyin:string;gloss:string;competencyId:string;characters:{char:string;pinyin:string;meaning:string;parts:string}[]};
export type Step=
 |{kind:'sounds'}|{kind:'ear'}|{kind:'writing'}
 |{kind:'meet';word:Word}
 |{kind:'listen';word:Word;options:Word[]}
 |{kind:'say';word:Word}
 |{kind:'trace';char:string;word:Word}
 |{kind:'match';words:Word[]}
 |{kind:'read';word:Word;exercise:Exercise;review:boolean}
 |{kind:'scene';scene:Scene}
 |{kind:'write';word:Word;exercise:Exercise;tiles:string[];review?:boolean}
 |{kind:'pattern';gloss:string;pattern:string;exercise:Exercise}
 |{kind:'build';exercise:Exercise;tiles:string[];english:string}
 |{kind:'story';textId:string};
export type LessonScript={lessonId:string;title:string;words:Word[];steps:Step[]};

const WORDS=['lexeme','function','morpheme'];
const han=(text:string)=>Array.from(text).filter(c=>/\p{Script=Han}/u.test(c));
/** The same order every time, without the right answer always sitting first. */
const turned=<T,>(items:T[],by:number)=>items.map((_,i)=>items[(i+by)%items.length]);
const pick=<T,>(correct:T,others:T[],by:number)=>turned([correct,...others.slice(0,2)],by%3);

function wordOf(pack:Pack,competencyId:string):Word|undefined{
 const unitId=pack.competencies.find(c=>c.id===competencyId)?.unitId,unit:Unit|undefined=pack.units.find(u=>u.id===unitId);
 if(!unit||!WORDS.includes(unit.kind)||!unit.transliteration||!han(unit.form).length)return undefined;
 const characters=[...new Set(han(unit.form))].flatMap(char=>{const n=characterNotes[char];return n?[{char,pinyin:n[0],meaning:n[1],parts:n[2]??''}]:[]});
 return {form:unit.form,pinyin:unit.transliteration,gloss:unit.gloss,competencyId,characters};
}
const exerciseIndex=new WeakMap<Pack,Map<string,Exercise[]>>();
function practice(pack:Pack,competencyId:string):Exercise[]{
 let index=exerciseIndex.get(pack);
 if(!index){
  index=new Map();exerciseIndex.set(pack,index);
  for(const e of pack.exercises){
   if(e.partition!=='practice'||e.competencyIds.length!==1||e.probeFor?.length||e.scenario||e.readingStoryId)continue;
   const list=index.get(e.competencyIds[0]);if(list)list.push(e);else index.set(e.competencyIds[0],[e]);
  }
 }
 return index.get(competencyId)??[];
}
const meaningCheck=(pack:Pack,id:string)=>practice(pack,id).find(e=>e.type==='recognize'&&!!e.choices);
/** A writing task that asks from the meaning, preferably one that also takes pinyin. */
function written(pack:Pack,id:string,turn=0):Exercise|undefined{
 const all=practice(pack,id).filter(e=>e.type!=='recognize'&&!e.guidedStage);
 const asked=all.filter(e=>promptCard(e.prompt).ask.startsWith('How do you say'));
 const latin=asked.filter(e=>e.answers.some(a=>!/\p{Script=Han}/u.test(a)));
 const from=latin.length?latin:asked.length?asked:all;
 return from.length?from[turn%from.length]:undefined;
}
/** Characters to tap: the answer's own, mixed with a few that do not belong. */
function tiles(answer:string,others:readonly string[],seed:number){
 const own=han(answer),extra=[...new Set(others.flatMap(han))].filter(c=>!own.includes(c)).slice(0,Math.max(2,6-own.length));
 const all=[...own,...extra];
 return all.map((c,i)=>({c,k:(i*7+seed*3)%all.length*all.length+i})).sort((a,b)=>a.k-b.k).map(x=>x.c);
}

export const lessons=(pack:Pack)=>(pack.learningContent?.curriculum??[]).flatMap(m=>m.lessons);
/** How many words one lesson brings back at most, and at least once there are some. */
export const REVIEW_MOST=8;
const REVIEW_LEAST=3;
/** When a word wants seeing again: as soon as recognising it or writing it starts to fade.
 * The runtime keeps the two memories apart. A word only ever seen with help waits a day. */
function dueTime(skill:LearnerState[string]){
 const faded=Object.values(skill.knowledge??{}).flatMap(c=>c&&c.memory.lastReviewAt!==null?[dueAt(c.memory)]:[]);
 return faded.length?Math.min(...faded):skill.lastAt+DAY;
}
/** Words gone through before that the memory model says are fading, most overdue first. */
export function dueForReview(pack:Pack,state:LearnerState,except:readonly string[]=[],now=Date.now()):string[]{
 const ids=new Set(lessons(pack).flatMap(l=>l.competencyIds));
 return [...ids].filter(id=>tried(state,id)&&!except.includes(id)&&dueTime(state[id])<=now&&!!meaningCheck(pack,id)&&!!wordOf(pack,id))
  .sort((a,b)=>dueTime(state[a])-dueTime(state[b])||state[a].lastAt-state[b].lastAt);
}
/** Gone through once. Keeping it is what reviews are for. */
const tried=(state:LearnerState,id:string)=>(state[id]?.attempts??0)>0;
export const lessonTaken=(state:LearnerState,competencyIds:readonly string[])=>competencyIds.every(id=>tried(state,id));

/** The script for a lesson, or nothing if the course cannot stage it yet. */
export function lessonScript(pack:Pack,lessonId:string,state:LearnerState,first:boolean,read:ReadonlySet<string>=new Set(),now=Date.now()):LessonScript|undefined{
 if(!/^(cmn|zh)(-|$)/i.test(pack.targetLanguage))return undefined;
 const lesson=lessons(pack).find(l=>l.id===lessonId);if(!lesson)return undefined;
 const words:Word[]=[],patterns:{gloss:string;pattern:string;exercise:Exercise;sentence:Exercise}[]=[];
 for(const id of lesson.competencyIds){
  const word=wordOf(pack,id);
  if(word&&meaningCheck(pack,id)&&written(pack,id)){words.push(word);continue}
  const unit=pack.units.find(u=>u.id===pack.competencies.find(c=>c.id===id)?.unitId);
  const build=practice(pack,id).find(e=>e.guidedStage==='build'&&!!e.tiles),sentence=written(pack,id);
  if(unit?.kind==='construction'&&build&&sentence){patterns.push({gloss:unit.gloss,pattern:unit.form,exercise:build,sentence});continue}
  return undefined;
 }
 if(!words.length)return undefined;
 /* every word of the course, to offer wrong answers from */
 const known=lessons(pack).flatMap(l=>l.competencyIds).filter(id=>tried(state,id)&&!lesson.competencyIds.includes(id));
 const pool=[...words,...known.flatMap(id=>wordOf(pack,id)??[])];
 const spare=[...pool,...lessons(pack).flatMap(l=>l.competencyIds).slice(0,12).flatMap(id=>wordOf(pack,id)??[])];
 const others=(word:Word)=>[...new Map(spare.filter(w=>w.gloss!==word.gloss&&w.form!==word.form).map(w=>[w.form,w])).values()];
 const steps:Step[]=[];
 if(first)steps.push({kind:'sounds'},{kind:'ear'},{kind:'writing'});
 /* what is fading comes back first; a short warm-up stands in when nothing is */
 const due=dueForReview(pack,state,lesson.competencyIds,now).slice(0,REVIEW_MOST);
 const recent=known.filter(id=>!due.includes(id)&&wordOf(pack,id)&&meaningCheck(pack,id)).sort((a,b)=>(state[a].lastAt??0)-(state[b].lastAt??0));
 [...due,...recent.slice(0,Math.max(0,REVIEW_LEAST-due.length))].forEach((id,i)=>{
  const word=wordOf(pack,id)!,recall=written(pack,id,state[id].attempts);
  /* every other one is produced, the rest recognised */
  if(i%2===1&&recall)steps.push({kind:'write',word,exercise:recall,tiles:tiles(word.form,turned(others(word),i).map(w=>w.form),i+1),review:true});
  else steps.push({kind:'read',word,exercise:meaningCheck(pack,id)!,review:true});
 });
 words.forEach((word,i)=>{
  steps.push({kind:'meet',word},{kind:'say',word});
  const char=word.characters[0]?.char??han(word.form)[0];
  if(i===0)steps.push({kind:'trace',char,word});
  if(i>0)steps.push({kind:'listen',word,options:pick(word,turned(words.filter(w=>w!==word),i-1).concat(others(word)),i)});
 });
 if(words.length>1)steps.push({kind:'match',words:words.slice(0,5)});
 words.forEach(word=>steps.push({kind:'read',word,exercise:meaningCheck(pack,word.competencyId)!,review:false}));
 const scene=scenes[lessonId];if(scene)steps.push({kind:'scene',scene});
 /* writing every word of a long list drags; the rest are written in review */
 words.slice(0,4).forEach((word,i)=>steps.push({kind:'write',word,exercise:written(pack,word.competencyId)!,tiles:tiles(word.form,turned(others(word),i).map(w=>w.form),i+1)}));
 for(const p of patterns){
  steps.push({kind:'pattern',gloss:p.gloss,pattern:p.pattern,exercise:p.exercise});
  const english=p.sentence.prompt.replace(/\s*Write in Hanzi using .+$/u,'');
  steps.push({kind:'build',exercise:p.sentence,tiles:tiles(p.sentence.answers[0],words.map(w=>w.form),2),english});
 }
 /* end on a whole text, once every word in it has been met */
 const unit=new Map(pack.competencies.map(c=>[c.id,c.unitId]));
 const met=new Set([...known,...lesson.competencyIds].map(id=>unit.get(id)!));
 const story=readingPath(pack,met,read).find(s=>s.state==='ready'&&!s.missing.length);
 if(story)steps.push({kind:'story',textId:story.text.id});
 return {lessonId,title:lesson.title,words,steps};
}
