// R34 additive lexical practice. No previous exercise ID or cue is modified.
// Training contexts may reuse taught sentences; they are not independent assessment.
export function coreLexemes(pack){
 const units=new Map(pack.units.map(u=>[u.id,u])),skills=new Map(pack.competencies.map(s=>[s.id,s.unitId]));
 const lessons=pack.learningContent.curriculum.flatMap(m=>m.lessons);
 return [...new Set([...lessons.filter(l=>!l.extension),...lessons.filter(l=>l.extension)].flatMap(l=>l.competencyIds).map(id=>skills.get(id)).filter(id=>units.get(id)?.kind==='lexeme'))].slice(0,500);
}
export function addCoreDepth(pack,lab,authored,contextRows=[]){
 const version='0.5.5',norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const cohort=coreLexemes(pack),core=new Set(cohort),rank=new Map(cohort.map((id,i)=>[id,i]));
 const byId=new Map(pack.units.map(u=>[u.id,u])),bySkill=new Map(pack.competencies.map(s=>[s.id,s.unitId])),skill=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const words=new Map();for(const u of pack.units)if(u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme'&&skill.has(u.id)&&!words.has(u.form))words.set(u.form,u);
 const starts=new Map();for(const form of [...words.keys()].sort((a,b)=>b.length-a.length||a.localeCompare(b))){const a=starts.get(form[0])??[];a.push(form);starts.set(form[0],a)}
 function split(text){const out=[];for(let rest of text.match(/\p{Script=Han}+/gu)??[]){while(rest){const w=(starts.get(rest[0])??[]).find(w=>rest.startsWith(w));if(!w)return null;out.push(w);rest=rest.slice(w.length)}}return out}
 const rows=new Map(cohort.map(id=>[id,{typed:new Set(),contexts:new Set(),sentences:new Set()}]));
 const sources=new Map();
 function add(text,translation,kind){if(typeof text!=='string'||typeof translation!=='string'||!/^\p{Script=Han}/u.test(text)||!/^[\p{Script=Han}\p{P}\s]+$/u.test(text)||/\p{Script=Han}/u.test(translation)||!translation.trim()||text.length>90||translation.length>240||hidden.has(norm(text)))return;const key=norm(text);if(!sources.has(key))sources.set(key,{text,translation,kind});}
 for(const [text,meaning] of authored)add(text,meaning,'authored');
 for(const s of pack.learningContent.stories??[])for(const l of s.lines)add(l.text,l.translation,'story');
 for(const [,text,meaning] of contextRows)add(text,meaning,'context');
 for(const e of pack.exercises){
  if(e.partition==='assessment'||e.guidedStage||e.probeFor?.length)continue;
  if(e.scenario){add(e.scenario.partner,e.scenario.partnerMeaning,'dialogue');add(e.scenario.reaction,e.scenario.reactionMeaning,'dialogue')}
  // Only an explicit whole-sentence English translation task or controlled transfer.
  if(e.type==='construct'&&!e.scenario&&e.answers.length===1){
   const en=e.prompt.match(/^(.+?) Write in Hanzi using .+\.$/u)?.[1]??(e.courseVariant?e.prompt:undefined);
   if(en&&/^[A-Za-z]/.test(en)&&!/^\s*(Use|Write|Complete|Fill|Choose|Translate|Respond|Say|Ask)\b/i.test(en))add(e.answers[0],en,'translated-practice');
  }
  if(e.choices||e.type==='recognize')continue;
  for(const sid of e.competencyIds){const id=bySkill.get(sid),u=byId.get(id),r=rows.get(id);if(!r||!e.answers.some(a=>norm(a)===norm(u.form)))continue;
   r.typed.add(norm(e.prompt));
   if(e.immersiveCue||e.courseVariant||e.scenario){r.contexts.add(norm(e.prompt));if(e.prompt.includes('___'))r.sentences.add(norm(e.prompt.split('\n')[0].replace('___',u.form)))}
  }
 }
 const candidates=new Map(),skip={};
 for(const {text,translation,kind} of sources.values()){
  const full=split(text);if(!full||full.length<3||full.length>12)continue;
  for(const form of new Set(full)){
   const u=words.get(form),id=u.id,sid=skill.get(id),r=rows.get(id);
   if(!core.has(id)||!r||r.contexts.size>=2||hidden.has(norm(form))||text.split(form).length!==2||!u.gloss.trim()||/\p{Script=Han}/u.test(u.gloss)||r.sentences.has(norm(text)))continue;
   const [before,after]=text.split(form),left=split(before),right=split(after);
   if(!left||!right||[...left,...right].includes(form))continue;
   const deps=[...new Set([sid,...[...left,...right].map(w=>skill.get(words.get(w).id))])];
   if(deps.length<3)continue;
   const prompt=before+'___'+after+'\nSentence meaning: '+translation+'\nTarget word: '+u.gloss+'. Write in Hanzi.';
   if(prompt.includes(form))continue;
   // Prefer earlier-known vocabulary and varied neighbouring words.
   const dependencyRanks=[...left,...right].map(w=>rank.get(words.get(w).id)??700);
   const score=deps.length+Math.max(...dependencyRanks)*.007+(kind==='authored'?0:1)+text.length*.01;
   const signature=[...left,...right].filter(w=>!['我','你','他','她','我们','你们','他们','今天','明天','昨天','一','两','三','了','的','吗'].includes(w)).join('|');
   const a=candidates.get(id)??[];a.push({text,translation,kind,score,signature,prompt,deps});candidates.set(id,a);
  }
 }
 const contrasts=new Map([
 ['他',['她','他 refers to a male person in this written context; 她 refers to a female person. Both sound tā.']],
 ['她',['他','她 refers to a female person in this written context; 他 refers to a male person. Both sound tā.']],
 ['在',['再','在 marks location or an ongoing action; 再 means again or later. Both sound zài.']],
 ['再',['在','再 means again or later; 在 marks location or an ongoing action. Both sound zài.']],
 ['买',['卖','买 means buy (mǎi); 卖 means sell (mài). Distinguish the direction of the transaction and the tone.']],
 ['卖',['买','卖 means sell (mài); 买 means buy (mǎi). Distinguish the direction of the transaction and the tone.']],
 ['左边',['右边','左边 is the left side; 右边 is the right side.']],
 ['右边',['左边','右边 is the right side; 左边 is the left side.']],
 ['前面',['后面','前面 means in front; 后面 means behind.']],
 ['后面',['前面','后面 means behind; 前面 means in front.']],
 ['昨天',['明天','昨天 is yesterday; 明天 is tomorrow.']],
 ['明天',['昨天','明天 is tomorrow; 昨天 is yesterday.']],
 ['哥哥',['弟弟','哥哥 is an older brother; 弟弟 is a younger brother.']],
 ['弟弟',['哥哥','弟弟 is a younger brother; 哥哥 is an older brother.']],
 ['姐姐',['妹妹','姐姐 is an older sister; 妹妹 is a younger sister.']],
 ['妹妹',['姐姐','妹妹 is a younger sister; 姐姐 is an older sister.']],
 ['贵',['便宜','贵 means expensive; 便宜 means inexpensive.']],
 ['便宜',['贵','便宜 means inexpensive; 贵 means expensive.']],
 ]);
 const additions=[],counts={authored:0,story:0,context:0,dialogue:0,'translated-practice':0};
 for(const id of cohort){const u=byId.get(id),sid=skill.get(id),r=rows.get(id);
  const a=(candidates.get(id)??[]).sort((a,b)=>a.score-b.score||a.text.localeCompare(b.text));
  const used=new Set();let contrastSource;
  for(const c of a){
   if(r.contexts.size>=2)break;
   if(used.has(c.signature)||r.sentences.has(norm(c.text))||r.typed.has(norm(c.prompt)))continue;
   const eid='immersion.core-depth-v1.'+id+'.'+Array.from(norm(c.text)).map(x=>x.codePointAt(0).toString(16)).join('-');
   const pair=contrasts.get(u.form),contrast=pair&&words.has(pair[0])&&!hidden.has(norm(pair[0]))?{id:'core.contrast-v1.'+id,answers:[pair[0]],feedback:pair[1]}:undefined;
   if(contrast&&!contrastSource)contrastSource={c,contrast};
   additions.push({id:eid,introducedVersion:version,immersiveCue:true,competencyIds:[sid],requiresCompetencies:c.deps,type:'recall',prompt:c.prompt,answers:[u.form],hint:'Citation pinyin: '+u.transliteration,explanation:c.text+' · '+c.translation+' · '+u.form+' ('+u.transliteration+')',durationSec:25,partition:'practice',contextId:eid,provenance:pack.provenance,...(contrast?{errorPatterns:[contrast]}:{})});
   r.contexts.add(norm(c.prompt));r.typed.add(norm(c.prompt));r.sentences.add(norm(c.text));used.add(c.signature);counts[c.kind]++;
  }
  if(contrastSource){const {c,contrast}=contrastSource,eid=contrast.id+'.probe';const wrong=contrast.answers[0];additions.push({id:eid,introducedVersion:version,competencyIds:[sid],requiresCompetencies:c.deps,type:'recognize',prompt:'Which word matches the intended meaning? '+u.gloss,answers:[u.form],choices:rank.get(id)%2?[u.form,wrong]:[wrong,u.form],hint:contrast.feedback,explanation:contrast.feedback,durationSec:12,partition:'practice',contextId:eid,probeFor:[contrast.id],provenance:pack.provenance})}
  // Fill missing production opportunities with explicitly notation-based recall.
  // Never claim a citation-pinyin cue is contextual or independent testing.
  if(r.typed.size<2&&!hidden.has(norm(u.form))&&u.transliteration&&!/\p{Script=Han}/u.test(u.gloss)){
   const cues=['Write the Chinese characters for: '+u.gloss+'. Citation pinyin: '+u.transliteration+'.','Recall the taught Chinese word or expression for: '+u.gloss+'. Write in Hanzi.'];
   for(let i=0;i<cues.length&&r.typed.size<2;i++){const prompt=cues[i];if(r.typed.has(norm(prompt)))continue;const eid='core.form-recall-v1.'+id+'.'+i;additions.push({id:eid,introducedVersion:version,competencyIds:[sid],type:'recall',prompt,answers:[u.form],hint:u.transliteration,explanation:u.form+' · '+u.transliteration+' · '+u.gloss,durationSec:20,partition:'practice',contextId:eid,provenance:pack.provenance});r.typed.add(norm(prompt))}
  }
 }
 pack.exercises.push(...additions);
 console.log('R34 CORE DEPTH '+JSON.stringify({cohort:cohort.length,added:additions.length,contextual:counts,sources:sources.size,typed2:[...rows.values()].filter(r=>r.typed.size>=2).length,context1:[...rows.values()].filter(r=>r.contexts.size>=1).length,context2:[...rows.values()].filter(r=>r.contexts.size>=2).length,remaining:[...rows].filter(([,r])=>r.contexts.size<2).map(([id,r])=>[byId.get(id).form,r.contexts.size])}));
 return additions;
}
