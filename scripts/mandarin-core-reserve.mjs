import {coreLexemes} from './mandarin-core-depth.mjs';
const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
/** Candidate assessment bank, not a released exam. A lexical check must reuse
 * its target word but must not reuse the training cue or complete sentence.
 * Keep the bank outside dist; human review and independent scoring precede use. */
export function buildCoreReserve(pack,rows,trainingRows=[],lab){
 const byId=new Map(pack.units.map(u=>[u.id,u])),core=new Set(coreLexemes(pack)),skills=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const words=new Map();for(const u of pack.units)if(u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme'&&skills.has(u.id)&&!words.has(u.form))words.set(u.form,u);
 const order=[...words.keys()].sort((a,b)=>b.length-a.length);const starts=new Map();for(const w of order){const a=starts.get(w[0])??[];a.push(w);starts.set(w[0],a)}
 function split(text){const out=[];for(const s of text.match(/\p{Script=Han}+/gu)??[]){const dp=new Map([[s.length,[]]]);for(let i=s.length-1;i>=0;i--){for(const w of starts.get(s[i])??[]){if(s.startsWith(w,i)&&dp.has(i+w.length)){dp.set(i,[w,...dp.get(i+w.length)]);break}}}if(!dp.has(0))return null;out.push(...dp.get(0))}return out}
 const exposed=new Set();
 const add=text=>{if(typeof text!=='string')return;exposed.add(norm(text));for(const part of text.split(/[\n·]/u))if(/[\p{Script=Han}]/u.test(part))exposed.add(norm(part))};
 for(const [text] of trainingRows)add(text);
 for(const story of pack.learningContent.stories??[])for(const l of story.lines)add(l.text);
 for(const e of pack.exercises){add(e.prompt);add(e.display);add(e.hint);add(e.explanation);add(e.scenario?.partner);add(e.scenario?.reaction);for(const a of e.answers)add(a);for(const a of e.choices??[])add(a);if(e.prompt.includes('___'))for(const a of e.answers.filter(x=>/^\p{Script=Han}+$/u.test(x)))add(e.prompt.split('\n')[0].replace('___',a))}
 for(const group of [lab?.tones,lab?.phonemes,lab?.listening])for(const row of group??[])add(row[1]);
 const selected=[],targets=new Set(),sentences=new Set(),skips={outsideCore:0,overlap:0,segmentation:0,duplicate:0};
 for(const [form,sentence,translation] of rows){
  const u=words.get(form);if(!u||!core.has(u.id)){skips.outsideCore++;continue}
  const key=norm(sentence);if(exposed.has(key)){skips.overlap++;continue}if(targets.has(u.id)||sentences.has(key)){skips.duplicate++;continue}
  if(!translation?.trim()||!u.gloss?.trim()||/\p{Script=Han}/u.test(translation+' '+u.gloss)||sentence.split(form).length!==2){skips.segmentation++;continue}
  const tokens=split(sentence),[before,after]=sentence.split(form),left=split(before),right=split(after);const boundaryReview=!tokens?.includes(form);
  if(!left||!right||left.length+1+right.length<3||left.length+1+right.length>12||[...left,...right].includes(form)){skips.segmentation++;continue}
  const requires=[...new Set([...left,...right].map(w=>skills.get(words.get(w).id)))];if(requires.length<2){skips.segmentation++;continue}
  const prompt=before+'___'+after+'\nSentence meaning: '+translation+'\nTarget word: '+u.gloss+'. Write in Hanzi.';
  if(prompt.includes(form)||exposed.has(norm(prompt))){skips.overlap++;continue}
  selected.push({id:'reserve.core-v1.'+u.id,unitId:u.id,skillId:skills.get(u.id),context:sentence,translation,prompt,answers:[form],requiresCompetencies:requires,reviewStatus:'draft',...(boundaryReview?{boundaryReview:true}:{})});
  targets.add(u.id);sentences.add(key);
 }
 return {schemaVersion:1,packId:pack.id,packVersion:pack.version,status:'draft-not-for-release',scope:'Independent written lexical recall candidates; exact target shared, contextual cue disjoint. Review before learner testing.',cohortSize:core.size,sourceRows:rows.length,skips,items:selected};
}
/** A matched exact target is observable, but unmatched alternatives must be
 * independently reviewed before producing a definitive study score. */
export function scoreCoreReserve(bank,responses){
 const seen=new Set(),result=[];
 for(const item of bank.items){if(seen.has(item.id))throw Error('Duplicate reserve item');seen.add(item.id);const r=responses[item.id];result.push({itemId:item.id,status:typeof r!=='string'||!r.trim()?'unanswered':item.answers.some(a=>norm(a)===norm(r))?'matched':'needs-review'})}
 return {matched:result.filter(r=>r.status==='matched').length,needsReview:result.filter(r=>r.status==='needs-review').length,unanswered:result.filter(r=>r.status==='unanswered').length,items:result};
}
