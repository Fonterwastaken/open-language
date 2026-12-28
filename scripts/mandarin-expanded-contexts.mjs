// Draft authored contextual examples. Only a fully tokenizable source
// with an unambiguous exact target and no reserved text is admitted.
export function addExpandedBankContexts(pack,rows,lab){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const units=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme').map(u=>[u.form,u]));
 const skills=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const existing=new Set(pack.exercises.filter(e=>e.immersiveCue).flatMap(e=>e.competencyIds));
 const forms=[...units.keys()].sort((a,b)=>b.length-a.length||a.localeCompare(b));
 const split=text=>{const out=[];for(let rest of text.match(/\p{Script=Han}+/gu)??[]){while(rest){const w=forms.find(x=>rest.startsWith(x));if(!w)return null;out.push(w);rest=rest.slice(w.length)}}return out};
 const candidates=new Map(),skip={};
 for(const [form,sentence,translation] of rows){
  const u=units.get(form),skill=u&&skills.get(u.id);
  if(!u?.linguisticFeatures?.sourceRevision||!skill||existing.has(skill)||hidden.has(norm(sentence))||hidden.has(norm(form))||sentence.split(form).length!==2){skip[form]='target or reserve';continue}
  const [before,after]=sentence.split(form),whole=split(sentence),left=split(before),right=split(after);
  if(!whole?.includes(form)||!left||!right||[...left,...right].includes(form)){skip[form]='segmentation';continue}
  const deps=[...new Set([skill,...[...left,...right].map(w=>skills.get(units.get(w).id))])];
  if(deps.some(d=>!d)||deps.length<2){skip[form]='dependencies';continue}
  const prompt=before+'___'+after+(translation.endsWith('?')?'？':'。');
  if(prompt.includes(form)){skip[form]='target shown';continue}
  const id='immersion.bank-expanded.'+u.id;
  candidates.set(skill,{id,introducedVersion:'0.5.3',immersiveCue:true,competencyIds:[skill],requiresCompetencies:deps,type:'recall',prompt,answers:[form],hint:'Meaning of the sentence: '+translation,explanation:sentence+' · '+translation+' · '+form+' ('+u.transliteration+')',durationSec:25,partition:'practice',contextId:id,provenance:pack.provenance});
 }
 // Do not change existing prompts, prerequisites or assessments.
 const added=[...candidates.values()];pack.exercises.push(...added);
 console.log('Expanded vocabulary in context:',added.length,'new cues; excluded:',Object.keys(skip).length);
 return {added:added.length,skipped:skip};
}
