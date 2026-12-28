// Stable controlled combinations. Existing held-out answers are never reused.
export function addTransferVariants(pack,lab){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
 const occupied=new Set([...pack.exercises.flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);const phrases=new Set(pack.learningContent.stories.flatMap(s=>s.lines.map(l=>norm(l.text))));
 const units=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme').map(u=>[u.form,u]));
 const byId=new Map(pack.competencies.map(s=>[s.id,s]));
 const lexicalSkill=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const additions=[];
 function add(skill,words,english,why){
  if(!byId.has(skill)||!words.every(w=>units.has(w)))throw Error('Unknown controlled transfer tokens: '+skill+' '+words.join(' '));
  const answer=words.join(''),key=norm(answer);if(occupied.has(key)||phrases.has(key))return;
  occupied.add(key);const id='transfer.'+skill+'.'+Array.from(answer).map(c=>c.codePointAt(0).toString(16)).join('-');
  const required=[...new Set(words.map(w=>lexicalSkill.get(units.get(w).id)).filter(x=>x&&x!==skill))];
  additions.push({id,competencyIds:[skill],type:'construct',courseVariant:true,requiresCompetencies:[...new Set([skill,...required])],prompt:english,answers:[answer],hint:why,explanation:why,durationSec:30,partition:'practice',contextId:id,provenance:pack.provenance});
 }
 const people=[['我','I','want','like','have','am','go','can'],['你','You','want','like','have','are','go','can'],['他','He','wants','likes','has','is','goes','can'],['她','She','wants','likes','has','is','goes','can']];
 const drinks=[['水','water'],['茶','tea'],['咖啡','coffee'],['牛奶','milk'],['果汁','juice']];
 for(const [s,en,want,like,have,be,go,can] of people){
  for(const [drink,gloss] of drinks)add('desire.production',[s,'想','喝',drink],en+' '+want+' to drink '+gloss+'.','Subject + 想 + action + object expresses a wish.');
  for(const [obj,gloss] of [['电影','movies'],['音乐','music'],['水果','fruit']])add('grammar.like.writing',[s,'喜欢',obj],en+' '+like+' '+gloss+'.','Subject + 喜欢 + object expresses a preference.');
  for(const [obj,gloss] of [['手机','a phone'],['电脑','a computer'],['书','a book']])add('grammar.possession.writing',[s,'有',obj],en+' '+have+' '+gloss+'.','Subject + 有 + object expresses possession.');
  for(const [loc,gloss] of [['学校','school'],['医院','the hospital'],['商店','the shop']])add('grammar.location.writing',[s,'在',loc],en+' '+be+' at '+gloss+'.','Subject + 在 + place describes a location.');
  for(const [loc,gloss] of [['学校','school'],['商店','the shop'],['公园','the park']])add('grammar.motion.writing',[s,'去',loc],en+' '+go+' to '+gloss+'.','Subject + 去 + destination.');
  for(const [act,gloss] of [['说','speak'],['写','write'],['读','read']])add('grammar.skill-hui.writing',[s,'会',act,'中文'],en+' '+can+' '+gloss+' Chinese.','Subject + 会 + action expresses a learned ability.');
  for(const [time,gloss] of [['今天','today'],['明天','tomorrow']])add('grammar.time-before-verb.writing',[s,time,'去','学校'],en+' '+go+' to school '+gloss+'.','Put the time expression before the action.');
 }
 pack.exercises.push(...additions);return additions;
}
