/** A word or a sentence taken apart: words, characters, and what each
 * character is made of. Read-only: nothing here schedules or records. */
import type {Pack,Unit} from '../../language-ir/src/index.js';
import {connections} from './connections.js';

export type Role='meaning'|'sound'|'';
export type Origin={p:string;d:string;parts?:readonly (readonly [string,Role])[];t?:string;h?:string};
export type Origins=Readonly<Record<string,Origin>>;
export type Part={char:string;pinyin:string;meaning:string;role:Role;parts:Part[]};
export type CharacterBreakdown={char:string;pinyin:string;meaning:string;parts:Part[];story:string;words:{form:string;pinyin:string;gloss:string;met:boolean}[]};
export type WordBreakdown={form:string;pinyin:string;gloss:string;characters:CharacterBreakdown[]};

const WORDS=['lexeme','function','morpheme'];
const han=(text:string)=>Array.from(text).filter(c=>/\p{Script=Han}/u.test(c));
const units=new WeakMap<Pack,Map<string,Unit>>();
function glossary(pack:Pack){
 let map=units.get(pack);if(map)return map;
 map=new Map();units.set(pack,map);
 for(const words of [true,false])for(const u of pack.units)if(WORDS.includes(u.kind)===words&&u.transliteration&&!map.has(u.form))map.set(u.form,u);
 return map;
}
/** The course words in a sentence, longest first; a lone character stands for itself. */
export function wordsIn(pack:Pack,text:string):string[]{
 const chars=han(text),known=glossary(pack),out:string[]=[];
 for(let at=0;at<chars.length;){
  let size=Math.min(6,chars.length-at);
  while(size>1&&!known.has(chars.slice(at,at+size).join('')))size--;
  out.push(chars.slice(at,at+size).join(''));at+=size;
 }
 return out;
}
function part(origins:Origins,char:string,role:Role,depth:number):Part{
 const o=origins[char];
 return {char,pinyin:o?.p??'',meaning:o?.d??'',role,parts:depth>0?(o?.parts??[]).map(([c,r])=>part(origins,c,r,depth-1)):[]};
}
/** How the source explains the character, in a sentence. */
function story(origins:Origins,o:Origin|undefined){
 if(!o)return '';
 const named=(role:Role)=>o.parts?.find(x=>x[1]===role)?.[0];
 const meaning=named('meaning'),sound=named('sound');
 if(o.t==='pictophonetic'&&meaning&&sound)return `${meaning} points to the meaning (${o.h??origins[meaning]?.d??''}). ${sound}${origins[sound]?.p?` (${origins[sound].p})`:''} hints at the sound.`;
 if(!o.h)return '';
 return o.t==='pictographic'?`It began as a drawing. ${o.h}.`:`${o.h.replace(/\.$/u,'')}.`;
}
export function breakdownWord(pack:Pack,origins:Origins,form:string,met:ReadonlySet<string>=new Set()):WordBreakdown{
 const unit=glossary(pack).get(form),chars=han(form),syllables=unit?.transliteration?.trim().split(/[\s'’]+/u)??[];
 const characters=[...new Set(chars)].map(char=>{
  const o=origins[char],own=glossary(pack).get(char);
  return {char,
   pinyin:(syllables.length===chars.length?syllables[chars.indexOf(char)]:'')||own?.transliteration||o?.p||'',
   meaning:own?.gloss||o?.d||'',
   parts:(o?.parts??[]).map(([c,r])=>part(origins,c,r,1)),
   story:story(origins,o),
   words:connections(pack,char,met,5).words.filter(w=>w.form!==form).slice(0,4)};
 });
 return {form,pinyin:unit?.transliteration??characters.map(c=>c.pinyin).join(' '),gloss:unit?.gloss??'',characters};
}
