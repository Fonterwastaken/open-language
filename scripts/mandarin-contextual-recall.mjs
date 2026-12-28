// Recall a previously introduced word in a Mandarin context. The English
// gloss is optional help, not part of the unassisted cue.
export function addContextualRecall(pack,rows,lab){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const words=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme').map(u=>[u.form,u]));
 const skillByUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const ordered=[...words.keys()].sort((a,b)=>b.length-a.length);
 const seen=new Set(),out=[];
 for(const [form,prompt,gloss] of rows){
  const u=words.get(form),skill=u&&skillByUnit.get(u.id);
  if(!skill||seen.has(form)||!prompt.includes('___')||prompt.includes(form)||hidden.has(norm(form)))throw Error('Invalid contextual target '+form);
  seen.add(form);const deps=new Set([skill]);
  for(let rest of prompt.match(/[\p{Script=Han}]+/gu)??[]){while(rest){const w=ordered.find(w=>rest.startsWith(w));if(!w)throw Error('Unknown contextual cue token '+rest);deps.add(skillByUnit.get(words.get(w).id));rest=rest.slice(w.length)}}
  const base=pack.exercises.find(e=>e.type==='recall'&&!e.guidedStage&&e.partition==='practice'&&e.competencyIds.includes(skill)&&e.answers.includes(form));if(!base)throw Error('Missing recall target '+form);
  const answers=base.answers.filter(a=>!hidden.has(norm(a)));
  const id='immersion.recall.'+u.id;
  out.push({id,introducedVersion:'0.4.7',immersiveCue:true,competencyIds:[skill],requiresCompetencies:[...deps],type:'recall',prompt,answers,hint:'Meaning of the missing word: '+gloss,explanation:prompt.replace('___',form)+' · '+u.transliteration+' · '+u.gloss,durationSec:25,partition:'practice',contextId:id,provenance:pack.provenance});
 }
 pack.exercises.push(...out);return out;
}
