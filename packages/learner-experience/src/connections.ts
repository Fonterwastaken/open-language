/** What a character is linked to inside the course, and whether an authored
 * explanation says anything the screen does not already show. Read-only:
 * nothing here schedules, scores or records. */
import type {Pack,Unit} from '../../language-ir/src/index.js';
import {characterFamily} from './character-families.js';

const HAN=/^\p{Script=Han}$/u;
const WORD_KINDS=['lexeme','function','morpheme'];

export const hanCharacters=(form:string)=>[...new Set(Array.from(form).filter(c=>HAN.test(c)))];

export type LinkedWord={form:string;pinyin:string;gloss:string;met:boolean};
export type Connections={char:string;pinyin:string;gloss:string;words:LinkedWord[];parts:string[];similar:string[];total:number};

/** The reading of one character: its own entry, otherwise its syllable in a
 * word that has one syllable per character. */
function reading(pack:Pack,char:string){
 const own=pack.units.find(u=>u.form===char&&WORD_KINDS.includes(u.kind))??pack.units.find(u=>u.form===char&&u.kind==='grapheme');
 if(own?.transliteration)return {pinyin:own.transliteration,gloss:own.gloss};
 for(const u of pack.units){
  if(!WORD_KINDS.includes(u.kind)||!u.transliteration||!u.form.includes(char))continue;
  const chars=Array.from(u.form),syllables=u.transliteration.trim().split(/[\s'’]+/u);
  if(chars.length===syllables.length)return {pinyin:syllables[chars.indexOf(char)],gloss:own?.gloss??''};
 }
 return {pinyin:'',gloss:own?.gloss??''};
}

/** Course words containing the character, the ones already met first. */
export function connections(pack:Pack,char:string,met:ReadonlySet<string>=new Set(),limit=6):Connections{
 const seen=new Set<string>([char]);
 const words=pack.units.filter(u=>WORD_KINDS.includes(u.kind)&&u.form.includes(char)&&!seen.has(u.form)&&!!seen.add(u.form))
  .sort((a:Unit,b:Unit)=>Number(met.has(b.id))-Number(met.has(a.id))||Array.from(a.form).length-Array.from(b.form).length);
 const grapheme=pack.units.find(u=>u.form===char&&u.kind==='grapheme');
 const parts=grapheme?.linguisticFeatures?.components;
 return {char,...reading(pack,char),
  words:words.slice(0,Math.max(0,limit)).map(u=>({form:u.form,pinyin:u.transliteration??'',gloss:u.gloss,met:met.has(u.id)})),
  parts:Array.isArray(parts)?parts.map(String):[],
  similar:(characterFamily(pack,char)?.members??[]).map(m=>m.form).filter(f=>f!==char&&!(Array.isArray(parts)&&parts.includes(f))),
  total:words.length};
}

/** False for explanations that only restate the form, reading and meaning
 * already on screen, or that are a generic "compare your answer" line. */
export function explanationAddsInfo(explanation:string,shown:readonly (string|undefined)[]){
 if(/^\s*compare\b.*\b(your own|your answer|with yours)\b/i.test(explanation))return false;
 if(/^\s*written \S+ uses tone \d/i.test(explanation))return false;
 let rest=explanation.toLocaleLowerCase('en');
 const known=shown.flatMap(s=>s?[s,...s.split(/[;,/]/u)]:[]).map(s=>s.replace(/\(.*?\)/g,'').trim().toLocaleLowerCase('en')).filter(Boolean).sort((a,b)=>b.length-a.length);
 for(const k of known)rest=rest.split(k).join(' ');
 rest=rest.replace(/\b(means|is|the|a|an|word|phrase|character)\b/g,' ').replace(/[^\p{L}]/gu,'');
 return rest.length>2;
}

/** A character of this word that the learner already met inside another word. */
export function knownLink(pack:Pack,form:string,met:ReadonlySet<string>){
 for(const char of hanCharacters(form)){
  const word=pack.units.find(u=>met.has(u.id)&&WORD_KINDS.includes(u.kind)&&u.form!==form&&u.form.includes(char));
  if(word)return {char,form:word.form};
 }
 return undefined;
}

/** Two answers that differ in one character, where those two share a shape. */
export function lookalike(pack:Pack,given:string,expected:string){
 const a=Array.from(given.trim()),b=Array.from(expected.trim());
 if(a.length!==b.length)return undefined;
 const at=a.flatMap((c,i)=>c===b[i]?[]:[i]);
 if(at.length!==1)return undefined;
 const x=a[at[0]],y=b[at[0]];
 if(!HAN.test(x)||!HAN.test(y))return undefined;
 const first=connections(pack,x),second=connections(pack,y),shared=first.parts.filter(p=>second.parts.includes(p));
 if(!shared.length&&!first.similar.includes(y)&&!second.similar.includes(x))return undefined;
 return {given:first,expected:second,shared};
}
