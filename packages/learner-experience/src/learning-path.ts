/** The course drawn as one road: chapters, stops, and how well each word at a
 * stop is known. Read-only: nothing here schedules, scores or records. */
import type {Pack} from '../../language-ir/src/index.js';
import type {Evidence,LearnerState} from '../../learning-runtime/src/index.js';
import {lessonTaken} from './lesson-script.js';
import {dailyLesson} from './daily-session.js';

/** Seen it; recognised it unaided; produced it unaided. */
export type WordStatus='ahead'|'seen'|'know'|'write';
export type PathWord={form:string;pinyin:string;gloss:string;competencyId:string;status:WordStatus};
export type Stop={lessonId:string;title:string;done:boolean;words:PathWord[]};
export type Chapter={id:string;title:string;goal:string;stops:Stop[];extras:Stop[];done:number};
export type LearningPath={chapters:Chapter[];side:Stop[];here?:{chapter:number;stop:number};words:Record<Exclude<WordStatus,'ahead'>,number>};

const CHAPTERS:readonly (readonly [id:string,title:string,goal:string,modules:RegExp])[]=[
 ['first','First talks','Greet people and introduce yourself and your family.',/^(conversation|introductions)$/u],
 ['daily','Daily life','Order food, shop and make plans.',/^(food|everyday|places|shopping|plans)$/u],
 ['yourself','Your own stories','Say what you have done, where you travel and what you think.',/^(experiences|connected|next-.*)$/u],
 ['longer','Longer conversations','Handle work, services and longer explanations.',/^(connected-|expanded-).*$/u],
 ['wider','Wider vocabulary','Grow your words level by level.',/^bank-/u],
];
const WORDS=['lexeme','function','morpheme'];
const PRODUCED=['hanzi','pinyin','written'] as const;

export function wordStatus(state:LearnerState,competencyId:string):WordStatus{
 const s=state[competencyId];if(!s?.attempts)return 'ahead';
 if(PRODUCED.some(c=>(s.knowledge?.[c]?.correct??0)>0))return 'write';
 return (s.knowledge?.recognition?.correct??0)>0?'know':'seen';
}

export function coursePath(pack:Pack,state:LearnerState):LearningPath{
 const units=new Map(pack.units.map(u=>[u.id,u])),skills=new Map(pack.competencies.map(c=>[c.id,c.unitId]));
 const words={seen:0,know:0,write:0},counted=new Set<string>();
 const stop=(lesson:{id:string;title:string;competencyIds:string[]}):Stop=>({lessonId:lesson.id,title:lesson.title,done:lessonTaken(state,lesson.competencyIds),
  words:lesson.competencyIds.flatMap(id=>{
   const u=units.get(skills.get(id)??'');if(!u||!WORDS.includes(u.kind)||!u.transliteration)return [];
   const status=wordStatus(state,id);if(status!=='ahead'&&!counted.has(u.form)){counted.add(u.form);words[status]++}
   return [{form:u.form,pinyin:u.transliteration,gloss:u.gloss,competencyId:id,status}];
  })});
 const modules=pack.learningContent?.curriculum??[];
 const hello=modules.flatMap(m=>m.lessons).filter(l=>l.id==='first-greeting');
 const chapters=CHAPTERS.map(([id,title,goal,match])=>{
  /* the first hello is where the road starts, though it sits with the sounds */
  const lessons=[...(id==='first'?hello:[]),...modules.filter(m=>match.test(m.id)).flatMap(m=>m.lessons)];
  const stops=lessons.filter(l=>!l.extension).map(stop),extras=lessons.filter(l=>l.extension).map(stop);
  return {id,title,goal,stops,extras,done:stops.filter(s=>s.done).length};
 }).filter(c=>c.stops.length+c.extras.length);
 const side=modules.filter(m=>!CHAPTERS.some(c=>c[3].test(m.id))).flatMap(m=>m.lessons).filter(l=>!hello.includes(l)).map(stop);
 const next=dailyLesson(pack,state)?.lesson.id;
 let here:LearningPath['here'];
 chapters.forEach((c,chapter)=>{const at=c.stops.findIndex(s=>s.lessonId===next);if(at>=0)here={chapter,stop:at}});
 /* past the last core stop, the learner stays at the end of the road */
 if(!here&&chapters.length){const chapter=Math.max(0,chapters.findIndex(c=>c.done<c.stops.length));here={chapter,stop:Math.max(0,chapters[chapter].stops.findIndex(s=>!s.done))}}
 return {chapters,side,here,words};
}

export type JourneyDay={day:number;met:string[];knew:string[];wrote:string[]};
/** What changed on each day practised, oldest first. */
export function journeyDays(pack:Pack,events:readonly Evidence[]):JourneyDay[]{
 const exercises=new Map(pack.exercises.map(e=>[e.id,e])),units=new Map(pack.units.map(u=>[u.id,u])),skills=new Map(pack.competencies.map(c=>[c.id,c.unitId]));
 const days=new Map<number,JourneyDay>(),seen={met:new Set<string>(),knew:new Set<string>(),wrote:new Set<string>()};
 for(const event of [...events].sort((a,b)=>a.at-b.at)){
  const e=exercises.get(event.exerciseId);if(!e)continue;
  const day=new Date(event.at).setHours(0,0,0,0),row=days.get(day)??{day,met:[],knew:[],wrote:[]};days.set(day,row);
  for(const id of e.competencyIds){
   const u=units.get(skills.get(id)??'');if(!u||!WORDS.includes(u.kind))continue;
   const add=(kind:'met'|'knew'|'wrote')=>{if(!seen[kind].has(u.form)){seen[kind].add(u.form);row[kind].push(u.form)}};
   add('met');
   if(!event.correct||event.hintsUsed||e.guidedStage)continue;
   if(e.choices)add('knew');else if(e.type!=='recognize')add('wrote');
  }
 }
 return [...days.values()];
}
