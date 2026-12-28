import {readFile} from 'node:fs/promises';
import ts from 'typescript';
import {createHash} from 'node:crypto';
const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const independent=e=>e.partition==='practice'&&!e.guidedStage&&!e.probeFor?.length&&!e.choices&&e.type!=='recognize';
const han=s=>/^\p{Script=Han}+$/u.test(s);
const contextOf=(e,u)=>e.immersiveCue&&e.prompt.includes('___')?norm(e.prompt.split('\n')[0].replace('___',u.form)):e.scenario?norm(e.scenario.partner):e.courseVariant?norm(e.contextId??e.id):null;
export function lexicalInventory(pack,exercises=pack.exercises){
 const skills=new Map(pack.competencies.map(s=>[s.id,s.unitId])),rows=new Map(pack.units.filter(u=>u.kind==='lexeme').map(u=>[u.id,{u,typed:new Set(),hanziOnly:new Set(),contexts:new Set(),formCues:new Set()}]));
 for(const e of exercises){if(!independent(e))continue;for(const id of new Set(e.competencyIds.map(s=>skills.get(s)))){
  const r=rows.get(id);if(!r||!e.answers.some(a=>norm(a)===norm(r.u.form)))continue;
  const cue=norm(e.prompt);r.typed.add(cue);if(e.answers.every(han))r.hanziOnly.add(cue);
  if(e.id.startsWith('r47.lexical-form.')||e.id.startsWith('core.form-recall-v1.')&&e.prompt.includes('Citation pinyin:'))r.formCues.add(cue);
  const c=contextOf(e,r.u);if(c)r.contexts.add(c);
 }}
 return rows;
}
/** Editorial queue derived from the exact compiled course. Do not expose held-out
 * targets or private reserve sentences in CI diagnostics. */
