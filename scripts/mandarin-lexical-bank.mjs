import {readFileSync} from 'node:fs';
// Additive vocabulary curriculum from the pinned CC BY 4.0 candidate inventory.
// Existing exercises, historical evidence and previous lesson IDs are untouched.
// Corrections checked against standard dictionary readings and senses. The HSK 2.0
// official definitions are terse, so a few are wrong for the sense a learner meets.
const CORRECTIONS={
 '越':{pinyin:'yuè'},
 '数字':{gloss:'number; digit'},
 '意见':{gloss:'opinion; view'},
 '梦想':{gloss:'dream; aspiration'},
 '应聘':{gloss:'apply for a job'},
 '配合':{gloss:'cooperate; coordinate'},
 '打扮':{gloss:'dress up; make up'},
 '打工':{gloss:'work a part-time job'},
 '果然':{gloss:'as expected; sure enough'},
 '篇':{gloss:'classifier for articles and pages'},
 '重':{gloss:'heavy; serious'},
 '便':{gloss:'convenient; then (formal)'},
 '朝':{gloss:'towards (formal)'},
 '称':{gloss:'to call (by name); to weigh'},
};
/* Chapter 5 topics, in learning order: concrete things first, linking words last. */
const BANK_TOPICS=[{id:'people',title:'People & relationships'},{id:'time',title:'Time & dates'},{id:'food',title:'Food & drink'},{id:'travel',title:'Places & travel'},{id:'things',title:'Home & objects'},{id:'body',title:'Body & health'},{id:'nature',title:'Nature, weather & animals'},{id:'money',title:'Shopping & money'},{id:'work',title:'Work & study'},{id:'numbers',title:'Numbers & measure words'},{id:'describe',title:'Describing things'},{id:'feelings',title:'Feelings & character'},{id:'actions',title:'Verbs & actions'},{id:'connect',title:'Linking words & grammar'}];
export function addLexicalBank(pack,bank,lab){
 for(const e of bank.entries){const c=CORRECTIONS[e.form];if(c)Object.assign(e,c)}
 const version='0.5.1', norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
 const old=new Map(pack.units.map(u=>[u.form,u])), marks={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4};
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const source={author:bank.source.attribution+'; adapted by Open Language (selection, pinyin spacing and practice prompts)',license:'CC BY 4.0 — '+bank.source.licenseUrl,reviewStatus:'draft'};
 if(bank.entries.length!==1170||new Set(bank.entries.map(e=>e.form)).size!==1170)throw Error('Lexical bank must contain 1170 unique forms');
 if(pack.units.filter(u=>u.kind==='lexeme').length!==830)throw Error('Unexpected base vocabulary');
 const levels=new Map(), units=[], byPinyin=new Map();
 for(const u of pack.units)if(u.transliteration&&u.kind!=='grapheme'){const k=norm(u.transliteration);byPinyin.set(k,(byPinyin.get(k)??0)+1)}
 for(const e of bank.entries){const k=norm(e.pinyin);byPinyin.set(k,(byPinyin.get(k)??0)+1)}
 for(const e of bank.entries){
  const {form,pinyin,gloss,pos,sourceLevel,sourceId}=e;
  if(old.has(form)||hidden.has(norm(form))||!/^\p{Script=Han}+$/u.test(form)||!gloss||!pos||!Number.isInteger(sourceLevel))throw Error('Invalid or overlapping new lexical form '+form);
  const syllables=pinyin.split(' ').map(s=>{let tone=5;const spelling=s.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/gu,m=>{if(tone!==5)throw Error('Multiple tone marks '+s);tone=marks[m];return ''}).normalize('NFC');if(!/^[a-zü]+$/u.test(spelling))throw Error('Invalid pinyin '+s);return {pinyin:spelling,tone}});
  if(syllables.length!==Array.from(form).length)throw Error('Character / syllable mismatch '+form);
  const id='lex.'+Array.from(form).map(c=>c.codePointAt(0).toString(16)).join('-'), sid=id+'.recall';
  const u={id,kind:'lexeme',form,gloss,transliteration:pinyin,group:pos==='verb'?'actions':pos==='noun'?'objects':pos==='adjective'?'qualities':'function',linguisticFeatures:{syllables,notation:'citation-pinyin',introducedVersion:version,partOfSpeech:pos,sourceLevel,sourceId,sourceRevision:bank.source.revision},provenance:source};
  pack.units.push(u);pack.competencies.push({id:sid,unitId:id,modality:'recall',label:'Recall '+gloss,prerequisites:[],weight:.7});units.push({u,sid,e});old.set(form,u);
  const bucket=levels.get(sourceLevel)??[];bucket.push({sid,pos});levels.set(sourceLevel,bucket);
 }
 const unique=(items,key)=>[...new Map(items.map(x=>[key(x),x])).values()];
 const pick=(entry,field,seed)=>{
  const v=entry.u[field],other=units.filter(x=>x.u.id!==entry.u.id&&norm(x.u[field])!==norm(v)&&!hidden.has(norm(x.u[field])));
  const similar=other.filter(x=>x.e.pos===entry.e.pos&&x.e.sourceLevel===entry.e.sourceLevel&&Array.from(x.u.form).length===Array.from(entry.u.form).length);
  const pool=unique([...similar,...other],x=>norm(x.u[field]));if(pool.length<2)throw Error('Missing distractors '+entry.u.form);
  let hash=seed;for(const c of entry.u.id)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
  const a=pool[hash%pool.length].u[field],b=pool[(hash%pool.length+1)%pool.length].u[field];const choices=[a,b];choices.splice(hash%3,0,v);return choices;
 };
 const glossary=new Map();for(const u of pack.units.filter(u=>u.kind==='lexeme')){const k=norm(u.gloss);glossary.set(k,(glossary.get(k)??0)+1)}
 for(const entry of units){
  const {u,sid,e}=entry,{form,gloss,transliteration:pinyin}=u, explanation=form+' · '+pinyin+' · '+gloss;
  const exercise=(suffix,x)=>pack.exercises.push({id:u.id+'.'+suffix,competencyIds:[sid],partition:'practice',contextId:u.id+'.'+suffix,introducedVersion:version,provenance:source,...x});
  exercise('guided',{type:'recognize',guidedStage:'recognize',prompt:'What does this word mean?',display:form,transliteration:pinyin,choices:pick(entry,'gloss',17),answers:[gloss],hint:pinyin,explanation,durationSec:12});
  // Meaning-to-form and form-to-sound are different independent tasks.
  // Pinyin is permitted only when it distinguishes the target from homophones.
  const numerical=u.linguisticFeatures.syllables.map(s=>s.pinyin+s.tone).join(' ');
  const alternatives=[pinyin,pinyin.replace(/ /g,''),numerical,numerical.replace(/ /g,''),numerical.replace(/ü/g,'v'),numerical.replace(/ü/g,'v').replace(/ /g,'')].filter(a=>!hidden.has(norm(a)));
  const ambiguous=glossary.get(norm(gloss))>1, homophone=byPinyin.get(norm(pinyin))>1;
  const cue=ambiguous?' The target begins with '+pinyin.split(' ')[0]+' and has '+Array.from(form).length+' character(s).':'';
  const answers=[...new Set([form,...(homophone||ambiguous?[]:alternatives)])];
  exercise('1',{type:'recall',prompt:'Recall the vocabulary target ('+e.pos+'): '+gloss+'.'+cue+(answers.length===1?' Write in Hanzi.':' Type Hanzi or tone-marked pinyin.'),answers,hint:pinyin,explanation,durationSec:20});
  exercise('2',{type:'recognize',prompt:'Choose the citation pinyin for this written word.',display:form,choices:pick(entry,'transliteration',41),answers:[pinyin],hint:gloss,explanation,durationSec:15});
 }
 /* Chapter 5 is grouped by topic (content/mandarin/bank-topics.tsv), easiest source level first within each topic. */
 const topicOf=new Map(readFileSync(new URL('../content/mandarin/bank-topics.tsv',import.meta.url),'utf8').split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split('\t')));
 const byTopic=new Map(BANK_TOPICS.map(t=>[t.id,[]]));
 for(const x of units){const t=topicOf.get(x.u.form);if(!byTopic.has(t))throw Error('No chapter 5 topic for '+x.u.form);byTopic.get(t).push({sid:x.sid,pos:x.e.pos,level:x.e.sourceLevel,sourceId:x.e.sourceId})}
 if([...topicOf.keys()].length!==units.length)throw Error('Chapter 5 topics must cover every bank word exactly once');
 for(const topic of BANK_TOPICS){
  const entries=byTopic.get(topic.id).sort((a,b)=>a.level-b.level||a.sourceId-b.sourceId);
  // Interleave parts of speech rather than presenting long synonym/verb lists.
  const groups=new Map();for(const x of entries){const bucket=groups.get(x.pos)??[];bucket.push(x);groups.set(x.pos,bucket)}
  const mixed=[];while(mixed.length<entries.length)for(const group of groups.values())if(group.length)mixed.push(group.shift());
  const lessons=[];for(let i=0;i<mixed.length;i+=5)lessons.push({id:'bank-'+topic.id+'-'+(i/5+1),title:'Vocabulary · '+topic.title+' · '+(i/5+1),objective:'Recognize the meaning, retrieve the form and identify citation pinyin for five useful words.',competencyIds:mixed.slice(i,i+5).map(x=>x.sid)});
  pack.learningContent.curriculum.push({id:'bank-'+topic.id,title:'Vocabulary by topic · '+topic.title,lessons});
 }
 pack.learningContent.languageFeatures.lexicalSources=[{...bank.source,modifications:'Selection, citation-pinyin formatting, grouping and original practice exercises. Source level labels do not establish learner proficiency.'}];
 return units.length;
}
