/** What travels with an account besides the answer history: settings, word
 * checks and what has already been explained. Used by the app and the server,
 * so anything else is dropped on both sides. */
import type {Pack} from '../../language-ir/src/index.js';
import {preferences,type Preferences} from './index.js';
import {readChecks,MAX_CHECKS,type VocabCheck,type SizeEstimate} from './vocabulary.js';

export type DeviceState={prefs?:{at:number;value:Preferences};checks:VocabCheck[];size?:SizeEstimate;intro:boolean;grammar:Record<string,string>};

const DAY=86_400_000,MAX_NOTES=500;
const time=(at:unknown,now:number)=>Number.isSafeInteger(at)&&(at as number)>=0&&(at as number)<=now+DAY;
export function readDeviceState(raw:unknown,pack:Pack,now=Date.now()):DeviceState{
 const r=(raw&&typeof raw==='object'?raw:{}) as Record<string,any>;
 const size=r.size as SizeEstimate|undefined;
 const sized=!!size&&time(size.at,now)&&[size.estimate,size.total,size.asked,size.correct].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1_000_000);
 const notes=r.grammar&&typeof r.grammar==='object'?Object.entries(r.grammar as Record<string,unknown>):[];
 return {
  ...(r.prefs&&time(r.prefs.at,now)?{prefs:{at:r.prefs.at,value:preferences(r.prefs.value)}}:{}),
  checks:readChecks(r.checks,pack,now),
  ...(sized?{size:{at:size!.at,estimate:size!.estimate,total:size!.total,asked:size!.asked,correct:size!.correct}}:{}),
  intro:r.intro===true,
  grammar:Object.fromEntries(notes.filter((n):n is [string,string]=>n[0].length<=80&&typeof n[1]==='string'&&n[1].length<=120).slice(0,MAX_NOTES)),
 };
}
/** Newest settings win; everything learned is kept from both sides. */
export function mergeDeviceState(stored:DeviceState,incoming:DeviceState):DeviceState{
 const newer=<T extends {at:number}>(a:T|undefined,b:T|undefined)=>!a?b:!b?a:b.at>a.at?b:a;
 const prefs=newer(stored.prefs,incoming.prefs),size=newer(stored.size,incoming.size);
 const checks=[...new Map([...stored.checks,...incoming.checks].map(c=>[c.unitId+'|'+c.at,c])).values()].sort((a,b)=>a.at-b.at).slice(-MAX_CHECKS);
 return {...(prefs?{prefs}:{}),checks,...(size?{size}:{}),intro:stored.intro||incoming.intro,grammar:{...incoming.grammar,...stored.grammar}};
}