export function lexicalGapQueue(pack,lab){
 const rows=lexicalInventory(pack),hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const queue=[],blocked={protected:0,missingReading:0,gloss:0,nonHan:0};
 for(const r of rows.values()){
  if(r.contexts.size>=2)continue;
  const u=r.u;
  if(hidden.has(norm(u.form))){blocked.protected++;continue}
  if(!u.transliteration){blocked.missingReading++;continue}
  if(!han(u.form)){blocked.nonHan++;continue}
  if(!u.gloss||/\p{Script=Han}/u.test(u.gloss)){blocked.gloss++;continue}
  queue.push({id:u.id,form:u.form,pinyin:u.transliteration,gloss:u.gloss,contexts:r.contexts.size,needed:2-r.contexts.size});
 }
 queue.sort((a,b)=>a.needed-b.needed||a.id.localeCompare(b.id,'en'));
 return {schemaVersion:1,version:pack.version,cohort:rows.size,complete:[...rows.values()].filter(r=>r.contexts.size>=2).length,eligible:queue.length,blocked,queue};
}
function totals(rows){const r=[...rows.values()],n=(key,min)=>r.filter(x=>x[key].size>=min).length;return {cohort:r.length,typed1:n('typed',1),typed2:n('typed',2),hanziOnly:n('hanziOnly',1),context1:n('contexts',1),context2:n('contexts',2),formCues:n('formCues',1)}}
export function addFullLexicalDepth(pack,lab,{authored=[],contextRows=[],reserve=[],newRows=[],applicationRows=[],version='0.5.7',prefix='r47',onlyNew=false,minTokens=3,minDeps=3}={}){
 const rows=lexicalInventory(pack),before=totals(rows);
 const skillByUnit=new Map();for(const s of pack.competencies)if(!skillByUnit.has(s.unitId)&&['recall','recognition','writing','production'].includes(s.modality))skillByUnit.set(s.unitId,s.id);
 const words=new Map();for(const u of pack.units)if(u.kind!=='grapheme'&&u.transliteration&&han(u.form)&&skillByUnit.has(u.id)&&!words.has(u.form))words.set(u.form,u);
 const starts=new Map();for(const w of [...words.keys()].sort((a,b)=>b.length-a.length||a.localeCompare(b))){const bucket=starts.get(w[0])??[];bucket.push(w);starts.set(w[0],bucket)}
 const split=text=>{const out=[];for(let rest of text.match(/\p{Script=Han}+/gu)??[]){while(rest){const w=(starts.get(rest[0])??[]).find(w=>rest.startsWith(w));if(!w)return null;out.push(w);rest=rest.slice(w.length)}}return out};
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const reservedSentences=new Set(reserve.map(r=>norm(r[1]))),sources=new Map(),skip={};
 const note=k=>skip[k]=(skip[k]??0)+1;
 const add=(text,meaning,kind)=>{if(typeof text!=='string'||typeof meaning!=='string'||!/^\p{Script=Han}/u.test(text)||!/^[\p{Script=Han}\p{P}\s]+$/u.test(text)||/\p{Script=Han}/u.test(meaning)||!meaning.trim()||text.length>90||meaning.length>240)return;const key=norm(text);if(hidden.has(key)||reservedSentences.has(key))return;if(!sources.has(key))sources.set(key,{text,meaning,kind})};
 if(!onlyNew){
 for(const [text,meaning] of authored)add(text,meaning,'existing-authored');
 for(const [,text,meaning] of contextRows)add(text,meaning,'existing-context');
 for(const s of pack.learningContent.stories??[])for(const l of s.lines)add(l.text,l.translation,'story');
 for(const e of pack.exercises){if(e.partition!=='practice'||e.guidedStage||e.probeFor?.length)continue;add(e.scenario?.partner,e.scenario?.partnerMeaning,'dialogue');add(e.scenario?.reaction,e.scenario?.reactionMeaning,'dialogue');if(e.immersiveCue&&e.answers.length===1){const full=e.prompt.split('\n')[0].replace('___',e.answers[0]);const translated=e.explanation.split(' · ');if(norm(translated[0]??'')===norm(full)&&translated.length>=3)add(translated[0],translated[1],'existing-exercise')}}
 for(const [text,meaning] of applicationRows)add(text,meaning,'existing-application');
 }
 for(const [text,meaning] of newRows)add(text,meaning,prefix+'-draft');
 const candidates=new Map();
 for(const {text,meaning,kind} of sources.values()){
  const full=split(text);if(!full||full.length<minTokens||full.length>15){note('segmentation');continue}
  for(const form of new Set(full)){
   const u=words.get(form),r=rows.get(u.id),sid=skillByUnit.get(u.id);
   if(!r||r.contexts.size>=2||r.contexts.has(norm(text))||hidden.has(norm(form))||text.split(form).length!==2||/\p{Script=Han}/u.test(u.gloss))continue;
   const [left,right]=text.split(form),a=split(left),b=split(right);if(!a||!b||[...a,...b].includes(form))continue;
   const deps=[...new Set([sid,...[...a,...b].map(w=>skillByUnit.get(words.get(w).id))])];if(deps.length<minDeps)continue;
   const prompt=left+'___'+right+'\nSentence meaning: '+meaning+'\nTarget word: '+u.gloss+'. Write in Hanzi.';
   if(prompt.includes(form))continue;
   const list=candidates.get(u.id)??[];list.push({text,meaning,kind,prompt,deps,score:deps.length+text.length*.01});candidates.set(u.id,list);
  }
 }
 const additions=[],counts={context:0,form:0},sourceCounts={};
 for(const [id,r] of rows){
  const u=r.u,sid=skillByUnit.get(id);if(!sid||!u.transliteration||hidden.has(norm(u.form)))continue;
  for(const c of (candidates.get(id)??[]).sort((a,b)=>a.score-b.score||a.text.localeCompare(b.text))){
   if(r.contexts.size>=2)break;const key=norm(c.text);if(r.contexts.has(key)||r.typed.has(norm(c.prompt)))continue;
   const eid=prefix+'.lexical-context.'+id+'.'+createHash('sha256').update(key).digest('hex').slice(0,16);
   additions.push({id:eid,introducedVersion:version,immersiveCue:true,competencyIds:[sid],requiresCompetencies:c.deps,type:'recall',prompt:c.prompt,answers:[u.form],hint:'Citation pinyin: '+u.transliteration,explanation:c.text+' · '+c.meaning+' · '+u.form+' ('+u.transliteration+')',durationSec:25,partition:'practice',contextId:eid,provenance:pack.provenance});
   r.contexts.add(key);r.typed.add(norm(c.prompt));r.hanziOnly.add(norm(c.prompt));counts.context++;sourceCounts[c.kind]=(sourceCounts[c.kind]??0)+1;
  }
  // An explicit spelling retrieval cue, NOT a new semantic context. Never
  // fabricate a sentence just to make a coverage counter reach 100%.
  if(!onlyNew&&(r.hanziOnly.size===0||r.typed.size<2)&&!/\p{Script=Han}/u.test(u.gloss)){
   const prompt='Write the taught Chinese characters from this reading and meaning: '+u.transliteration+' — '+u.gloss+'.';
   if(!r.typed.has(norm(prompt))){
    const eid='r47.lexical-form.'+id;
    additions.push({id:eid,introducedVersion:version,competencyIds:[sid],requiresCompetencies:[sid],type:'recall',prompt,answers:[u.form],hint:'Recall the written form; use the reference if you cannot retrieve it.',explanation:u.form+' · '+u.transliteration+' · '+u.gloss,durationSec:20,partition:'practice',contextId:eid,provenance:u.provenance??pack.provenance});
    r.typed.add(norm(prompt));r.hanziOnly.add(norm(prompt));r.formCues.add(norm(prompt));counts.form++;
   }
  }
 }
 pack.exercises.push(...additions);
 const after=totals(lexicalInventory(pack));
 return {schemaVersion:1,version,scope:'All lexemes including grammar support; source 2000 + 69 support',before,after,added:counts,sourceCounts,sources:sources.size,skip,gaps:[...lexicalInventory(pack).values()].filter(r=>r.contexts.size<2||r.hanziOnly.size===0).map(r=>({id:r.u.id,form:r.u.form,contexts:r.contexts.size,hanziOnly:r.hanziOnly.size})),reviewed:0,limitations:'Authored draft training opportunities; spelling cues supply citation pinyin and meaning. Context count is not spontaneous production, listening, independent assessment, or real learner mastery.'};
}

/** Data-only repository modules have type-only imports. The build evaluates
 * the same authored exported graphs/stories that the runtime renders. */
export async function collectApplicationContexts(){
 const names=[['domain-dialogues','domainDialogues'],['extended-dialogues','extendedDialogues'],['r47-dialogues','r47Dialogues'],['r47-foundations','foundationDialogues'],['domain-reading','domainPassages'],['immersive-reading','immersivePassages']],rows=[];
 for(const [file,key] of names){
  const source=await readFile(new URL('../packages/learner-experience/src/'+file+'.ts',import.meta.url),'utf8');
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  if(/^\s*import\s/m.test(js))throw Error('Application context must be a data-only module: '+file);
  const items=(await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64')))[key];
  if(!Array.isArray(items))throw Error('Missing application context: '+key);
  for(const item of items)if(item.turns){for(const t of item.turns){rows.push([t.partner,t.meaning]);for(const r of t.replies)if(r.forms[0])rows.push([r.forms[0],r.meaning])}}else for(const [text,,meaning] of item.lines)rows.push([text,meaning]);
 }
 return rows;
}
