// Constrained grammar generation: explicit slots, exact checked alternatives,
// no free-form model grading, no public assessment reuse.
const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const people=[['i','我','I','I'],['he','他','he','He'],['she','她','she','She']];
const times=[['today','今天','today'],['tomorrow','明天','tomorrow']];
const activities=[['school','在 学校 学习','study at school','studies at school'],['home','在 家 看 书','read at home','reads at home'],['hospital','去 医院','go to the hospital','goes to the hospital']];
const professions=[['student','学生','student'],['doctor','医生','doctor'],['teacher','老师','teacher']];
const abilities=[['cook','做饭','cook'],['drive','开车','drive'],['chinese','说 中文','speak Chinese']];
const objects=[['phone','手机','a phone'],['book','书','a book'],['computer','电脑','a computer']];
// Held until a native or teacher review clears these AI drafts. Flip to true only after that review.
export const RELEASE_UNREVIEWED_COMBINATIONS=false;
export function addR49Combinations(pack,lab){
 const bySkill=new Set(pack.competencies.map(s=>s.id)),byUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const words=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme'&&byUnit.has(u.id)).map(u=>[u.form,byUnit.get(u.id)]));
 const occupied=new Set([...pack.exercises.flatMap(e=>e.answers.map(norm)),...pack.learningContent.stories.flatMap(s=>s.lines.map(l=>norm(l.text))),...[...lab.tones,...lab.phonemes,...lab.listening].map(r=>norm(r[1]))]),prompts=new Set(pack.exercises.map(e=>norm(e.prompt))),out=[],counts={},rejected={};
 const reject=k=>rejected[k]=(rejected[k]??0)+1;
 const add=(family,key,skill,prompt,forms)=>{
  if(!bySkill.has(skill))throw Error('Missing composition target '+skill);
  const variants=forms.map(f=>f.split(' ')),eligible=variants.filter(tokens=>tokens.every(t=>words.has(t)));
  if(!eligible.length){reject('prerequisite');return;}
  const answers=[...new Set(eligible.map(tokens=>tokens.join('')))];
  if(answers.some(s=>occupied.has(norm(s)))||prompts.has(norm(prompt))){reject('overlap');return;}
  const required=[...new Set([skill,...eligible.flat().map(t=>words.get(t))])],id='r49b.compose.'+family+'.'+key;
  out.push({id,introducedVersion:'0.5.9',competencyIds:[skill],requiresCompetencies:required,type:'construct',courseVariant:true,partition:'practice',contextId:id,prompt:prompt+' Write the whole response in Chinese characters.',answers,hint:'Build the statement from its meaning. Check the order of the subject, time, place, action and negation.',explanation:'Compare the authored forms with your own answer. A different natural response may be valid even when it is not in this checked bank.',durationSec:45,provenance:pack.provenance});
  for(const s of answers)occupied.add(norm(s));prompts.add(norm(prompt));counts[family]=(counts[family]??0)+1;
 };
 for(const [person,s,en,label] of people){
  for(const [time,t,when] of times)for(const [action,act,verb,third] of activities)add('time',person+'-'+time+'-'+action,'grammar.time-before-verb.writing','Say that '+label+' '+(person==='i'?verb:third)+' '+when+'.',[s+' '+t+' '+act,t+' '+s+' '+act]);
  for(const [key,a,an] of professions)for(const [other,b,bn] of professions)if(key!==other)add('identity',person+'-'+key+'-'+other,'grammar.identity-negative.writing','Say that '+en+' '+(person==='i'?'am':'is')+' not a '+an+' but a '+bn+'.',[s+' 不 是 '+a+' 是 '+b,s+' 不 是 '+a+' '+s+' 是 '+b]);
  for(const [key,a,an] of abilities)for(const [other,b,bn] of abilities)if(key!==other)add('ability',person+'-'+key+'-'+other,'grammar.skill-hui.writing','Say that '+en+' can '+an+' but cannot '+bn+'.',[s+' 会 '+a+' 不 会 '+b,s+' 会 '+a+' 但 不 会 '+b]);
  for(const [key,a,an] of objects)for(const [other,b,bn] of objects)if(key!==other)add('possession',person+'-'+key+'-'+other,'grammar.negative-possession.writing','Say that '+en+' '+(person==='i'?'have':'has')+' '+an+' but '+(person==='i'?'do':'does')+' not have '+bn+'.',[s+' 有 '+a+' 没 有 '+b,s+' 有 '+a+' '+s+' 没 有 '+b]);
 }
 if(RELEASE_UNREVIEWED_COMBINATIONS)pack.exercises.push(...out);console.log('R49B GENERATED '+JSON.stringify({tasks:RELEASE_UNREVIEWED_COMBINATIONS?out.length:0,held:RELEASE_UNREVIEWED_COMBINATIONS?0:out.length,families:counts,rejected,reviewed:0}));return out;
}
