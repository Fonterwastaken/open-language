// Three authored examples per missing pattern. Independent checks never enter
// the practice pool; the lexical dependency graph gates every new combination.
export function addPatternTransfer(pack,groups,lab){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
 const occupied=new Set([...pack.exercises.flatMap(e=>e.answers.map(norm)),...pack.learningContent.stories.flatMap(s=>s.lines.map(l=>norm(l.text))),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const prompts=new Set(pack.exercises.map(e=>norm(e.prompt)));
 const words=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme').map(u=>[u.form,u]));
 const skillByUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const ordered=[...words.keys()].sort((a,b)=>b.length-a.length),out=[];
 for(const [name,examples] of Object.entries(groups)){
  const skill='grammar.'+name+'.writing',competency=pack.competencies.find(c=>c.id===skill),unit=pack.units.find(u=>u.id===competency?.unitId);
  if(!unit||examples.length!==3)throw Error('Missing pattern or examples '+name);
  for(const [answer,prompt] of examples){
   if(occupied.has(norm(answer))||prompts.has(norm(prompt)))throw Error('Repeated transfer content '+answer);
   occupied.add(norm(answer));prompts.add(norm(prompt));
   const dependencies=new Set([skill]);
   for(let rest of answer.match(/[\p{Script=Han}]+/gu)??[]){while(rest){const word=ordered.find(w=>rest.startsWith(w));if(!word)throw Error('Unknown transfer token '+rest);dependencies.add(skillByUnit.get(words.get(word).id));rest=rest.slice(word.length)}}
   const id='transfer.coverage.'+name+'.'+Array.from(answer).map(c=>c.codePointAt(0).toString(16)).join('-');
   const why=unit.linguisticFeatures?.explanation??unit.gloss;
   out.push({id,introducedVersion:'0.4.9',courseVariant:true,competencyIds:[skill],requiresCompetencies:[...dependencies],type:'construct',prompt,answers:[answer],hint:why,explanation:why,durationSec:30,partition:'practice',contextId:id,provenance:pack.provenance});
  }
 }
 pack.exercises.push(...out);return out;
}
