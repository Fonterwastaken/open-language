/** A lesson in a set order: meet a word, hear it, read it, write it, use it.
 * Each step asks for something different, so nothing is drilled twice in the
 * same way. The course supplies the words and the checked exercises. */
import type {Pack,Exercise,Unit} from '../../language-ir/src/index.js';
import {DAY,dueAt,type LearnerState} from '../../learning-runtime/src/index.js';
import {promptCard} from './prompt-card.js';
import {characterNotes,scenes,type CharacterNote,type Scene} from './lesson-content.js';
import {wordLinks,type WordLink} from './word-graph.js';
import {courseDemonstrated} from './curriculum.js';

/** `look` is where the shape comes from: a picture, two parts, or a sound part. Absent when the course has no origin for it. */
export type CharacterLook={type:string;hint:string};
export type Word={form:string;pinyin:string;gloss:string;competencyId:string;characters:{char:string;pinyin:string;meaning:string;parts:string;look?:CharacterLook}[];links?:WordLink[]};
export type Step=
 |{kind:'sounds'}|{kind:'ear'}|{kind:'writing'}
 |{kind:'meet';word:Word}
 |{kind:'listen';word:Word;options:Word[]}
 |{kind:'tones';tone:number}
 |{kind:'origin';word:Word}
 |{kind:'match';words:Word[]}
 |{kind:'read';word:Word;exercise:Exercise;review:boolean}
 |{kind:'scene';scene:Scene;typed:boolean}
 |{kind:'write';word:Word;exercise:Exercise;tiles:string[];typed:boolean;review?:boolean}
 |{kind:'dictation';word:Word;exercise:Exercise;tiles:string[];typed:boolean;review?:boolean}
 |{kind:'pattern';gloss:string;shape:string;examples:Sentence[]}
 |{kind:'build';sentence:Sentence;exercise:Exercise;tiles:string[];typed:boolean}
 |{kind:'gap';sentence:Sentence;at:number;exercise:Exercise;tiles:string[];typed:boolean}
 |{kind:'context';lines:{word:string;zh:string;english:string}[]}
 |{kind:'check';exercise:Exercise};
export type Token={form:string;pinyin:string;gloss:string;fixed:boolean};
export type Sentence={zh:string;english:string;tokens:Token[]};
export type LessonScript={lessonId:string;title:string;words:Word[];steps:Step[]};

const WORDS=['lexeme','function','morpheme'];
const han=(text:string)=>Array.from(text).filter(c=>/\p{Script=Han}/u.test(c));
/** The same order every time, without the right answer always sitting first. */
const turned=<T,>(items:T[],by:number)=>items.map((_,i)=>items[(i+by)%items.length]);
const pick=<T,>(correct:T,others:T[],by:number)=>turned([correct,...others.slice(0,2)],by%3);

type Origin={p:string;d:string;parts?:readonly (readonly [string,string])[];t?:string;h?:string};
let origins:Readonly<Record<string,Origin>>={};
/** Make Me a Hanzi readings, meanings, parts and origin (type and hint), loaded once by the app
 * for every character the hand-written notes do not cover. */
