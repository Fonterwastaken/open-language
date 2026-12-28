// Append a new learning stage after the original course is generated. This keeps
// historical exercise choices, IDs and the original ten chapter definitions stable.
export function addNextStage(pack,rows,constructions,stories,lab,options={}){
 const version=options.version??'0.4.6',prefix=options.prefix??'next',idFor=(s)=>Array.from(s).map(c=>c.codePointAt(0).toString(16)).join('-');
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
 const oldAnswers=new Set(pack.exercises.flatMap(e=>e.answers.map(norm)));
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 // Reserve the entire new stage's checks before emitting any teaching content.
 // Do not change the original stage's historical validation semantics.
 if(options.version){
  const checks=constructions.flatMap(g=>g.examples.slice(2).map(([,s])=>norm(s)));
  const reserved=new Set(checks);
  if(reserved.size!==checks.length||checks.some(k=>oldAnswers.has(k)||hidden.has(k)))throw Error('Repeated connected-stage assessment');
  const teaching=[...rows.map(r=>r[1]),...constructions.flatMap(g=>[...g.examples.slice(0,2).map(x=>x[1]),...(g.variants??[]).map(x=>x[1]),g.wrong]),...stories.flatMap(s=>[...s.lines.map(l=>l[0]),...s.questions.flatMap(q=>[q.prompt,...q.choices])])];
  if(teaching.some(t=>t&&reserved.has(norm(t))))throw Error('Connected-stage assessment appears in teaching');
 }
 const words=new Map(pack.units.filter(u=>u.transliteration&&u.kind!=='grapheme').map(u=>[u.form,u]));
 const skillByUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const introduced=[];
 const exercise=(e)=>pack.exercises.push({...e,introducedVersion:version,contextId:e.id,provenance:pack.provenance});
 const modules=[
  {id:prefix+'-daily',title:options.titles?.[0]??'Daily life & relationships',lessons:[]},
  {id:prefix+'-travel',title:options.titles?.[1]??'Travel & practical needs',lessons:[]},
  {id:prefix+'-ideas',title:options.titles?.[2]??'Explain ideas & make decisions',lessons:[]},
 ];
 const groupIndex={people:0,social:0,food:0,places:1,travel:1,time:0,actions:0,qualities:2,function:2,objects:1};
 const groupTitles={people:'People and relationships',social:'Polite expressions',food:'Food and dining',places:'Places and locations',travel:'Travel and accommodation',time:'Time and frequency',actions:'Everyday actions',qualities:'Feelings and qualities',function:'Connect ideas',objects:'Useful objects'};
 const buckets=new Map();
 function addUnit(u,skill){pack.units.push({...u,provenance:pack.provenance});pack.competencies.push(skill);skillByUnit.set(u.id,skill.id);}
 for(const [group,form,pinyin,gloss,cue] of rows){
  if(words.has(form)||!groupTitles[group]||!cue)throw Error('Invalid new lexical entry '+form);
  const syllables=pinyin.split(' ').map(s=>{let tone=5;const marks={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4};const spelling=s.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/gu,m=>{if(tone!==5)throw Error('Multiple tones '+s);tone=marks[m];return ''}).normalize('NFC');if(!/^[a-zü]+$/u.test(spelling))throw Error('Invalid pinyin '+s);return {pinyin:spelling,tone}});
  if(syllables.length!==Array.from(form).length)throw Error('Character / syllable mismatch '+form);
  const id='lex.'+idFor(form),sid=id+'.recall',u={id,kind:'lexeme',form,gloss,transliteration:pinyin,group,linguisticFeatures:{syllables,notation:'citation-pinyin',introducedVersion:version}};
  addUnit(u,{id:sid,unitId:id,modality:'recall',label:'Recall '+gloss,prerequisites:[],weight:.72});words.set(form,u);introduced.push(u);
  const n=syllables.map(s=>s.pinyin+s.tone).join(' ');
  const compact=s=>s?.normalize('NFC').replace(/ /g,'');
  const homophones=[...pack.units.filter(v=>v.id!==id&&v.kind==='lexeme').map(v=>v.transliteration),...rows.filter(r=>r[1]!==form).map(r=>r[2])].some(p=>compact(p)===compact(pinyin));
  const alternatives=[pinyin,pinyin.replace(/ /g,''),n,n.replace(/ /g,''),n.replace(/ü/g,'v'),n.replace(/ü/g,'v').replace(/ /g,'')].filter(a=>!hidden.has(norm(a)));
  const answers=[...new Set([form,...(homophones?[]:alternatives)])];
  if(hidden.has(norm(form)))throw Error('Held-out vocabulary '+form);
  const target=answers.length===1?'Use Hanzi, not pinyin.':'Type Hanzi or tone-marked pinyin.';
  for(const [i,prompt] of [gloss,cue].entries())exercise({id:id+'.'+(i+1),competencyIds:[sid],type:'recall',prompt:'Write the Mandarin word for: '+prompt+'. '+target,answers,hint:pinyin,explanation:form+' · '+pinyin+' · '+gloss,durationSec:20,partition:'practice'});
  const bucket=buckets.get(group)??[];bucket.push(sid);buckets.set(group,bucket);
 }
 // New recognition choices use only new stage vocabulary; original choices do not change.
 for(const u of introduced){
  const pool=[...new Set(introduced.filter(v=>v.id!==u.id&&v.group===u.group&&v.gloss!==u.gloss).map(v=>v.gloss))];if(pool.length<2)throw Error('No distractors '+u.form);
  let hash=0;for(const c of u.id)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
  const choices=[pool[hash%pool.length],pool[(hash%pool.length+1)%pool.length]];choices.splice(hash%3,0,u.gloss);
  const id='guided.recognize.'+u.id;
  exercise({id,competencyIds:[skillByUnit.get(u.id)],type:'recognize',guidedStage:'recognize',display:u.form,transliteration:u.transliteration,prompt:'What does this word mean?',answers:[u.gloss],choices,hint:u.transliteration,explanation:u.form+' · '+u.transliteration+' · '+u.gloss,durationSec:12,partition:'practice'});
 }
 for(const [group,ids] of buckets){for(let i=0;i<ids.length;i+=5)modules[groupIndex[group]].lessons.push({id:prefix+'-'+group+'-'+(i/5+1),title:groupTitles[group]+' · '+(i/5+1),objective:'Recognize and recall useful words for '+groupTitles[group].toLowerCase()+'.',competencyIds:ids.slice(i,i+5)})}
 const ordered=[...words.keys()].sort((a,b)=>b.length-a.length);
 function tokenize(s){const out=[];for(let rest of s.match(/[\p{Script=Han}]+/gu)??[]){while(rest){const word=ordered.find(w=>rest.startsWith(w));if(!word)throw Error('Unknown sentence token '+rest+' in '+s);out.push(word);rest=rest.slice(word.length)}}return out}
 for(const g of constructions){
  const id='grammar.'+g.id,sid=id+'.writing';
  if(pack.units.some(u=>u.id===id))throw Error('Duplicate construction '+id);
  const required=[...new Set([...g.deps,...g.examples.flatMap(([,a])=>tokenize(a))].map(w=>{const u=words.get(w);if(!u)throw Error('Missing '+w+' in '+id);return skillByUnit.get(u.id)}))];
  addUnit({id,kind:'construction',form:g.form,gloss:g.gloss,group:'grammar',linguisticFeatures:{explanation:g.explanation}},{id:sid,unitId:id,modality:'writing',label:g.gloss,prerequisites:required,weight:1.6});
  const practice=g.examples.slice(0,2),checks=g.examples.slice(2);
  for(const [i,[en,answer]] of g.examples.entries()){
   const key=norm(answer);if(oldAnswers.has(key)||hidden.has(key))throw Error('Duplicate or held-out next-stage sentence '+answer);
   oldAnswers.add(key);if(i>=2)hidden.add(key);
   exercise({id:id+'.'+(i+1),competencyIds:[sid],type:'construct',prompt:en+' Write in Hanzi using '+g.form+'.',answers:[answer],hint:g.form,explanation:g.explanation,durationSec:30,partition:i>=2?'assessment':'practice'});
  }
  const [en,canonical]=practice[0],parts=options.prefix==='expanded'?(canonical.match(/[\p{Script=Han}]+|[^\p{Script=Han}]/gu)??[]).flatMap(part=>/^[\p{Script=Han}]+$/u.test(part)?tokenize(part):[part]):tokenize(canonical);let tiles=[...parts.slice(1),parts[0]];if(tiles.join('')===canonical)tiles=parts.slice().reverse();
  if(tiles.join('')===canonical)throw Error('Cannot make scaffold '+id);
  exercise({id:'guided.build.'+sid,competencyIds:[sid],type:'construct',guidedStage:'build',tiles,prompt:en+' Write in Hanzi using '+g.form+'.',answers:[canonical],hint:g.form,explanation:g.explanation,durationSec:24,partition:'practice'});
  if(options.version&&g.variants?.length===3){
   const wrong=g.wrong,why=g.feedback,probeId='coaching.'+prefix+'.'+sid;
   if(!wrong||!why||hidden.has(norm(wrong))||norm(wrong)===norm(canonical))throw Error('Invalid stage contrast '+id);
   const source=pack.exercises.find(e=>e.id===id+'.1');source.errorPatterns=[{id:probeId,answers:[wrong],feedback:why}];
   const probeDeps=[...new Set([...required,...tokenize(wrong).map(w=>skillByUnit.get(words.get(w).id))])];
   exercise({id:probeId+'.probe',competencyIds:[sid],requiresCompetencies:probeDeps,type:'recognize',prompt:'Which sentence expresses this meaning? '+en,choices:constructions.indexOf(g)%2?[canonical,wrong]:[wrong,canonical],answers:[canonical],hint:why,explanation:why,probeFor:[probeId],durationSec:15,partition:'practice'});
   for(const [meaning,answer] of g.variants){
    const key=norm(answer);if(oldAnswers.has(key)||hidden.has(key))throw Error('Repeated stage transfer '+answer);oldAnswers.add(key);
    const deps=[...new Set([sid,...tokenize(answer).map(w=>skillByUnit.get(words.get(w).id))])];
    exercise({id:'transfer.'+prefix+'.'+g.id+'.'+idFor(answer),courseVariant:true,competencyIds:[sid],requiresCompetencies:deps,type:'construct',prompt:meaning,answers:[answer],hint:g.form,explanation:g.explanation,durationSec:30,partition:'practice'});
   }
  }
  modules[2].lessons.push({id:prefix+'-pattern-'+g.id,title:g.gloss,objective:g.explanation,competencyIds:[sid]});
 }
 // Contextual Mandarin-only questions extend meaning-first reading; English
 // remains available in the optional reader support and post-answer feedback.
 for(const s of stories){
  const id='reading.'+s.id,sid=id+'.comprehension';
  const lines=s.lines.map(([text,transliteration,translation])=>({text,transliteration,translation}));
  const requiredUnits=[...new Set(lines.flatMap(l=>tokenize(l.text).map(w=>words.get(w).id)))];
  const prerequisites=[...new Set([...requiredUnits.map(uid=>skillByUnit.get(uid)),...s.questions.flatMap(q=>[q.prompt,...q.choices].flatMap(t=>tokenize(t).map(w=>skillByUnit.get(words.get(w).id)))),...s.skills.map(g=>'grammar.'+g+'.writing')])];
  if(lines.some(l=>hidden.has(norm(l.text)))||s.questions.some(q=>q.choices.some(a=>hidden.has(norm(a)))))throw Error('Held-out reading leakage '+id);
  pack.learningContent.stories.push({id:s.id,title:s.title,translation:s.translation,lines,requiredUnits,provenance:pack.provenance});
  addUnit({id,kind:'text',form:s.title,gloss:s.translation,group:'reading',linguisticFeatures:{storyId:s.id}},{id:sid,unitId:id,modality:'reading',label:'Understand: '+s.translation,prerequisites,weight:1.3});
  for(const [i,q] of s.questions.entries())exercise({id:id+'.'+(i+1),competencyIds:[sid],type:'recognize',prompt:q.prompt,display:lines.map(l=>l.text).join('\n'),answers:[q.answer],choices:q.choices,hint:'Read the passage again.',explanation:q.why,durationSec:45,readingStoryId:s.id,partition:'practice'});
  modules[2].lessons.push({id:'read-'+s.id,title:s.translation,objective:'Read the passage and answer questions in Mandarin.',competencyIds:[sid]});
 }
 pack.learningContent.curriculum.push(...modules);
 return {words:introduced.length,constructions:constructions.length,stories:stories.length};
}
