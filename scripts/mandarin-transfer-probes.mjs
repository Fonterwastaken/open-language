// Held-out transfer probes for lexemes. Each probe is an assessment item:
// an English meaning, one reserved Hanzi sentence, no hints and no gloss.
// The sentence must use the target word in a combination that was not
// trained, and every other word in it must be taught in an earlier or the same
// lesson, so a learner can only fail it by not transferring the word.
// Source rows are AI-drafted (content/mandarin/transfer-probes.tsv) and have
// no native or teacher review.
export function addTransferProbes(pack,rows,lab){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const trained=new Set(pack.exercises.filter(e=>e.partition==='practice').flatMap(e=>e.answers.map(norm)));
 const units=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme').map(u=>[u.form,u]));
 const skillByUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 // Lesson order is the teaching order: a competency is introduced at its first lesson.
 const order=new Map();let n=0;
 for(const m of pack.learningContent.curriculum)for(const l of m.lessons)for(const id of l.competencyIds)if(!order.has(id))order.set(id,n);
 const ordered=[...units.keys()].sort((a,b)=>b.length-a.length);
 const starts=new Map();for(const w of ordered){const a=starts.get(w[0])??[];a.push(w);starts.set(w[0],a)}
 function split(text){const out=[];for(let rest of text.match(/\p{Script=Han}+/gu)??[]){while(rest){const w=(starts.get(rest[0])??[]).find(w=>rest.startsWith(w));if(!w)return null;out.push(w);rest=rest.slice(w.length)}}return out}
 const additions=[],seen=new Set(),targets=new Set(),problems=[];
 for(const [form,english,answer] of rows){
  try{
  const u=units.get(form),skill=u&&skillByUnit.get(u.id);
  if(!skill||u.kind!=='lexeme'||!order.has(skill))throw Error('Invalid transfer probe target '+form);
  if(targets.has(form))throw Error('Duplicate transfer probe target '+form);targets.add(form);
  if(/\p{Script=Han}/u.test(english)||!english.trim()||english.includes(answer))throw Error('Invalid transfer probe prompt '+form);
  const tokens=split(answer);
  if(!tokens||tokens.filter(t=>t===form).length!==1)throw Error('Probe does not segment with target '+form+': '+answer);
  const key=norm(answer);
  if(hidden.has(key)||trained.has(key))throw Error('Probe collides with existing item '+answer);
  if(seen.has(key))throw Error('Duplicate probe '+answer);seen.add(key);
  const deps=[];
  for(const t of tokens){
   const tu=units.get(t),ts=tu&&skillByUnit.get(tu.id);
   if(!ts||!order.has(ts)||order.get(ts)>order.get(skill))throw Error('Probe uses a word not yet taught: '+t+' in '+answer);
   if(!deps.includes(ts))deps.push(ts);
  }
  if(!deps.includes(skill))deps.push(skill);
  const id='probe.'+skill+'.'+Array.from(answer).map(c=>c.codePointAt(0).toString(16)).join('-');
  additions.push({id,competencyIds:[skill],type:'construct',requiresCompetencies:deps,prompt:english+' Write in Hanzi.',answers:[answer],hint:'No hints in assessment.',explanation:'This item is reserved for assessment.',durationSec:30,partition:'assessment',contextId:id,provenance:pack.provenance});
  }catch(err){problems.push(err.message)}
 }
 if(problems.length)throw Error(problems.length+' transfer probe problem(s):\n'+problems.join('\n'));
 pack.exercises.push(...additions);
 return {probes:additions.length,competencies:new Set(additions.map(e=>e.competencyIds[0])).size};
}
