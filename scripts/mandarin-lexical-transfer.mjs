// Reuse existing translated contexts, never invent a Mandarin sentence.
// Target one previously uncovered lexeme; keep all assessment text reserved.
export function addLexicalTransfer(pack,lab,contextRows=[]){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const skills=new Map(pack.competencies.map(s=>[s.unitId,s]));
 const words=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme'&&skills.has(u.id)).map(u=>[u.form,u]));
 const starts=new Map();for(const w of [...words.keys()].sort((a,b)=>b.length-a.length||a.localeCompare(b))){const start=w[0];starts.set(start,[...(starts.get(start)??[]),w])}
 function split(text){const out=[];for(let rest of text.match(/\p{Script=Han}+/gu)??[]){while(rest){const w=(starts.get(rest[0])??[]).find(w=>rest.startsWith(w));if(!w)return null;out.push(w);rest=rest.slice(w.length)}}return out}
 const existing=new Set(pack.exercises.filter(e=>e.partition==='practice'&&(e.immersiveCue||e.scenario||e.courseVariant)).flatMap(e=>e.competencyIds));
 const typed=new Set(pack.exercises.filter(e=>e.partition==='practice'&&!e.guidedStage&&!e.probeFor?.length&&!e.choices&&e.type==='recall').flatMap(e=>e.competencyIds));
 const sources=new Map();
 function add(text,translation){if(typeof text!=='string'||typeof translation!=='string'||!translation.trim()||text.length>90||translation.length>240||!/^\p{Script=Han}/u.test(text)||hidden.has(norm(text)))return;const key=norm(text);if(!sources.has(key))sources.set(key,{text,translation})}
 for(const s of pack.learningContent.stories??[])for(const l of s.lines)add(l.text,l.translation);
 for(const [,sentence,translation] of contextRows)add(sentence,translation);
 for(const e of pack.exercises){if(e.partition!=='practice'||e.guidedStage||e.probeFor?.length)continue;add(e.scenario?.partner,e.scenario?.partnerMeaning);add(e.scenario?.reaction,e.scenario?.reactionMeaning)}
 const candidates=new Map();
 for(const {text,translation} of sources.values()){
  const full=split(text);if(!full||full.length<3||full.length>12)continue;
  for(const form of new Set(full)){
   const u=words.get(form),skill=skills.get(u.id).id;
   if(u.kind!=='lexeme'||existing.has(skill)||!typed.has(skill)||hidden.has(norm(form))||text.split(form).length!==2||!u.gloss.trim()||/\p{Script=Han}/u.test(u.gloss))continue;
   const [before,after]=text.split(form),left=split(before),right=split(after);
   if(!left||!right||[...left,...right].includes(form))continue;
   const prompt=before+'___'+after+'\nTarget meaning: '+u.gloss;
   if(prompt.includes(form))continue;
   const deps=[...new Set([skill,...[...left,...right].map(w=>skills.get(words.get(w).id).id)])];
   if(deps.length<3)continue;
   const score=deps.length+text.length*.01;
   const old=candidates.get(skill);if(old&&old.score<=score)continue;
   candidates.set(skill,{score,e:{id:'immersion.transfer-v1.'+u.id,introducedVersion:'0.5.4',immersiveCue:true,competencyIds:[skill],requiresCompetencies:deps,type:'recall',prompt,answers:[form],hint:'Meaning of the whole sentence: '+translation,explanation:text+' · '+translation+' · '+form+' ('+u.transliteration+')',durationSec:25,partition:'practice',contextId:'immersion.transfer-v1.'+u.id,provenance:pack.provenance}})
  }
 }
 const additions=[...candidates.values()].map(x=>x.e).sort((a,b)=>a.id.localeCompare(b.id));
 pack.exercises.push(...additions);
 console.log('Lexical transfer: '+additions.length+' previously uncovered targets; '+sources.size+' translated sources.');
 return additions;
}
