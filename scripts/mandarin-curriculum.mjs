// Curated communicative route plus complete supplementary skill coverage.
function promoteFoundations(pack){
 const ms=pack.learningContent.curriculum;
 const byForm=new Map(pack.units.filter(u=>u.kind==='lexeme'||u.kind==='prosody').map(u=>[u.form,u.id]));
 const byUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const groups=[
 ['sounds','tone-pinyin','tone-changes','Tone changes in speech','Recognize common tone changes before using connected speech.',['sandhi.third-third','sandhi.bu-fourth','sandhi.yi-fourth','sandhi.yi-non-fourth']],
 ['conversation','first-people','more-people','People around you','Talk about friends, family and groups.',['我们','你们','他们','朋友','同学','家人']],
 ['introductions','identity','personal-details','Introduce your family','Identify family members and talk about people.',['妈妈','爸爸','哥哥','姐姐','弟弟','妹妹','孩子','中国人','认识','高兴']],
 ['food','food','menu','Read a simple menu','Recognize everyday food and drinks.',['面包','鸡蛋','牛奶','果汁','水果','菜','肉','鱼','饺子','包子']],
 ['food','menu','food-needs','Describe food and needs','Talk about hunger, thirst and temperature.',['饿','渴','好吃','好喝','热','冷','辣','甜','需要','要']],
 ['everyday','abilities','routine','Your daily routine','Talk about ordinary daily actions.',['学习','工作','住','睡觉','起床','休息','听','读','做']],
 ['places','go','directions','Ask for directions','Understand location and directions.',['这里','那里','里面','外面','旁边','前面','后面','左边','右边','怎么','路','远','近']],
 ['places','directions','transport','Getting around','Use common transport and travel vocabulary.',['机场','车站','地铁站','地铁','火车','飞机','出租车','公交车','票','地图','酒店','护照','行李']],
 ['shopping','count','count-more','Numbers through ten','Count from zero to ten, including two.',['零','二','五','六','七','八','九','十','几']],
 ['shopping','count-more','prices','Larger numbers and money','Understand hundreds, thousands and currency units.',['百','千','万','块','元','价格','贵','便宜']],
 ['plans','time','daytime','Time of day','Tell the time and discuss parts of the day.',['早上','上午','中午','下午','晚上','点','半','分钟','小时','时候']],
 ['plans','daytime','calendar','Days and dates','Talk about dates and days of the week.',['星期','星期一','星期二','星期三','星期四','星期五','星期六','星期天','月','年','天','号','每天']],
 ];
 // Do not move a core skill from a previously authored lesson, except the already-existing
 // personal pronoun 我们, which remains in its original lesson if present.
 const core=new Set(ms.flatMap(m=>m.lessons.filter(l=>!l.extension).flatMap(l=>l.competencyIds)));
 for(const [mid,after,id,title,objective,items] of groups){
   const ids=items.map(k=>byUnit.get(byForm.get(k)??k)).filter(Boolean).filter(k=>!core.has(k));
   if(!ids.length)continue;
   const selected=new Set(ids);for(const m of ms)for(const l of m.lessons)if(l.extension)l.competencyIds=l.competencyIds.filter(k=>!selected.has(k));
   const m=ms.find(m=>m.id===mid);const i=m.lessons.findIndex(l=>l.id===after);
   // split large vocabulary batches into genuinely manageable lessons of at most six skills.
   const blocks=[];for(let j=0;j<ids.length;j+=6){const n=j/6;blocks.push({id:n?id+'-'+(n+1):id,title:n?title+' · '+(n+1):title,objective,competencyIds:ids.slice(j,j+6)})}
   // insert after all parts of predecessor.
   let end=i+1;while(end<m.lessons.length&&m.lessons[end].id.startsWith(after+'-')&&!m.lessons[end].extension)end++;
   m.lessons.splice(end,0,...blocks);ids.forEach(k=>core.add(k));
 }
 for(const m of ms)m.lessons=m.lessons.filter(l=>l.competencyIds.length);
}
function promoteIntegratedPractice(pack){
 const ms=pack.learningContent.curriculum;
 const groups=[
 ['sounds','tone-changes','character-shapes','Recognize basic character shapes',['char.4eba','char.53e3','char.65e5','char.6708','char.6728','char.6c34']],
 ['conversation','more-people','character-people','Recognize people and related shapes',['char.5973','char.5b50','char.597d','char.4f60','char.4ed6','char.5979']],
 ['introductions','personal-details','read-greeting','Read a first conversation',['reading.greeting']],
 ['food','preferences','read-food','Read an exchange at a café',['reading.cafe']],
 ['food','food-needs','character-food','Recognize mouth-related components',['char.559d','char.5403','char.5417']],
 ['places','transport','read-school','Read a dialogue at school',['reading.school']],
 ['shopping','buy','read-shopping','Read a shopping dialogue',['reading.shopping']],
 ['plans','together','read-plans','Read plans for tomorrow',['reading.plans']],
 ['experiences','experience','read-experience','Read about past experiences',['reading.experience']],
 ['everyday','routine','character-families','Recognize recurring character components',['char.660e','char.4f11','char.6797','char.68ee','char.95ee','char.5988']]
 ];
 const byUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 for(const [mid,after,id,title,items] of groups){
  const ids=items.map(x=>byUnit.get(x));if(ids.some(x=>!x))throw Error('Missing integrated competency '+id);
  for(const m of ms)for(const l of m.lessons)if(l.extension)l.competencyIds=l.competencyIds.filter(k=>!ids.includes(k));
  const m=ms.find(m=>m.id===mid),i=m.lessons.findIndex(l=>l.id===after);if(i<0)throw Error('Unknown predecessor '+after);
  let end=i+1;while(end<m.lessons.length&&m.lessons[end].id.startsWith(after+'-')&&!m.lessons[end].extension)end++;
  m.lessons.splice(end,0,{id,title,objective:title+'.',competencyIds:ids});
 }
 for(const m of ms)m.lessons=m.lessons.filter(l=>l.competencyIds.length);
}
export function buildCurriculum(pack){
 const units=new Map(pack.units.map(u=>[u.id,u])),skills=new Map(pack.competencies.map(s=>[s.id,s]));
 const lexical=pack.units.filter(u=>u.kind==='lexeme'||u.kind==='construction'&&u.transliteration&&/^\p{Script=Han}+$/u.test(u.form));
 const lex=new Map(lexical.map(u=>[u.form,u]));const byUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const modules=[
  {id:'sounds',title:'Sounds & tones',lessons:[]},
  {id:'conversation',title:'First conversation',lessons:[]},
  {id:'introductions',title:'Introduce yourself',lessons:[]},
  {id:'food',title:'Food & drinks',lessons:[]},
  {id:'everyday',title:'Everyday life',lessons:[]},
  {id:'places',title:'People & places',lessons:[]},
  {id:'shopping',title:'Shopping',lessons:[]},
  {id:'plans',title:'Time & plans',lessons:[]},
  {id:'experiences',title:'Experiences',lessons:[]},
  {id:'connected',title:'Connected conversation',lessons:[]}
 ];
 const used=new Set();
 const resolve=k=>skills.has(k)?k:byUnit.get(k)??byUnit.get(lex.get(k)?.id);
 function add(m,id,title,objective,items,extension=false){const ids=items.map(k=>{const v=resolve(k);if(!v)throw Error('Missing course item '+k);return v}).filter(k=>!used.has(k));if(!ids.length)return;ids.forEach(k=>used.add(k));modules[m].lessons.push({id,title,objective,competencyIds:ids,...(extension?{extension:true}:{})})}
 add(0,'first-greeting','Say hello','Recognize and use a greeting, thanks and goodbye.',['hello','谢谢','再见']);
 add(0,'tone-pinyin','Read pinyin tones','Distinguish the five written tone labels.',['tone.1','tone.2','tone.3','tone.4','tone.5']);
 add(1,'polite-replies','Be polite','Respond politely in a short exchange.',['请','对不起','没关系','不客气']);
 add(1,'first-people','Say I and you','Recognize who a sentence is about.',['我','你','他','她']);
 add(2,'names','Say your name','Introduce yourself using 叫.',['叫','名字','grammar.name']);
 add(2,'identity','Introduce someone','Say who someone is or is not.',['是','学生','老师','医生','grammar.identity','grammar.identity-negative']);
 add(3,'drinks','Ask for a drink','Express a wish using 想.',['水','茶','喝','desire']);
 add(3,'questions','Make requests and questions','Say what you do not want and ask a yes/no question.',['negation','question','咖啡']);
 add(3,'food','Talk about eating','Describe food and ask what somebody eats.',['吃','米饭','面条','什么','grammar.verb-object','grammar.what-object']);
 add(3,'preferences','Say what you like','Describe preferences and simple feelings.',['喜欢','很','忙','累','grammar.like','grammar.adjective']);
 add(4,'have','Talk about belongings','Say what you have or do not have.',['有','没','书','手机','电脑','grammar.possession','grammar.negative-possession']);
 add(4,'possessive','Say whose it is','Identify belongings with 的.',['的','grammar.possessive-de']);
 add(4,'abilities','Talk about abilities','Say what you can do.',['会','说','写','中文','grammar.skill-hui']);
 add(5,'location','Say where you are','Describe and ask about location.',['在','家','学校','医院','哪里','grammar.location','grammar.location-question']);
 add(5,'go','Say where you are going','Describe your destination.',['去','商店','北京','上海','grammar.motion']);
 add(6,'count','Count objects','Use common classifiers with numbers.',['一','两','三','四','个','本','杯','张','grammar.classifier-general','grammar.classifier-specific']);
 add(6,'buy','Ask the price','Point to objects and ask their price.',['这','那','多少','钱','买','grammar.demonstrative','grammar.price']);
 add(7,'time','Make a plan','Place time expressions before the action.',['今天','明天','昨天','现在','grammar.time-before-verb']);
 add(7,'permission','Ask permission','Ask whether you may do something.',['可以','坐','进','用','grammar.permission']);
 add(7,'together','Make plans together','Propose shared activities.',['我们','一起','grammar.together']);
 add(8,'now','Describe actions in progress','Describe what is happening now.',['正在','看','grammar.progressive']);
 add(8,'past','Describe past events','Talk about completed actions and things you did not do.',['了','grammar.completed-le','grammar.negative-past']);
 add(8,'experience','Describe experiences','Talk about things you have done before.',['过','grammar.experience-guo']);
 add(9,'compare','Compare things','Make comparisons and superlatives.',['比','最','高','大','grammar.comparison','grammar.superlative']);
 add(9,'connect','Explain your reasons','Express reasons and conditions.',['因为','所以','如果','就','grammar.reason-result','grammar.condition']);
 add(9,'more-patterns','Connect people and actions','Use also, all and negative commands.',['也','都','别','grammar.also','grammar.all','grammar.negative-command']);
 // Supplementary material is part of the complete course, but does not delay
 // the essential communicative route through the ten chapters.
 const groupModule={base:1,people:2,social:1,numbers:6,food:3,places:5,travel:5,time:7,actions:4,qualities:4,function:9,objects:4,grammar:9,characters:0,pinyin:0,reading:9};
 for(const [group,m] of Object.entries(groupModule)){const remaining=pack.competencies.filter(s=>!used.has(s.id)&&(units.get(s.unitId).group??'base')===group);for(let i=0;i<remaining.length;i+=5){const batch=remaining.slice(i,i+5);const title=group==='characters'?'Character workshop':group==='pinyin'?'Tone changes':group==='reading'?'Reading workshop':group[0].toUpperCase()+group.slice(1)+' practice';add(m,group+'-extra-'+(i/5+1),title+' '+(i/5+1),group==='characters'?'Recognize character shapes and practise writing them.':group==='reading'?'Read a short passage and answer questions.':'Extend your knowledge of '+group+' with related practice.',batch.map(s=>s.id),true)}}
 if(used.size!==pack.competencies.length)throw Error('Unassigned course skills: '+pack.competencies.filter(s=>!used.has(s.id)).map(s=>s.id).join(','));
 pack.learningContent.curriculum=modules;promoteFoundations(pack);promoteIntegratedPractice(pack);
 const original=[...pack.exercises],added=[];
 const randomize=(arr,id)=>{let x=2166136261;for(const c of id)x=Math.imul(x^c.charCodeAt(0),16777619)>>>0;const out=[...arr];for(let i=out.length-1;i>0;i--){x=(Math.imul(x,1664525)+1013904223)>>>0;const j=x%(i+1);[out[i],out[j]]=[out[j],out[i]]}return out};
 const ordered=[...lex.keys()].sort((a,b)=>b.length-a.length);
 function tokens(text,prompt){const name=prompt.match(/小[\p{Script=Han}]+/u)?.[0];const out=[];for(let s of text.match(/[\p{Script=Han}]+/gu)??[]){while(s){const k=name&&s.startsWith(name)?name:ordered.find(k=>s.startsWith(k));if(!k)return [];out.push(k);s=s.slice(k.length)}}return out}
 for(const u of lexical.filter(u=>u.kind==='lexeme'&&u.id!=='hello')){
  const id='guided.recognize.'+u.id,skill=byUnit.get(u.id);const distractors=[...new Set(lexical.filter(v=>v.id!==u.id&&v.gloss!==u.gloss&&v.group===u.group).map(v=>v.gloss)),...new Set(lexical.filter(v=>v.id!==u.id&&v.gloss!==u.gloss).map(v=>v.gloss))].filter((v,i,a)=>a.indexOf(v)===i);
  const choices=randomize([u.gloss,...randomize(distractors,id).slice(0,2)],id+'choice');
  added.push({id,competencyIds:[skill],type:'recognize',guidedStage:'recognize',display:u.form,transliteration:u.transliteration,prompt:'What does this word mean?',answers:[u.gloss],choices,hint:u.transliteration,explanation:u.form+' · '+u.transliteration+' · '+u.gloss,durationSec:12,partition:'practice',contextId:id,provenance:pack.provenance});
 }
 for(const s of pack.competencies){const u=units.get(s.unitId);if(u.kind!=='construction')continue;const e=original.find(e=>e.competencyIds.includes(s.id)&&e.type==='construct'&&e.partition!=='assessment'&&!e.scenario);if(!e)continue;const canonical=e.answers[0],parts=tokens(canonical,e.prompt);if(parts.length<2)continue;
  const id='guided.build.'+s.id;let tiles=randomize(parts,id);if(tiles.join('')===canonical)tiles=tiles.slice(1).concat(tiles[0]);added.push({id,competencyIds:[s.id],type:'construct',guidedStage:'build',tiles,prompt:e.prompt,answers:[canonical],hint:e.hint,explanation:e.explanation,durationSec:24,partition:'practice',contextId:id,provenance:pack.provenance});
 }
 pack.exercises.push(...added);
 return pack;
}
