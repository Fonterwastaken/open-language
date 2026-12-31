/** How firmly each course word is held, from the learner's own record.
 * Five levels, and none of them is reached by one response: a word is learned only
 * once it is written unaided on a later day (see courseDemonstrated), and it is
 * holding only while its memory still predicts recall. Descriptive, not a grade. */
import type {Pack} from '../../language-ir/src/index.js';
import {retrievability,type LearnerState} from '../../learning-runtime/src/index.js';
import {courseDemonstrated} from './curriculum.js';

export type Strength=0|1|2|3|4;
/** The levels, in the order they are shown. */
export const STRENGTH_LEVELS:readonly {level:Strength;label:string;note:string}[]=[
 {level:0,label:'Not met',note:'No word in the course yet'},
 {level:1,label:'Met',note:'Seen or tried, not yet written unaided on a later day'},
 {level:2,label:'Learned, fading',note:'Written unaided on a later day; memory is weakening'},
 {level:3,label:'Learned',note:'Written unaided on a later day; still recalled today'},
 {level:4,label:'Durable',note:'Learned, and recalled again after long gaps'},
];

/** Memories of every channel the word is tested in. */
const memories=(state:LearnerState,id:string)=>Object.values(state[id]?.knowledge??{}).flatMap(c=>c?[c.memory]:[]);

export function strengthOf(pack:Pack,state:LearnerState,id:string,now=Date.now()):Strength{
 if(!((state[id]?.attempts??0)>0))return 0;
 if(!courseDemonstrated(pack,state,id))return 1;
 const ms=memories(state,id),recall=Math.max(0,...ms.map(m=>retrievability(m,now)));
 if(recall<.5)return 2;
 const longest=Math.max(0,...ms.map(m=>m.halfLifeDays));
 return longest>=7?4:3;
}

export type StrengthChapter={title:string;levels:Strength[];learned:number;share:number};
export type StrengthView={chapters:StrengthChapter[];total:number;learned:number;durable:number;counts:number[]};

/** Every chapter of the course with one level per word, and the learned share of each. */
export function strengthView(pack:Pack,state:LearnerState,now=Date.now()):StrengthView{
 const chapters=(pack.learningContent?.curriculum??[]).map(m=>{
  const ids=[...new Set(m.lessons.flatMap(l=>l.competencyIds))];
  const levels=ids.map(id=>strengthOf(pack,state,id,now));
  const learned=levels.filter(l=>l>=3).length;
  return {title:m.title,levels,learned,share:levels.length?learned/levels.length:0};
 });
 const all=chapters.flatMap(c=>c.levels);
 const counts=[0,1,2,3,4].map(l=>all.filter(x=>x===l).length);
 return {chapters,total:all.length,learned:all.filter(l=>l>=3).length,durable:counts[4],counts};
}
