/** Receptive vocabulary by meaning recall: the learner sees the written word
 * and types what it means, with no options, pinyin or audio.
 *
 * The headline number is a size that can keep growing. A word is never
 * "finished": it is asked again at longer intervals and drops out of the count
 * if it is missed. These records sit beside the written-production evidence in
 * the runtime and never feed it, because understanding a word and writing it
 * are different measurements. */
import type {Pack,Unit} from '../../language-ir/src/index.js';

export type VocabCheck={unitId:string;at:number;ok:boolean;self?:boolean};
export type SizeEstimate={at:number;estimate:number;total:number;asked:number;correct:number};

export const DAY_MS=86_400_000;
export const CHECK_INTERVAL_DAYS=[1,3,7,21,60,120] as const;
export const MAX_CHECKS=5000;
const RETRY_MS=10*60_000;
const WORD_KINDS=new Set(['lexeme','function','morpheme']);

export const vocabularyUnits=(pack:Pack)=>pack.units.filter(u=>WORD_KINDS.has(u.kind));

const fold=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^(to be|to|a|an|the) /,'');

/** Every wording of a dictionary gloss that counts: each sense, with and
 * without its bracketed note. */
export function meaningVariants(gloss:string){
 const out=new Set<string>();
 for(const sense of gloss.split(/[;/]|,(?![^(]*\))/)){
  for(const form of [sense.replace(/\([^)]*\)/g,' '),sense]){const f=fold(form);if(f)out.add(f)}
 }
 return [...out];
}

/** The written form is all the learner saw, so any sense of that form counts. */
export function matchesMeaning(pack:Pack,unit:Unit,answer:string){
 const given=fold(answer);
 return !!given&&vocabularyUnits(pack).some(u=>u.form===unit.form&&meaningVariants(u.gloss).includes(given));
}

export function readChecks(raw:unknown,pack:Pack,now=Date.now()):VocabCheck[]{
 if(!Array.isArray(raw))return [];
 const ids=new Set(vocabularyUnits(pack).map(u=>u.id));
 return raw.filter((c):c is VocabCheck=>!!c&&typeof c==='object'&&typeof c.unitId==='string'&&ids.has(c.unitId)&&Number.isSafeInteger(c.at)&&c.at>=0&&c.at<=now+DAY_MS&&typeof c.ok==='boolean')
  .map(c=>({unitId:c.unitId,at:c.at,ok:c.ok,...(c.self===true?{self:true}:{})}))
  .sort((a,b)=>a.at-b.at).slice(-MAX_CHECKS);
}

/** Combine a backup with what is already here; the same answer counts once. */
export function mergeChecks(local:readonly VocabCheck[],incoming:readonly VocabCheck[]){
 const all=new Map<string,VocabCheck>();
 for(const c of [...local,...incoming]){const key=c.unitId+'@'+c.at;if(!all.get(key)?.self)all.set(key,c)}
 return [...all.values()].sort((a,b)=>a.at-b.at).slice(-MAX_CHECKS);
}

export type WordState={ok:boolean;at:number;streak:number};
/** Latest answer per word. The streak only grows when a day or more has passed,
 * so answering twice in a minute does not push the next check further away. */
export function wordStates(checks:readonly VocabCheck[]){
 const states=new Map<string,WordState>();
 for(const c of [...checks].sort((a,b)=>a.at-b.at)){
  const prior=states.get(c.unitId);
  const streak=!c.ok?0:!prior?.ok?1:c.at-prior.at>=DAY_MS?prior.streak+1:prior.streak;
  states.set(c.unitId,{ok:c.ok,at:c.at,streak});
 }
 return states;
}

export const understoodCount=(states:ReadonlyMap<string,WordState>)=>[...states.values()].filter(s=>s.ok).length;

export function dueAtWord(s:WordState){
 return s.ok?s.at+CHECK_INTERVAL_DAYS[Math.min(s.streak,CHECK_INTERVAL_DAYS.length)-1]*DAY_MS:s.at+RETRY_MS;
}

/** Words worth asking now: missed ones, then overdue ones, then words met in a
 * lesson that have never been checked. */
export function dueWords(met:readonly Unit[],states:ReadonlyMap<string,WordState>,now:number){
 const rank=(u:Unit)=>{const s=states.get(u.id);return !s?2:s.ok?1:0};
 return met.filter(u=>{const s=states.get(u.id);return !s||dueAtWord(s)<=now})
  .sort((a,b)=>rank(a)-rank(b)||(states.get(a.id)?.at??0)-(states.get(b.id)?.at??0));
}

/** Words the learner has answered about in lessons, in the order first met. */
export function metWords(pack:Pack,exerciseIds:Iterable<string>){
 const exercises=new Map(pack.exercises.map(e=>[e.id,e])),skills=new Map(pack.competencies.map(c=>[c.id,c.unitId])),units=new Map(vocabularyUnits(pack).map(u=>[u.id,u]));
 const met=new Map<string,Unit>();
 for(const id of exerciseIds)for(const c of exercises.get(id)?.competencyIds??[]){const u=units.get(skills.get(c)??'');if(u)met.set(u.id,u)}
 return [...met.values()];
}

/** Course order stands in for difficulty, so the sample is spread across it.
 * This estimates the words of this course only, not of the whole language. */
export function sizeSample(pack:Pack,random:()=>number=Math.random,bands=8,perBand=5){
 const words=vocabularyUnits(pack),skills=new Map(pack.competencies.map(c=>[c.id,c.unitId])),order=new Map<string,number>();
 let n=0;
 for(const lesson of pack.learningContent?.curriculum?.flatMap(m=>m.lessons)??[])for(const c of lesson.competencyIds){const u=skills.get(c);if(u&&!order.has(u))order.set(u,n++)}
 const ranked=[...words].sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity));
 const size=Math.ceil(ranked.length/bands);
 return Array.from({length:bands},(_,i)=>{
  const band=ranked.slice(i*size,(i+1)*size),pool=[...band],picked:Unit[]=[];
  while(pool.length&&picked.length<perBand)picked.push(pool.splice(Math.floor(random()*pool.length),1)[0]);
  return {size:band.length,units:picked};
 }).filter(b=>b.units.length);
}

export function estimateSize(sample:ReturnType<typeof sizeSample>,correct:ReadonlySet<string>,at:number):SizeEstimate{
 let estimate=0,total=0,asked=0,right=0;
 for(const band of sample){const hits=band.units.filter(u=>correct.has(u.id)).length;estimate+=band.size*hits/band.units.length;total+=band.size;asked+=band.units.length;right+=hits}
 return {at,estimate:Math.round(estimate/10)*10,total,asked,correct:right};
}
