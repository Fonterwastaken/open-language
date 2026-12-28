// Selected, existing authored training sentences; no new model-generated distractors.
// A plausible alternative outside the authored answer set remains unverified.
export function addBankContexts(pack,rows,lab){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const units=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme').map(u=>[u.form,u]));
 const skills=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const lexicon=[...units.keys()].sort((a,b)=>b.length-a.length);
 function split(text){const tokens=[];for(let rest of text.match(/[\p{Script=Han}]+/gu)??[]){while(rest){const w=lexicon.find(x=>rest.startsWith(x));if(!w)return null;tokens.push(w);rest=rest.slice(w.length)}}return tokens}
 const teaching=new Map(pack.exercises.filter(e=>e.partition==='practice'&&!e.guidedStage&&e.type==='construct').map(e=>[norm(e.answers[0]),e]));
 const skipped=[],added=[];for(const [form,sentence,translation] of rows){
  const u=units.get(form),skill=u&&skills.get(u.id),source=teaching.get(norm(sentence));
  if(!u?.linguisticFeatures?.sourceRevision||!skill||!source||hidden.has(norm(sentence))||hidden.has(norm(form))||sentence.split(form).length!==2)throw Error('Invalid curated context '+form);
  const [before,after]=sentence.split(form),whole=split(sentence),left=split(before),right=split(after);
  if(!whole?.includes(form)||!left||!right){skipped.push(form);continue}
  const prompt=before+'___'+after+(translation.endsWith('?')?'？':'。');
  const id='immersion.bank.'+u.id;
  const deps=[...new Set([skill,...source.competencyIds,...[...left,...right].map(w=>skills.get(units.get(w).id))])];
  if(deps.some(d=>!d)||deps.length<2||prompt.includes(form))throw Error('Invalid contextual prerequisites '+form);
  const e={id,introducedVersion:'0.5.2',immersiveCue:true,competencyIds:[skill],requiresCompetencies:deps,type:'recall',prompt,answers:[form],hint:translation,explanation:sentence+' · '+translation+' · '+form+' ('+u.transliteration+')',durationSec:25,partition:'practice',contextId:id,provenance:pack.provenance};
  added.push(e);
 }
 if(new Set(added.map(e=>e.id)).size!==added.length||added.length<20)throw Error('Curated context coverage too low');
 pack.exercises.push(...added);console.log('Vocabulary in context:',added.length,'new cues; skipped ambiguous segmentation:',skipped.join(', '));return {added:added.length,skipped};
}
