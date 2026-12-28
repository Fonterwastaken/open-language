// Explicit contrasts: the distractor may be grammatical in a different context.
export function addCoverageContrasts(pack,rows,lab){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const by=new Map(pack.exercises.map(e=>[e.id,e])),seen=new Set(),added=[];
 for(const [sourceId,wrong,feedback] of rows){
  const e=by.get(sourceId),answer=e?.answers[0],skill=e?.competencyIds[0];
  if(!e||e.partition!=='practice'||e.guidedStage||e.type!=='construct'||e.competencyIds.length!==1||seen.has(skill)||!feedback||!answer||hidden.has(norm(answer))||hidden.has(norm(wrong))||e.answers.some(a=>norm(a)===norm(wrong)))throw Error('Invalid diagnostic contrast '+sourceId);
  seen.add(skill);
  const id='coaching.coverage.'+skill;
  e.errorPatterns=[...(e.errorPatterns??[]),{id,answers:[wrong],feedback}];
  const prompt='Which sentence expresses this meaning? '+e.prompt.replace(/\s*Write in Hanzi using .+\.$/u,'');
  const choices=added.length%2?[answer,wrong]:[wrong,answer];
  added.push({id:id+'.probe',introducedVersion:'0.4.8',competencyIds:[skill],type:'recognize',prompt,answers:[answer],choices,hint:feedback,explanation:feedback,probeFor:[id],requiresCompetencies:e.requiresCompetencies??[],durationSec:15,partition:'practice',contextId:id+'.probe',provenance:pack.provenance});
 }
 pack.exercises.push(...added);return added;
}