export function useCharacterOrigins(data:Readonly<Record<string,Origin>>){origins=data}
function noteFor(char:string):CharacterNote|undefined{
 const hand=characterNotes[char];if(hand)return hand;
 const o=origins[char];if(!o)return undefined;
 const parts=(o.parts??[]).map(([c,role])=>role==='sound'?`${c} (sound)`:c).join(' + ');
 return [o.p,o.d.split(',')[0].trim(),parts||undefined];
}
/** How each kind of origin is said in plain words. */
export const originKind:Readonly<Record<string,string>>={pictographic:'A picture of the thing',ideographic:'Two ideas put together',pictophonetic:'A meaning part and a sound part'};
/** Why a character looks as it does, if the course has an origin for it. */
export function characterLook(char:string):CharacterLook|undefined{return charOf(char)?.look}
/** The character with its reading, meaning, parts and, where the course has one, why it looks as it does. */
function charOf(char:string){
 const n=noteFor(char);if(!n)return undefined;
 const o=origins[char];
 return {char,pinyin:n[0],meaning:n[1],parts:n[2]??'',look:o?.t&&o.h?{type:o.t,hint:o.h}:undefined};
}
function wordOf(pack:Pack,competencyId:string):Word|undefined{
 const unitId=pack.competencies.find(c=>c.id===competencyId)?.unitId,unit:Unit|undefined=pack.units.find(u=>u.id===unitId);
 if(!unit||!WORDS.includes(unit.kind)||!unit.transliteration||!han(unit.form).length)return undefined;
 const characters=[...new Set(han(unit.form))].flatMap(char=>{const c=charOf(char);return c?[c]:[]});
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
const checks=(pack:Pack,id:string)=>practice(pack,id).filter(e=>e.type==='recognize'&&!!e.choices);
/** Asked right after teaching: recorded as helped, so it proves nothing yet. */
const firstCheck=(pack:Pack,id:string)=>checks(pack,id).find(e=>!!e.guidedStage)??checks(pack,id)[0];
/** Asked in a review: a right answer here counts, and pushes the next one further out. */
const meaningCheck=(pack:Pack,id:string)=>checks(pack,id).find(e=>!e.guidedStage)??checks(pack,id)[0];
/** A writing task that asks from the meaning, preferably one that also takes pinyin. */
function written(pack:Pack,id:string,turn=0):Exercise|undefined{
 const all=practice(pack,id).filter(e=>e.type!=='recognize'&&!e.guidedStage);
 const asked=all.filter(e=>promptCard(e.prompt).ask.startsWith('How do you say'));
 const latin=asked.filter(e=>e.answers.some(a=>!/\p{Script=Han}/u.test(a)));
 const from=latin.length?latin:asked.length?asked:all;
 return from.length?from[turn%from.length]:undefined;
}
const NAMES:Record<string,[string,string]>={小明:['xiǎo míng','Xiaoming'],小红:['xiǎo hóng','Xiaohong']};
const lexicons=new WeakMap<Pack,Map<string,Unit>>();
/** Every written form the course can gloss, words ahead of patterns. */
function lexicon(pack:Pack){
 let map=lexicons.get(pack);if(map)return map;
 map=new Map();lexicons.set(pack,map);
 for(const words of [true,false])for(const u of pack.units)if(WORDS.includes(u.kind)===words&&u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&!map.has(u.form))map.set(u.form,u);
 return map;
}
/** A sentence cut into course words, longest first; nothing if a piece is unknown. */
function tokens(pack:Pack,zh:string,fixed:string):Token[]|undefined{
 const chars=han(zh),out:Token[]=[],known=lexicon(pack);
 for(let at=0;at<chars.length;){
  let size=Math.min(6,chars.length-at),found:Token|undefined;
  for(;size>0&&!found;size--){
   const form=chars.slice(at,at+size).join(''),unit=known.get(form),name=NAMES[form];
   if(name)found={form,pinyin:name[0],gloss:name[1],fixed:false};
   else if(unit)found={form,pinyin:unit.transliteration!,gloss:unit.gloss,fixed:Array.from(form).every(c=>fixed.includes(c))};
  }
  if(!found)return undefined;
  out.push(found);at+=Array.from(found.form).length;
 }
 return out;
}
/** What a task asks to be said, without the instruction around it. */
function englishOf(prompt:string){
 const quoted=prompt.match(/“([^”]+)”/u);if(quoted)return quoted[1];
 const plain=prompt.replace(/\s*Write in Hanzi using .+$/u,'').trim();
 /* "Which sentence…?" asks about the task; "Which item…?" is itself the thing to say */
 return /^(Which (sentence|word|character|version|tone)|Ask|Say|Answer|Write|Choose|Complete|Translate|Make|Use|Add)\b/u.test(plain)?undefined:plain;
}
/** Sentences showing one pattern, the ones made of words already met first. */
function sentences(pack:Pack,id:string,shape:string,met:ReadonlySet<string>){
 const fixed=han(shape).join(''),seen=new Set<string>();
 return practice(pack,id).filter(e=>e.type!=='recognize'&&!e.guidedStage&&!/probe|coaching|r49/u.test(e.id)).flatMap(exercise=>{
  const zh=exercise.answers[0],english=englishOf(exercise.prompt),parts=tokens(pack,zh,fixed);
  if(!english||!parts||seen.has(zh))return [];
  seen.add(zh);
  const unmet=parts.filter(t=>!t.fixed&&!met.has(t.form)&&!NAMES[t.form]).length;
  return [{sentence:{zh,english,tokens:parts},exercise,unmet}];
 }).sort((a,b)=>a.unmet-b.unmet);
}
/** One course sentence built around the word, made only of words the learner has met. */
function contextLine(pack:Pack,id:string,met:ReadonlySet<string>){
 const form=wordOf(pack,id)?.form;if(!form)return undefined;
 const lines=practice(pack,id).filter(e=>e.type==='recall'&&!e.guidedStage&&e.answers[0]===form).flatMap(e=>{
  const [cloze='',...rest]=e.prompt.split('\n'),english=rest.find(l=>l.startsWith('Sentence meaning: '));
  if(!cloze.includes('___')||!english)return [];
  const zh=cloze.replace('___',form),parts=tokens(pack,zh,'');
  if(!parts||parts.some(t=>!met.has(t.form)&&!NAMES[t.form]))return [];
  return [{zh,english:english.slice('Sentence meaning: '.length).trim()}];
 });
 return lines[0];
}
/** The same list, never already in the right order. */
function shuffled<T>(items:T[],seed:number){
 const out=items.map((v,i)=>({v,k:(i*7+seed*3)%items.length*items.length+i})).sort((a,b)=>a.k-b.k).map(x=>x.v);
 return out.length>1&&out.every((v,i)=>v===items[i])?turned(out,1):out;
}
/** Characters to tap: the answer's own, mixed with a few that do not belong. */
function tiles(answer:string,others:readonly string[],seed:number){
 const own=han(answer),extra=[...new Set(others.flatMap(han))].filter(c=>!own.includes(c)).slice(0,Math.max(2,6-own.length));
 const all=[...own,...extra];
 return all.map((c,i)=>({c,k:(i*7+seed*3)%all.length*all.length+i})).sort((a,b)=>a.k-b.k).map(x=>x.c);
}

/** The syllables of a pinyin reading, without tone marks or tone numbers: 'nǐ hǎo' → ['ni','hao']. */
export function bareSyllables(pinyin:string){return pinyin.normalize('NFD').replace(/[\u0300-\u036f]/gu,'').replace(/[1-5]/gu,'').toLowerCase().split(/\s+/u).filter(Boolean)}
/** Taught words that share a syllable with this word but read it in another tone. The fairest
 * wrong answers to hear: the sound is nearly the same and only the tone decides. */
export function toneContrasts(word:Word,from:readonly Word[]){
 const mine=new Set(bareSyllables(word.pinyin));
 return from.filter(w=>w.form!==word.form&&w.pinyin!==word.pinyin&&bareSyllables(w.pinyin).some(x=>mine.has(x)));
}
export const lessons=(pack:Pack)=>(pack.learningContent?.curriculum??[]).flatMap(m=>m.lessons);
/** How many words one lesson brings back at most, and at least once there are some. */
export const REVIEW_MOST=8;
export const REVIEW_LEAST=3;
/** When a word wants seeing again: as soon as recognising it or writing it starts to fade.
 * The runtime keeps the two memories apart; writing a word later than it was last
 * recognised stands for both. A word only ever seen with help waits a day. */
function dueTime(skill:LearnerState[string]){
 const all=Object.entries(skill.knowledge??{}).flatMap(([channel,c])=>c&&c.memory.lastReviewAt!==null?[{channel,memory:c.memory,at:c.memory.lastReviewAt}]:[]);
 if(!all.length)return skill.lastAt+DAY;
 const newest=all.reduce((a,b)=>b.at>a.at?b:a);
 return newest.channel!=='recognition'&&newest.channel!=='unknown'?dueAt(newest.memory):Math.min(...all.map(x=>dueAt(x.memory)));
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

/** The script for a lesson, or nothing if the course cannot stage it yet.
 * `hard` trades tapping and choosing for writing from memory. `brief` is for a learner
 * who has left the last two lessons unfinished: fewer checks and reviews, no scene or
 * context step, so the lesson is something they can finish. */
export function lessonScript(pack:Pack,lessonId:string,state:LearnerState,first:boolean,read:ReadonlySet<string>=new Set(),now=Date.now(),hard=false,brief=false):LessonScript|undefined{
 if(!/^(cmn|zh)(-|$)/i.test(pack.targetLanguage))return undefined;
 const lesson=lessons(pack).find(l=>l.id===lessonId);if(!lesson)return undefined;
 /* every word of the course, to offer wrong answers from */
 const known=lessons(pack).flatMap(l=>l.competencyIds).filter(id=>tried(state,id)&&!lesson.competencyIds.includes(id));
 const met=new Set([...known,...lesson.competencyIds].flatMap(id=>wordOf(pack,id)?.form??[]));
 /* the words a learner has met by this lesson, for the links shown on each new word */
 const unitOf=new Map(pack.competencies.map(c=>[c.id,c.unitId]));
 const metUnits=new Set(lessons(pack).slice(0,lessons(pack).indexOf(lesson)+1).flatMap(l=>l.competencyIds).map(id=>unitOf.get(id)!));
 const words:Word[]=[],patterns:{gloss:string;shape:string;lines:ReturnType<typeof sentences>}[]=[],checks:Exercise[]=[],marks:Word[]=[];
 for(const id of lesson.competencyIds){
  const word=wordOf(pack,id);
  if(word&&meaningCheck(pack,id)&&written(pack,id)){words.push(word);continue}
  const unit=pack.units.find(u=>u.id===pack.competencies.find(c=>c.id===id)?.unitId);
  const lines=unit?.kind==='construction'?sentences(pack,id,unit.form,met):[];
  if(unit&&lines.length){patterns.push({gloss:unit.gloss,shape:unit.form,lines});continue}
  /* a reading, a character or a sound: taught by its own checked questions */
  if(unit&&(unit.kind==='text'||unit.kind==='grapheme'||unit.kind==='prosody')){
   /* reading questions carry a story id, which the practice index leaves out */
   const tasks=pack.exercises.filter(e=>e.partition==='practice'&&e.competencyIds.includes(id)&&e.type==='recognize'&&!!e.choices&&!e.guidedStage);
   if(!tasks.length)return undefined;
   checks.push(...tasks);
   if(unit.kind==='grapheme'&&unit.transliteration)marks.push({form:unit.form,pinyin:unit.transliteration,gloss:unit.gloss,competencyId:id,characters:han(unit.form).flatMap(c=>{const x=charOf(c);return x?[x]:[]})});
   continue;
  }
  return undefined;
 }
 /* a grammar-only lesson has a pattern and no new word: it is staged from its sentences */
 if(!words.length&&!patterns.length&&!checks.length)return undefined;
 words.forEach(word=>{word.links=wordLinks(pack,unitOf.get(word.competencyId)!,metUnits)});
 const pool=[...words,...known.flatMap(id=>wordOf(pack,id)??[])];
 const taught=lessons(pack).slice(0,lessons(pack).indexOf(lesson)+1).flatMap(l=>l.competencyIds).flatMap(id=>wordOf(pack,id)??[]);
 const spare=[...pool,...lessons(pack).flatMap(l=>l.competencyIds).slice(0,12).flatMap(id=>wordOf(pack,id)??[])];
 const others=(word:Word)=>[...new Map(spare.filter(w=>w.gloss!==word.gloss&&w.form!==word.form).map(w=>[w.form,w])).values()];
 const choiceTiles=(word:Word,i:number)=>tiles(word.form,turned(others(word),i).map(w=>w.form),i+1);
 /* a word's shape is explained, never drawn: the origin card says why it looks as it does */
 const explained=(word:Word)=>word.characters.some(c=>c.look);
 const steps:Step[]=[];
 if(first)steps.push({kind:'sounds'},{kind:'ear'},{kind:'writing'});
 /* characters without a word of their own are met, and their origin is shown */
 marks.forEach(word=>{steps.push({kind:'meet',word});if(explained(word))steps.push({kind:'origin',word})});
 /* what is fading comes back first; a short warm-up stands in when nothing is */
 /* words met before that are not yet written from memory come back first, then what is due */
 const open=known.filter(id=>wordOf(pack,id)&&meaningCheck(pack,id)&&!courseDemonstrated(pack,state,id)).sort((a,b)=>(state[a].lastAt??0)-(state[b].lastAt??0)).slice(0,REVIEW_LEAST);
 /* a lesson that brings new words keeps its review short, so the new words get the room */
 const reviewCap=brief?Math.min(2,words.length?REVIEW_LEAST:REVIEW_MOST):words.length?REVIEW_LEAST:REVIEW_MOST;
 const due=dueForReview(pack,state,[...lesson.competencyIds,...open],now).slice(0,Math.max(0,reviewCap-open.length));
 const recent=known.filter(id=>!open.includes(id)&&!due.includes(id)&&wordOf(pack,id)&&meaningCheck(pack,id)).sort((a,b)=>(state[a].lastAt??0)-(state[b].lastAt??0));
 [...open,...due,...recent.slice(0,Math.max(0,REVIEW_LEAST-open.length-due.length))].forEach((id,i)=>{
  const word=wordOf(pack,id)!,recall=written(pack,id,state[id].attempts);
  /* review writes from memory whenever the course has a written task: recognition alone does not prove the word */
  const produce=!!recall;
  if(!produce)steps.push({kind:'read',word,exercise:meaningCheck(pack,id)!,review:true});
  else steps.push({kind:hard&&i%3===2?'dictation':'write',word,exercise:recall!,tiles:choiceTiles(word,i),typed:true,review:true});
 });
 /* every new word is met first; hearing and choosing come after, so no word is asked twice in a row */
 words.forEach(word=>steps.push({kind:'meet',word}));
 /* at most two origin cards a lesson. The first word's comes before any hearing, so no word is heard straight after its own card */
 words.slice(0,1).filter(w=>w.characters.length).forEach(word=>steps.push({kind:'origin',word}));
 words.forEach((word,i)=>{if(i>0)steps.push({kind:'listen',word,options:pick(word,[...new Map([...toneContrasts(word,taught),...turned(words.filter(w=>w!==word),i-1),...others(word)].map(w=>[w.form,w] as const)).values()],i)})});
 words.slice(1).filter(explained).slice(0,1).forEach(word=>steps.push({kind:'origin',word}));
 /* the words are written from memory before any other step asks about them; pairing them is dropped, as writing covers it */
 const wroteNow=words.slice(0,hard?8:4);
 wroteNow.forEach((word,i)=>steps.push({kind:i%3===1?'dictation':'write',word,exercise:written(pack,word.competencyId)!,tiles:choiceTiles(word,i),typed:hard}));
 patterns.forEach((p,n)=>{
  const line=(i:number)=>p.lines[Math.min(i,p.lines.length-1)];
  const wordTiles=(at:number,answer:readonly string[])=>shuffled([...answer,...words.map(w=>w.form).filter(f=>!answer.includes(f)).slice(0,2)],at+n+1);
  steps.push({kind:'pattern',gloss:p.gloss,shape:p.shape,examples:[p.lines[0],...p.lines.slice(3,4)].map(x=>x.sentence)});
  const build=line(1);
  /* a pattern with two sentences is shown and built; with three it also gets a gap */
  if(p.lines.length>1)steps.push({kind:'build',sentence:build.sentence,exercise:build.exercise,tiles:wordTiles(1,build.sentence.tokens.map(t=>t.form)),typed:false});
  if(p.lines.length>2){const gap=line(2),found=gap.sentence.tokens.findIndex(t=>t.fixed),at=found<0?gap.sentence.tokens.length-1:found,missing=gap.sentence.tokens[at].form;
  steps.push({kind:'gap',sentence:gap.sentence,at,exercise:gap.exercise,tiles:wordTiles(2,[missing]),typed:hard});}
  if(hard&&p.lines.length>2){const own=line(p.lines.length>2?2:0);steps.push({kind:'build',sentence:own.sentence,exercise:own.exercise,tiles:wordTiles(3,own.sentence.tokens.map(t=>t.form)),typed:true})}
 });
 /* a word already written in this lesson is not asked for its meaning again */
 words.filter(word=>!wroteNow.includes(word)).forEach(word=>steps.push({kind:'read',word,exercise:firstCheck(pack,word.competencyId)!,review:false}));
 /* the words in whole sentences, where the course has one that uses only words already met */
 /* the course words taught up to this lesson, in course order: a sentence may use only these */
 const taughtBefore=new Set(lessons(pack).slice(0,lessons(pack).indexOf(lesson)+1).flatMap(l=>l.competencyIds).flatMap(id=>wordOf(pack,id)?.form??[]));
 const context=words.flatMap(word=>{const line=contextLine(pack,word.competencyId,taughtBefore);return line?[{word:word.form,...line}]:[]}).slice(0,4);
 if(context.length&&!brief)steps.push({kind:'context',lines:context});
 const scene=scenes[lessonId];if(scene&&!brief)steps.push({kind:'scene',scene,typed:hard});
 if(/^tone-/u.test(lesson.id))steps.push({kind:'tones',tone:lessons(pack).indexOf(lesson)%4});
 checks.slice(0,brief?3:6).forEach(exercise=>steps.push({kind:'check',exercise}));
 /* readings are not part of a lesson: they open from the Reading page, once their words are met */
 return {lessonId,title:lesson.title,words,steps};
}
