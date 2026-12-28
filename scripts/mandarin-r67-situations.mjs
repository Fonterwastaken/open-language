import {coreLexemes} from './mandarin-core-depth.mjs';
const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
export function addSituationalCues(pack,lab,rows,{prefix='r67',version='0.5.11',contrasts=new Map(),includeGreeting=false}={}){
 const core=new Set(coreLexemes(pack)),units=new Map(pack.units.filter(u=>u.kind==='lexeme'&&core.has(u.id)).map(u=>[u.form,u])),skills=new Map(pack.competencies.filter(s=>['recall','writing','production'].includes(s.modality)).map(s=>[s.unitId,s.id]));
 if(includeGreeting&&pack.competencies.some(s=>s.id==='hello.recognition'&&s.unitId==='hello')&&pack.exercises.some(e=>e.partition==='practice'&&!e.choices&&!e.guidedStage&&e.competencyIds.length===1&&e.competencyIds[0]==='hello.recognition'&&e.answers.includes('你好')))skills.set('hello','hello.recognition');
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const seen=new Set(pack.exercises.map(e=>norm(e.prompt))),added=[],skipped=[],targets=new Set();
 for(const [form,...situations] of rows){
  const u=units.get(form),sid=u&&skills.get(u.id);
  if(!u||!sid||!u.transliteration||hidden.has(norm(form))||situations.length!==2||situations.some(s=>!s.trim()||s.length>240||/\p{Script=Han}/u.test(s))||/\p{Script=Han}/u.test(u.gloss)){skipped.push(form);continue}
  for(const [i,situation] of situations.entries()){
   const prompt=situation+'\nRecall the taught Mandarin word or expression for: '+u.gloss+'. Write in Hanzi.';
   const key=norm(prompt);if(seen.has(key))continue;seen.add(key);
   const id=prefix+'.situation.'+u.id+'.'+(i+1);const contrast=contrasts.get(form);const errorPatterns=contrast&&units.has(contrast[0])&&!hidden.has(norm(contrast[0]))?[{id:id+'.contrast',answers:[contrast[0]],feedback:contrast[1]}]:undefined;
   added.push({id,introducedVersion:version,competencyIds:[sid],requiresCompetencies:[sid],type:'recall',prompt,answers:[form],hint:'Citation pinyin: '+u.transliteration,explanation:form+' · '+u.transliteration+' · '+u.gloss,durationSec:20,partition:'practice',contextId:id,provenance:pack.provenance,...(errorPatterns?{errorPatterns}:{})});targets.add(form);
  }
 }
 pack.exercises.push(...added);
 return {tasks:added.length,targets:[...targets],skipped,reviewed:0,limitations:'English situational meaning cues, not Chinese-context production or independent transfer. Unknown replies abstain. No additional explicit lexical dependencies; own competency prerequisites still apply.'};
}
