import {reviseR43LexicalCues} from './mandarin-r43-lexical-review.mjs';
import {buildCoreReserve} from './mandarin-core-reserve.mjs';
import {addFullLexicalDepth,collectApplicationContexts,lexicalGapQueue} from './mandarin-r47-lexical-depth.mjs';
import {addGrammarDiagnosis} from './mandarin-r72-grammar.mjs';
import {addSituationalCues} from './mandarin-r67-situations.mjs';
import {repairCoverage} from './mandarin-repair-coverage.mjs';
import {addCoreDepth,coreLexemes} from './mandarin-core-depth.mjs';
import {addLexicalTransfer} from './mandarin-lexical-transfer.mjs';
import {addExpandedBankContexts} from './mandarin-expanded-contexts.mjs';
import {addBankContexts} from './mandarin-bank-contexts.mjs';
import {addLexicalBank} from './mandarin-lexical-bank.mjs';
import {addPatternTransfer} from './mandarin-pattern-transfer.mjs';
import {addCoverageContrasts} from './mandarin-coverage-contrasts.mjs';
import {addContextualRecall} from './mandarin-contextual-recall.mjs';
import {addNextStage} from './mandarin-next-stage.mjs';
import {addAcquisitionCoaching} from './mandarin-coaching.mjs';
import {addR49Composition} from './mandarin-r49-composition.mjs';
import {addR49Combinations} from './mandarin-r49-combinations.mjs';
import {addProductiveGrammar} from './mandarin-productive-grammar.mjs';
import {addTransferVariants} from './mandarin-transfer.mjs';
import {addTransferProbes} from './mandarin-transfer-probes.mjs';
import {appendPracticeAudio} from './mandarin-practice-audio.mjs';
import {buildCurriculum} from './mandarin-curriculum.mjs';
import {expandResponseGrammar} from './response-grammar.mjs';
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
const read=async n=>JSON.parse(await readFile(`content/mandarin/${n}.json`,'utf8'));
const rows=async n=>(await readFile(`content/mandarin/${n}.tsv`,'utf8')).split(/\r?\n/).filter(x=>x.trim()&&!x.startsWith('#')).map(x=>x.split('|'));
const base=JSON.parse(await readFile('content/mandarin/foundation-v02.json','utf8'));
const pack=structuredClone(base);pack.version='0.5.15';pack.compatibleVersions=['0.1.0','0.2.0','0.3.0','0.3.1','0.4.0','0.4.1','0.4.2','0.4.3','0.4.4','0.4.5','0.4.6','0.4.7','0.4.8','0.4.9','0.5.0','0.5.1','0.5.2','0.5.3','0.5.4','0.5.5','0.5.6','0.5.7','0.5.8','0.5.9','0.5.10','0.5.11','0.5.12','0.5.13','0.5.14'];pack.evidenceInvalidations={'0.3.0':['lex.6c49-8bed.1','lex.6c49-8bed.2','lex.4e2d-6587.1','lex.4e2d-6587.2']};
const lexical=new Map(pack.units.map(u=>[u.form,u.id]));const source={author:'Open Language project — original AI-assisted draft',license:'CC BY 4.0 proposed; not yet formally released',reviewStatus:'draft'};
pack.provenance=source;
const idFor=(prefix,hanzi)=>`${prefix}.${Array.from(hanzi).map(c=>c.codePointAt(0).toString(16)).join('-')}`;
const marks={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4};
function syllable(s){let tone=5;const text=s.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/gu,m=>{if(tone!==5)throw Error(`Multiple tone marks: ${s}`);tone=marks[m];return ''}).normalize('NFC');if(!/^[a-zü]+$/u.test(text))throw Error(`Invalid pinyin ${s}`);return {pinyin:text,tone};}
const syllables=p=>p.split(' ').map(syllable);const numeric=p=>syllables(p).map(s=>s.pinyin+s.tone).join(' ');
const unit=(u)=>{pack.units.push({...u,provenance:source})};
const skill=(id,unitId,modality,label,prerequisites=[],weight=1)=>{pack.competencies.push({id,unitId,modality,label,prerequisites:[...new Set(prerequisites)],weight});return id};
function shuffled(items,id){let seed=2166136261;for(const c of id)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;const out=[...items];for(let i=out.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[out[i],out[j]]=[out[j],out[i]]}return out;}
function exercise(id,competencyIds,prompt,answers,hint,explanation,extra={}){if(extra.choices)extra={...extra,choices:shuffled(extra.choices,id)};pack.exercises.push({id,competencyIds,type:'recall',prompt,answers:[...new Set(answers)],hint,explanation,durationSec:20,partition:'practice',contextId:id,...extra,provenance:source})}
const core=new Set(['他','她','是','老师','学生','医生','叫','有','书','手机','电脑','在','家','学校','医院','去','吃','米饭','什么','名字','不','喜欢','今天','明天','买','这','本','杯','个','一','两','三','的','哪里','很','忙','高兴','谢谢','再见','请','对不起','朋友','咖啡']);
const lexRows=await rows('lexicon');const known=new Set(lexRows.map(r=>r[1]));
if(known.size!==lexRows.length)throw Error('Duplicate lexical form');
for(const [group,form,pinyin,gloss,cue] of lexRows){if(!group||!form||!pinyin||!gloss||!cue)throw Error('Incomplete lexical entry');if(lexical.has(form))throw Error(`Existing lexical item ${form}`);if(syllables(pinyin).length!==Array.from(form).length)throw Error(`Syllable / character mismatch ${form}`);const id=idFor('lex',form);lexical.set(form,id);
 unit({id,kind:'lexeme',form,gloss,transliteration:pinyin,group,linguisticFeatures:{syllables:syllables(pinyin),notation:'citation-pinyin'}});
 const requiresHanzi=['他','她'].includes(form);const numbered=numeric(pinyin);const answers=requiresHanzi?[form]:[form,pinyin,pinyin.replace(/ /g,''),numbered,numbered.replace(/ /g,''),numbered.replace(/ü/g,'v'),numbered.replace(/ü/g,'v').replace(/ /g,'')];
 const competency=skill(`${id}.recall`,id,'recall',`Recall ${gloss}`,[],core.has(form)?1.05:.68);
 const target=requiresHanzi?'Use Hanzi, not pinyin.':'Type Hanzi or tone-marked pinyin.';
 const collisionCues={'汉语':['Chinese language (use the word beginning with 汉)','Chinese language (use the word ending in 语)'],'中文':['Chinese language (use the word beginning with 中)','Chinese language (use the word ending in 文)']};const distinct=collisionCues[form];
 exercise(`${id}.1`,[competency],`Recall the target Mandarin word: ${distinct?.[0]??gloss}. ${target}`,answers,`${pinyin} · ${form}`,`${form} · ${pinyin} · ${gloss}`);
 exercise(`${id}.2`,[competency],`Recall the target word for this cue: ${distinct?.[1]??cue}. ${target}`,answers,`${pinyin} · ${form}`,`${form} · ${pinyin} · ${gloss}`);
}
const existingSkills=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
const constructionId=id=>`grammar.${id}.writing`;
const constructions=await read('constructions');
for(const g of constructions){const id=`grammar.${g.id}`;unit({id,kind:'construction',form:g.form,gloss:g.gloss,group:'grammar',linguisticFeatures:{explanation:g.explanation}});
 const deps=g.deps.map(form=>{const u=lexical.get(form);if(!u)throw Error(`Missing ${form} in ${g.id}`);return existingSkills.get(u)});
 const c=skill(constructionId(g.id),id,'writing',g.gloss,[...deps,...(g.prior??[]).map(constructionId)],1.8);
 for(const [i,[en,...answers]] of g.examples.entries()){const assessment=i>=2;const error=g.error?.[i];exercise(`${id}.${i+1}`,[c],`${en} Write in Hanzi using ${g.form}.`,answers,g.form,g.explanation,{type:'construct',durationSec:30,partition:assessment?'assessment':'practice',...(assessment?{}:error?{errorPatterns:[{id:`${id}.pattern`,answers:[error]}]}:{})});}
 // Diagnostic probes are bounded contrast tasks; never award writing mastery.
 if(g.error){exercise(`${id}.probe`,[c],`Which version uses the target pattern correctly?`,[g.examples[0][1]],g.form,g.explanation,{type:'recognize',choices:[g.error[0],g.examples[0][1]],probeFor:[`${id}.pattern`],durationSec:12});}
}
const characterRows=await rows('characters');const charIds=new Map(characterRows.map(r=>[r[0],idFor('char',r[0])]));
for(const [form,pinyin,gloss,parts] of characterRows){const id=charIds.get(form);const components=parts?parts.split(' '):[];unit({id,kind:'grapheme',form,gloss,transliteration:pinyin,group:'characters',relations:components.map(part=>({type:'graphic-component',target:charIds.get(part)})),linguisticFeatures:{components,componentNote:'Graphic decomposition, not an etymological claim.'}});
 const c=skill(`${id}.recognition`,id,'recognition',`Recognize character ${form}`,[],.55);
 // These are written identification tasks, not handwritten production.
 const alternatives=characterRows.filter(r=>r[0]!==form&&r[2]!==gloss).slice(0,3).map(r=>r[2]);
 exercise(`${id}.1`,[c],`Choose the taught meaning or label of this character.`,[gloss],`${form} · ${pinyin}`,`${form} · ${pinyin} · ${gloss}`,{type:'recognize',display:form,choices:[...alternatives.slice(0,2),gloss],durationSec:12});
 const distractors=characterRows.filter(r=>r[0]!==form&&r[2]!==gloss).slice(-2).map(r=>r[0]);
 exercise(`${id}.2`,[c],`Identify the character: ${gloss} (${pinyin}).`,[form],`${form}`,`${form} · ${gloss}`,{type:'recognize',choices:[form,...distractors],durationSec:12});
}
// Link existing lexical entries to character units without changing legacy event IDs.
for(const u of pack.units){if(u.kind==='lexeme'||(lexical.has(u.form)&&u.kind==='construction')){const links=Array.from(new Set(Array.from(u.form))).filter(c=>charIds.has(c)).map(c=>({type:'written-with',target:charIds.get(c)}));if(links.length)u.relations=[...(u.relations??[]),...links];if(u.transliteration&&!u.linguisticFeatures)u.linguisticFeatures={syllables:syllables(u.transliteration),notation:'citation-pinyin'};}}
const phonology=await read('phonology');
for(const t of phonology.tones){const id=`tone.${t.id}`;unit({id,kind:'prosody',form:t.example,gloss:`Tone ${t.id}: ${t.name}`,group:'pinyin',linguisticFeatures:{tone:t.id,notation:'written-tone-label'}});const c=skill(`${id}.recognition`,id,'recognition',`Identify written tone ${t.id}`,[],.7);const labels=['1','2','3','4','5'];exercise(`${id}.1`,[c],`Which tone number is written here? (5 = neutral)`,[String(t.id)],t.name,`Written ${t.example} uses tone ${t.id}.`,{type:'recognize',display:t.example,choices:labels,durationSec:10});const examples=['tā','tá','tǎ','tà','ta'];exercise(`${id}.2`,[c],`Identify the tone marker in this written syllable (5 = neutral).`,[String(t.id)],t.name,`This is a written notation exercise, not a listening test.`,{type:'recognize',display:examples[t.id-1],choices:labels,durationSec:10});}
for(const s of phonology.sandhi){const id=`sandhi.${s.id}`;unit({id,kind:'prosody',form:s.citation,gloss:s.explanation,group:'pinyin',linguisticFeatures:{surface:s.surface,notation:'illustrative-surface-pinyin'}});const c=skill(`${id}.recognition`,id,'recognition',`Recognize ${s.id} tone change`,phonology.tones.slice(0,4).map(t=>`tone.${t.id}.recognition`),.6);exercise(`${id}.1`,[c],`Choose the usual surface-tone notation for ${s.citation}.`,[s.surface],s.explanation,s.explanation,{type:'recognize',choices:[s.citation,s.surface],durationSec:15});exercise(`${id}.2`,[c],`Choose the underlying citation notation for ${s.surface}.`,[s.citation],s.explanation,s.explanation,{type:'recognize',choices:[s.surface,s.citation],durationSec:15});}
const stories=await read('stories');pack.learningContent={stories:stories.map(s=>({id:s.id,title:s.title,translation:s.translation,lines:s.lines.map(([text,transliteration,translation])=>({text,transliteration,translation})),requiredUnits:s.words.map(w=>{if(!lexical.has(w))throw Error(`Story ${s.id} missing ${w}`);return lexical.get(w)}),provenance:source})),languageFeatures:phonology};
const goals=[
 {id:'first-wish',title:'Express a simple wish.',description:'Greet someone and combine familiar words to express a wish and ask a yes/no question.',competencyIds:['hello.recognition','desire.production','negation.production','question.production']},
 {id:'first-introduction',title:'Introduce yourself.',description:'Say a name and identify yourself or another person.',competencyIds:[constructionId('name'),constructionId('identity'),constructionId('identity-negative')]},
 {id:'find-your-way',title:'Find your way.',description:'Describe where you are, ask where things are and say where you are going.',competencyIds:[constructionId('location'),constructionId('location-question'),constructionId('motion')]},
 {id:'everyday-needs',title:'Talk about everyday needs.',description:'Express preferences, ask what someone wants and describe basic states.',competencyIds:[constructionId('verb-object'),constructionId('like'),constructionId('what-object'),constructionId('adjective')]},
 {id:'shopping',title:'Buy something.',description:'Count objects, ask a price and point to a particular thing.',competencyIds:[constructionId('classifier-general'),constructionId('classifier-specific'),constructionId('demonstrative'),constructionId('price')]},
 {id:'plans',title:'Discuss your plans.',description:'Use time expressions, ask permission and propose activities together.',competencyIds:[constructionId('time-before-verb'),constructionId('permission'),constructionId('together')]},
 {id:'experiences',title:'Describe experiences.',description:'Express ongoing action, completed events, prior experience and negative events.',competencyIds:[constructionId('progressive'),constructionId('completed-le'),constructionId('negative-past'),constructionId('experience-guo')]},
 {id:'connections',title:'Connect your ideas.',description:'Compare people, express reasons and connect conditions to results.',competencyIds:[constructionId('comparison'),constructionId('superlative'),constructionId('reason-result'),constructionId('condition')]}
];pack.learningContent.milestones=goals;
// Situation-driven written replies. All alternatives are finite, authored forms.
// A different correct response may be outside the bank; the runtime abstains.
const contexts=await read('contextual');
for(const r of contexts){
 if(!pack.competencies.some(c=>c.id===r.skill))throw Error('Unknown contextual skill: '+r.skill);
 const answers=r.grammar?expandResponseGrammar(r.grammar):r.answers;
 if(!r.answers.every(a=>answers.includes(a)))throw Error('Grammar omitted canonical answer: '+r.id);
 // Keep the canonical example first for feedback and audio.
 exercise(`context.${r.id}`,[r.skill],r.intent,[...r.answers,...answers],r.hint,r.explanation,{type:'construct',durationSec:35,partition:r.partition,scenario:{setting:r.setting,partner:r.partner,topic:r.topic,...(r.reaction?{reaction:r.reaction,reactionMeaning:r.reactionMeaning,partnerMeaning:r.partnerMeaning}:{})},requiresCompetencies:r.requires,...(r.errors?{errorPatterns:r.errors}:{})});
}
// Contextual reading evidence stays separate from lexical recall and writing.
for(const r of await read('reading-checks')){
 const story=pack.learningContent.stories.find(s=>s.id===r.storyId);if(!story)throw Error('Unknown reading story');
 const id=`reading.${story.id}`;unit({id,kind:'text',form:story.title,gloss:story.translation,group:'reading',linguisticFeatures:{storyId:story.id}});
 const deps=story.requiredUnits.map(uid=>pack.competencies.find(c=>c.unitId===uid)?.id);if(deps.some(d=>!d))throw Error('Missing reading prerequisite');
 const c=skill(`${id}.comprehension`,id,'reading',`Understand: ${story.translation}`,deps,1.3);
 for(const [i,q] of r.questions.entries()){
  const display=q.lines.map(n=>`${n%2===0?'A':'B'}: ${story.lines[n].text}`).join('\n');
  exercise(`${id}.${i+1}`,[c],q.prompt,[q.answer],'Read both lines again; look for the reply.',q.why,{type:'recognize',choices:q.choices,display,durationSec:35,readingStoryId:story.id});
 }
}
const labSource=await read('speech-lab');buildCurriculum(pack);addTransferVariants(pack,labSource);addProductiveGrammar(pack,labSource);addAcquisitionCoaching(pack);const nextStage=addNextStage(pack,await rows('next-stage'),await read('next-constructions'),await read('next-stories'),labSource);addContextualRecall(pack,await read('contextual-recall'),labSource);addCoverageContrasts(pack,await read('coverage-contrasts'),labSource);addPatternTransfer(pack,await read('pattern-transfer'),labSource);const connected=addNextStage(pack,await rows('connected-stage'),await read('connected-constructions'),await read('connected-stories'),labSource,{version:'0.5.0',prefix:'connected',titles:['Relationships, work & routines','Travel, services & practical problems','Connecting ideas & explaining decisions']});
const bankCount=addLexicalBank(pack,await read('lexical-candidates'),labSource);
if(pack.units.filter(u=>u.kind==='lexeme').length!==2000)throw Error('Core vocabulary target mismatch');
const grammarExpansion=addNextStage(pack,await rows('grammar-support'),await read('expanded-constructions'),[],labSource,{version:'0.5.1',prefix:'expanded',titles:['Grammar prerequisites: time & people','Grammar prerequisites: objects & places','Expanded grammar: questions, aspect, complements & discourse']});
if(grammarExpansion.constructions!==86||pack.units.filter(u=>u.kind==='construction').length!==150)throw Error('Grammar target mismatch');
addBankContexts(pack,await read('bank-contexts'),labSource);
addExpandedBankContexts(pack,await read('expanded-contexts'),labSource);
addLexicalTransfer(pack,labSource,[...await read('bank-contexts'),...await read('expanded-contexts')]);
// Keep authored communicative grammar ahead of the large optional vocabulary expansion.
// Its existing prerequisite graph still brings in any needed bank words on demand.
const bankModules=pack.learningContent.curriculum.filter(m=>m.id.startsWith('bank-'));
pack.learningContent.curriculum=[...pack.learningContent.curriculum.filter(m=>!m.id.startsWith('bank-')),...bankModules];
const depthRows=await rows('core-depth-contexts');
addCoreDepth(pack,labSource,depthRows,[...await read('bank-contexts'),...await read('expanded-contexts')]);
const r43=reviseR43LexicalCues(pack);console.log('R43 EDITORIAL '+JSON.stringify({targets:r43.targets,changed:r43.changed.length}));
addR49Composition(pack,labSource);
const depth=addFullLexicalDepth(pack,labSource,{authored:depthRows,contextRows:[...await read('bank-contexts'),...await read('expanded-contexts')],reserve:await rows('core-reserve-draft'),newRows:await rows('r47-lexical-contexts'),applicationRows:await collectApplicationContexts()});await mkdir('work',{recursive:true});await writeFile('work/r47-lexical-depth.json',JSON.stringify(depth,null,2)+'\n');const {gaps:depthGaps,...depthSummary}=depth;console.log('R47 FULL LEXICAL DEPTH '+JSON.stringify({...depthSummary,remaining:depthGaps.length}));
// Second pass is additive: never reselect or remove an existing R47 cue.
const followupDepth=addFullLexicalDepth(pack,labSource,{reserve:await rows('core-reserve-draft'),newRows:await rows('r47b-lexical-contexts'),version:'0.5.8',prefix:'r47b',onlyNew:true});await writeFile('work/r47b-lexical-depth.json',JSON.stringify(followupDepth,null,2)+'\n');const {gaps:followupGaps,...followupSummary}=followupDepth;console.log('R47B LEXICAL DEPTH '+JSON.stringify({...followupSummary,remaining:followupGaps.length}));
addR49Combinations(pack,labSource);
const shortDepth=addFullLexicalDepth(pack,labSource,{reserve:await rows('core-reserve-draft'),newRows:await rows('r65-short-contexts'),version:'0.5.10',prefix:'r65',onlyNew:true,minTokens:2,minDeps:2});await writeFile('work/r65-lexical-depth.json',JSON.stringify(shortDepth,null,2)+'\n');const {gaps:shortGaps,...shortSummary}=shortDepth;console.log('R65 LEXICAL DEPTH '+JSON.stringify({...shortSummary,remaining:shortGaps.length}));
const situational=addSituationalCues(pack,labSource,await rows('r67-situations'));await writeFile('work/r67-situations.json',JSON.stringify(situational,null,2)+'\n');console.log('R67 SITUATIONAL '+JSON.stringify(situational));
const pairs=new Map([['哥哥',['弟弟','哥哥 is an older brother; 弟弟 is a younger brother.']],['弟弟',['哥哥','弟弟 is a younger brother; 哥哥 is an older brother.']],['姐姐',['妹妹','姐姐 is an older sister; 妹妹 is a younger sister.']],['妹妹',['姐姐','妹妹 is a younger sister; 姐姐 is an older sister.']],['贵',['便宜','贵 means expensive; 便宜 means inexpensive.']],['便宜',['贵','便宜 means inexpensive; 贵 means expensive.']],['远',['近','远 means far; 近 means near.']],['近',['远','近 means near; 远 means far.']],['快',['慢','快 means fast; 慢 means slow.']],['慢',['快','慢 means slow; 快 means fast.']],['左边',['右边','左边 means the left side; 右边 means the right side.']],['右边',['左边','右边 means the right side; 左边 means the left side.']],['前面',['后面','前面 means in front; 后面 means behind.']],['后面',['前面','后面 means behind; 前面 means in front.']],['买',['卖','买 means buy (mǎi); 卖 means sell (mài).']],['卖',['买','卖 means sell (mài); 买 means buy (mǎi).']],['昨天',['明天','昨天 is yesterday; 明天 is tomorrow.']],['明天',['昨天','明天 is tomorrow; 昨天 is yesterday.']],['饿',['渴','饿 is hungry; 渴 is thirsty.']],['渴',['饿','渴 is thirsty; 饿 is hungry.']],['里面',['外面','里面 means inside; 外面 means outside.']],['外面',['里面','外面 means outside; 里面 means inside.']]]);
const coreWave=addSituationalCues(pack,labSource,await rows('r69-core-situations'),{prefix:'r69',version:'0.5.12',contrasts:pairs});await writeFile('work/r69-situations.json',JSON.stringify(coreWave,null,2)+'\n');console.log('R69 SITUATIONAL '+JSON.stringify(coreWave));
const earlierTargets=new Set([...situational.targets,...coreWave.targets]);const remainingRows=(await rows('r71-situations')).filter(r=>!earlierTargets.has(r[0]));const r71=addSituationalCues(pack,labSource,remainingRows,{prefix:'r71',version:'0.5.13'});await writeFile('work/r71-situations.json',JSON.stringify(r71,null,2)+'\n');console.log('R71 SITUATIONAL '+JSON.stringify({tasks:r71.tasks,targets:r71.targets.length,skipped:r71.skipped}));
const r72=addGrammarDiagnosis(pack,labSource);await writeFile('work/r72-grammar.json',JSON.stringify(r72,null,2)+'\n');console.log('R72 GRAMMAR '+JSON.stringify(r72));
const r71b=addSituationalCues(pack,labSource,await rows('r71b-final-core'),{prefix:'r71b',version:'0.5.14',includeGreeting:true});await writeFile('work/r71b-final-core.json',JSON.stringify(r71b,null,2)+'\n');console.log('R71B SITUATIONAL '+JSON.stringify(r71b));
const greet=pack.units.find(u=>u.id==='hello'),greetSkill='hello.recognition';
if(greet&&r71b.targets.includes('你好')){
 const earlier=pack.exercises.find(e=>e.id==='r71b.situation.hello.1');if(!earlier)throw Error('Missing greeting base cue');
 const id='r71b.situation.hello.3';pack.exercises.push({...earlier,id,contextId:id,prompt:'You have just been introduced to someone at a meeting. Write the standard Mandarin greeting for hello in Hanzi.'});r71b.tasks++;
 await writeFile('work/r71b-final-core.json',JSON.stringify(r71b,null,2)+'\n');
}
if(greet&&r71b.targets.includes('你好')&&!pack.exercises.some(e=>e.guidedStage&&e.competencyIds.length===1&&e.competencyIds[0]===greetSkill)){
 pack.exercises.push({id:'r71b.greeting.scaffold',introducedVersion:'0.5.14',competencyIds:[greetSkill],requiresCompetencies:[greetSkill],type:'recognize',guidedStage:'recognize',display:'你好',transliteration:greet.transliteration,prompt:'What is the meaning of this greeting?',answers:['Hello'],choices:['Thank you','Hello','Goodbye'],hint:'Use this greeting when meeting someone.',explanation:'你好 · nǐ hǎo · Hello',durationSec:12,partition:'practice',contextId:'r71b.greeting.scaffold',provenance:pack.provenance});
}
const r74=addFullLexicalDepth(pack,labSource,{reserve:await rows('core-reserve-draft'),newRows:await rows('r74-contexts'),version:'0.5.14',prefix:'r74',onlyNew:true,minTokens:2,minDeps:2});await writeFile('work/r74-lexical-depth.json',JSON.stringify(r74,null,2)+'\n');const {gaps:r74gaps,...r74summary}=r74;console.log('R74 LEXICAL '+JSON.stringify({...r74summary,remaining:r74gaps.length}));
const r79=addFullLexicalDepth(pack,labSource,{reserve:await rows('core-reserve-draft'),newRows:await rows('r79-contexts'),version:'0.5.15',prefix:'r79',onlyNew:true,minTokens:2,minDeps:2});await writeFile('work/r79-lexical-depth.json',JSON.stringify(r79,null,2)+'\n');const {gaps:r79gaps,...r79summary}=r79;console.log('R79 LEXICAL '+JSON.stringify({...r79summary,remaining:r79gaps.length}));
// Excluded sources: content/mandarin/r93-contexts.tsv and r99-contexts.tsv are
// omitted per docs/MANDARIN-MIGRATION-EXCLUSIONS.md.
const r101=lexicalGapQueue(pack,labSource);await writeFile('work/r101-editorial-queue.json',JSON.stringify(r101,null,2)+'\n');const {queue:r101queue,...r101summary}=r101;console.log('R101 EDITORIAL '+JSON.stringify({...r101summary,next:r101queue.slice(0,100).map(({form,gloss,contexts})=>({form,gloss,contexts}))}));
// Held-out transfer probes are assessment items: added after all lessons exist, before the reserve is computed.
const transferProbes=addTransferProbes(pack,await rows('transfer-probes'),labSource);console.log('TRANSFER PROBES '+JSON.stringify(transferProbes));
const repairAudit=repairCoverage(pack);await writeFile('work/repair-coverage.json',JSON.stringify(repairAudit,null,2)+'\n');const {gaps:repairGaps,...repairSummary}=repairAudit;console.log('R64 REPAIR COVERAGE '+JSON.stringify({...repairSummary,remainingSkills:repairGaps.length,firstCoreGaps:repairGaps.filter(r=>r.core&&r.hanzi<3).slice(0,40).map(r=>[r.form,r.hanzi,r.local]),remainingCoreLocal:repairGaps.filter(r=>r.core&&r.local<3).map(r=>r.form)}));
const reserve=buildCoreReserve(pack,await rows('core-reserve-draft'),depthRows,labSource);await mkdir('work',{recursive:true});await writeFile('work/core-lexical-reserve.json',JSON.stringify(reserve,null,2)+'\n');console.log('R34 CORE RESERVE '+JSON.stringify({candidates:reserve.items.length,sourceRows:reserve.sourceRows,skips:reserve.skips,status:reserve.status}));
// All language-specific source data stays outside the universal runtime.
const coreIds=coreLexemes(pack),coreBy=new Map(pack.units.map(u=>[u.id,u])),reservedIds=new Set(reserve.items.map(i=>i.unitId));console.log('OL-04 COHORT '+JSON.stringify(coreIds));console.log('OL-04 MISSING RESERVE '+JSON.stringify(coreIds.filter(id=>!reservedIds.has(id)).map(id=>[coreBy.get(id).form,coreBy.get(id).gloss])));
// A review has to be able to count. Words whose only meaning check belongs to
// the first teaching pass (recorded as helped) get the same question unhelped.
{
 const words=new Set(pack.units.filter(u=>['lexeme','function','morpheme'].includes(u.kind)).map(u=>u.id));
 const checks=pack.exercises.filter(e=>e.partition==='practice'&&e.type==='recognize'&&e.choices&&e.competencyIds.length===1&&!e.probeFor?.length&&!e.scenario&&!e.readingStoryId);
 const plain=new Set(checks.filter(e=>!e.guidedStage).map(e=>e.competencyIds[0]));let added=0;
 for(const {guidedStage,...e} of checks.filter(e=>e.guidedStage)){
  const skill=e.competencyIds[0],unit=pack.competencies.find(c=>c.id===skill)?.unitId;
  if(plain.has(skill)||!words.has(unit))continue;
  const id=`check.meaning.${skill}`;pack.exercises.push({...e,id,contextId:id});plain.add(skill);added++;
 }
 console.log('REVIEW CHECKS added '+added);
}
// Base words that were filed as "extra" practice came after the whole HSK bank, so
// 和 or 知道 arrived at lesson 550 of 581. Lexeme-only extras are core lessons in their chapter.
// Off by default: the 128 words move into the audio cohort (first 500 core lexemes), and the
// audio snapshot does not cover them yet, so the production build's coverage gate fails.
if(process.env.OL_BASIC_WORDS_EARLY==='1'){
 const units=new Map(pack.units.map(u=>[u.id,u])),skills=new Map(pack.competencies.map(c=>[c.id,c.unitId]));
 let promoted=0;
 for(const m of pack.learningContent.curriculum)for(const l of m.lessons)if(l.extension&&l.competencyIds.length&&l.competencyIds.every(id=>units.get(skills.get(id))?.kind==='lexeme')){delete l.extension;promoted++}
 console.log('BASIC WORDS promoted '+promoted);
}
// Two words that share one English gloss (渴 and 口渴) are both right when a learner writes
// from meaning; without this, the other form was marked wrong.
{
 const lexemes=pack.units.filter(u=>u.kind==='lexeme'),unitOf=new Map(pack.competencies.map(c=>[c.id,c.unitId]));
 const byGloss=new Map();for(const u of lexemes){const k=u.gloss.trim().toLowerCase();byGloss.set(k,[...(byGloss.get(k)??[]),u.form])}
 let aliased=0;
 for(const e of pack.exercises){
  if(e.type!=='recall'||e.choices||e.partition!=='practice')continue;
  const unit=pack.units.find(u=>u.id===unitOf.get(e.competencyIds?.[0]));if(!unit||unit.kind!=='lexeme')continue;
  const alternates=(byGloss.get(unit.gloss.trim().toLowerCase())??[]).filter(f=>f!==unit.form&&!e.answers.includes(f));
  if(alternates.length){e.answers=[...e.answers,...alternates];aliased++}
 }
 console.log('SAME-GLOSS ANSWERS '+aliased);
}
// Words linked to each other: containment, shared characters and the drafted semantic table.
{const {addWordGraph}=await import('./mandarin-word-graph.mjs');await addWordGraph(pack)}
await writeFile('language-packs/mandarin.json',JSON.stringify(pack,null,2)+'\n');
const recordingTargets=[...pack.units.filter(u=>u.kind==='lexeme'||['desire','negation','question'].includes(u.id)).map(u=>({id:`audio.${u.id}`,text:u.form,citationPinyin:u.transliteration,kind:'lexical',sourceId:u.id})),...pack.learningContent.stories.flatMap(story=>story.lines.map((l,i)=>({id:`audio.story.${story.id}.${i+1}`,text:l.text,citationPinyin:l.transliteration,kind:'utterance',sourceId:story.id})))];
for(const group of [labSource.tones,labSource.phonemes,labSource.listening])for(const [id,text,citationPinyin] of group)recordingTargets.push({id:`audio.lab.${id}`,text,citationPinyin,kind:'utterance',sourceId:id});
appendPracticeAudio(pack,recordingTargets,labSource);
const queuePath='content/mandarin/recording-queue.json';const queueTemp=queuePath+'.'+process.pid+'.tmp';await writeFile(queueTemp,JSON.stringify({schemaVersion:1,language:'cmn-Hans',status:'recordings-not-yet-produced',requirements:{speakers:'Multiple independently reviewed native speakers; natural speed and dialect metadata',rights:'Obtain explicit permission and compatible redistribution license',format:'lossless master + compressed delivery; verify transcript and tone context'},targets:recordingTargets},null,2)+'\n');await rename(queueTemp,queuePath);
console.log(`Mandarin draft: ${lexRows.length+nextStage.words+connected.words+bankCount+grammarExpansion.words} new lexical entries, ${constructions.length+nextStage.constructions+connected.constructions+grammarExpansion.constructions} new constructions, ${characterRows.length} graphemes, ${pack.competencies.length} competencies, ${pack.exercises.length} exercises, ${stories.length+nextStage.stories+connected.stories} reading samples`);
