// Authored, constrained combinations; never use held-out responses.
export function addProductiveGrammar(pack,lab){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'').toLowerCase();
 const occupied=new Set([...pack.exercises.flatMap(e=>e.answers.map(norm)),...pack.learningContent.stories.flatMap(s=>s.lines.map(l=>norm(l.text))),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]);
 const prompts=new Set(pack.exercises.map(e=>norm(e.prompt)));
 const units=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme').map(u=>[u.form,u]));
 const skillByUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id]));
 const skills=new Set(pack.competencies.map(s=>s.id));
 const out=[];
 function add(skill,words,english,why,alternates=[]){
  if(!skills.has(skill)||!words.every(w=>units.has(w))||!alternates.every(a=>a.every(w=>units.has(w))))throw Error('Unknown controlled tokens: '+skill+' '+words.join(' '));
  const answer=words.join(''),key=norm(answer),promptKey=norm(english);
  if(occupied.has(key)||prompts.has(promptKey))return;
  const answers=[answer,...alternates.map(a=>a.join('')).filter(a=>!occupied.has(norm(a)))].filter((a,i,all)=>all.indexOf(a)===i);
  for(const a of answers)occupied.add(norm(a));prompts.add(promptKey);
  const id='transfer.productive.'+skill+'.'+Array.from(answer).map(c=>c.codePointAt(0).toString(16)).join('-');
  const required=[...new Set([skill,...[words,...alternates].flat().map(w=>skillByUnit.get(units.get(w).id)).filter(Boolean)])];
  out.push({id,introducedVersion:'0.4.5',competencyIds:[skill],type:'construct',courseVariant:true,requiresCompetencies:required,prompt:english,answers,hint:why,explanation:why,durationSec:30,partition:'practice',contextId:id,provenance:pack.provenance});
 }
 const g=(name,...args)=>add('grammar.'+name+'.writing',...args);
 const persons=[['他','He','is','wants','likes','has','goes'],['她','She','is','wants','likes','has','goes'],['我','I','am','want','like','have','go']];
 for(const [s,en,be,want,like,have,go] of persons){
  for(const [drink,gloss] of [['咖啡','coffee'],['牛奶','milk'],['果汁','juice']]){
   add('negation.production',[s,'不','想','喝',drink],en+' '+(s==='我'?'do':'does')+' not want to drink '+gloss+'.','不 before 想 negates the wish, rather than the act of drinking.');
  }
  for(const [job,gloss] of [['学生','a student'],['老师','a teacher'],['医生','a doctor']]){
   g('identity',[s,'是',job],en+' '+be+' '+gloss+'.','Use 是 to identify a person with a noun phrase.');
   g('identity-negative',[s,'不','是',job],en+' '+be+' not '+gloss+'.','不 comes before 是 when denying an identity.');
  }
  for(const [obj,gloss] of [['手机','a phone'],['电脑','a computer'],['书','a book']])
   g('negative-possession',[s,'没','有',obj],en+' '+(s==='我'?'do':'does')+' not have '+gloss+'.','Use 没有 to express not having something.');
  for(const [v,obj,phrase] of [['吃','面条','eat noodles'],['喝','牛奶','drink milk'],['看','电影','watch a movie']]){
   const inflected=s==='我'?phrase:phrase.replace(/^(eat|drink|watch)/,x=>x==='watch'?'watches':x+'s');
   g('verb-object',[s,v,obj],en+' '+inflected+'.','In a basic statement use subject + verb + object.');
   g('progressive',[s,'正在',v,obj],en+' '+be+' '+({吃:'eating noodles',喝:'drinking milk',看:'watching a movie'}[v])+' right now (use 正在).','正在 before the verb marks an action in progress.');
   g('negative-past',[s,'没',v,obj],en+' did not '+phrase+'.','Use 没 or 没有 before the verb to deny a completed event; omit perfective 了.',[[s,'没','有',v,obj]]);
  }
  for(const [time,gloss] of [['明天','tomorrow'],['今天','today']])for(const [place,p] of [['医院','the hospital'],['公园','the park']])
   g('time-before-verb',[s,time,'去',place],en+' '+go+' to '+p+' '+gloss+'.','Time normally precedes the action. It can also precede the subject.',[[time,s,'去',place]]);
  for(const [place,p] of [['北京','Beijing'],['上海','Shanghai']])
   g('experience-guo',[s,'去','过',place],en+' '+(s==='我'?'have':'has')+' been to '+p+' before.','过 follows the verb to express past experience, not a particular dated event.');
  for(const [obj,p] of [['咖啡','coffee'],['电影','movies']])
   g('also',[s,'也','喜欢',obj],en+' also '+like+' '+p+'.','也 goes before the predicate.');
 }
 for(const [drink,gloss] of [['咖啡','coffee'],['牛奶','milk'],['果汁','juice']])
  add('question.production',['你','想','喝',drink,'吗'],'Do you want to drink '+gloss+'?','Add 吗 at the end of the statement to ask a yes/no question.');
 for(const [v,gloss] of [['吃','eat'],['喝','drink'],['买','buy'],['看','watch']])
  for(const [s,en,aux] of [['他','he','does'],['她','she','does']])
   g('what-object',[s,v,'什么'],'What '+aux+' '+en+' '+gloss+'?','Keep 什么 in the object position, after the verb.');
 for(const [s,en] of [['老师','the teacher'],['学生','the student'],['医生','the doctor'],['电脑','the computer']])
  g('location-question',[s,'在','哪里'],'Where is '+en+'?','哪里 replaces the location. Do not add 吗 to a question-word question.');
 for(const [n,en] of [['一','One'],['两','Two'],['三','Three']])for(const [clf,obj,singular,plural] of [['本','书','book','books'],['杯','咖啡','cup of coffee','cups of coffee'],['张','票','ticket','tickets']])
  g('classifier-specific',[n,clf,obj],en+' '+(n==='一'?singular:plural)+'.','Use the matching classifier: 本 for books, 杯 for cups, 张 for flat tickets.');
 for(const [p,en] of [['他','His'],['她','Her']])for(const [obj,gloss] of [['书','book'],['手机','phone'],['电脑','computer']])
  g('possessive-de',[p,'的',obj],en+' '+gloss+'.','Put 的 between the possessor and the thing possessed.');
 for(const [s,en] of [['我们','We'],['他们','They']])for(const [v,obj,phrase] of [['喝','茶','drink tea'],['喜欢','电影','like movies'],['吃','面条','eat noodles']])
  g('all',[s,'都',v,obj],en+' all '+phrase+'.','都 follows a plural subject and precedes its predicate.');
 for(const [v,obj,phrase] of [['用','电脑','use the computer'],['看','电影','watch a movie'],['喝','水','drink water']])
  g('permission',['我','可以',v,obj,'吗'],'May I '+phrase+'?','可以 before the action expresses permission; 吗 marks the yes/no question.',[['可以',v,obj,'吗']]);
 for(const [v,obj,phrase] of [['喝','牛奶','drink milk'],['吃','面条','eat noodles'],['买','书','buy a book']])
  g('negative-command',['别',v,obj],"Don't "+phrase+'.','Place 别 before the action in a negative command.');
 for(const [s,en] of [['我们','We'],['他们','They']])for(const [v,obj,phrase] of [['喝','茶','drink tea'],['看','电影','watch movies'],['去','公园','go to the park']])
  g('together',[s,'一起',v,obj],en+' '+phrase+' together.','一起 comes before the shared activity.');
 for(const [s,en] of [['他','He'],['她','She']])for(const [v,n,c,obj,phrase] of [['买','一','本','书','bought one book'],['喝','一','杯','咖啡','drank one cup of coffee'],['买','两','张','票','bought two tickets']])
  g('completed-le',[s,v,'了',n,c,obj],en+' '+phrase+'.','Post-verbal 了 marks a completed event in this context, not grammatical past tense.');
 for(const [s,en,be] of [['他','He','is'],['她','She','is']])for(const [o,pron] of [['我','me'],['你','you']])for(const [adj,gloss] of [['高','taller'],['忙','busier']])
  g('comparison',[s,'比',o,adj],en+' '+be+' '+gloss+' than '+pron+'.','比 introduces the standard of comparison; the adjective follows it.');
 pack.exercises.push(...out);return out;
}
