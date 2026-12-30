/** One lesson, one step at a time: meet, hear, write, use, read. */
import type {Exercise,Pack} from '../../packages/language-ir/src/index.js';
import {evaluate} from '../../packages/learning-runtime/src/index.js';
import type {LessonScript,Step,Token,Word} from '../../packages/learner-experience/src/lesson-script.js';
import {pathTexts,pathTokens} from '../../packages/learner-experience/src/path-reading.js';
import {ReadingRun,type ReadingPassage} from '../../packages/learner-experience/src/reading-practice.js';
import {promptCard} from '../../packages/learner-experience/src/prompt-card.js';
import {mountTrace} from './trace.js';
import {esc,track} from './screens.js';
import {pinyinKey} from '../../packages/learning-runtime/src/pinyin.js';
import {RELATION_LABEL} from '../../packages/learner-experience/src/word-graph.js';

export type LessonHost={
 pack:Pack;script:LessonScript;
 play:(text:string,done?:()=>void)=>void;stop:()=>void;
 /** Characters drawn with their tones. */
 stack:(form:string,pinyin:string)=>string;
 note:(forms:string[],here:string)=>string;
 record:(exercise:Exercise,response:string,assisted:boolean,ms:number)=>void;
 /** Whether this learner asked for character tiles in place of typing. */
 tiles:{get:()=>boolean;set:(on:boolean)=>void};
 passage:(textId:string)=>ReadingPassage|undefined;
 finishReading:(run:ReadingRun)=>void;
 /** Called once at the end; returns the lesson that follows, if any. */
 next:()=>{title:string;open:()=>void}|undefined;
 closed:(finished:boolean,activeMs:number)=>void;
 /** A word or sentence taken apart, shown over the lesson. */
 breakdown:(form:string)=>void;
 /** Where the learner stands on the path, once this lesson is behind them. */
 standing:()=>{chapter:string;done:number;total:number}|undefined;
};

const icon=(d:string)=>`<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const speaker=icon('M4 9.5h3l5-4v13l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11');
const cross=icon('M6 6l12 12M18 6L6 18');
const TONES=[['妈','mā','mum','M3 5h22'],['麻','má','numb','M3 13L25 3'],['马','mǎ','horse','M3 6l8 8 14-11'],['骂','mà','scold','M3 3l22 11']] as const;
const contour=(n:number)=>`<svg class="t${n+1}" viewBox="0 0 28 16" aria-hidden="true"><path d="${TONES[n][3]}"/></svg>`;
const NAMES:Record<string,string>={小明:'Xiaoming',小红:'Xiaohong',豆豆:'Doudou',老王:'Old Wang',王大爷:'Grandpa Wang'};
const linked=icon('M12 7v4M12 11l-6 6M12 11l6 6M12 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4z');
const breakButton=(form:string)=>`<button type="button" class="lp-break" data-break="${esc(form)}">${linked}<span>Break it down</span></button>`;
const hanOnly=(text:string)=>text.replace(/[^\p{Script=Han}]/gu,'');
const tokenRow=(tokens:readonly Token[],blank=-1)=>`<span class="lp-tokens">${tokens.map((t,i)=>i===blank?'<span class="lp-token blank"><small>&nbsp;</small><b>＿</b><small>&nbsp;</small></span>':`<span class="lp-token${t.fixed?' fixed':''}"><small>${esc(t.pinyin)}</small><b lang="zh-Hans">${esc(t.form)}</b><small>${esc(t.gloss.split(/[;(]/u)[0].trim())}</small></span>`).join('')}</span>`;
const big=(label:string,attrs='data-go',disabled=false)=>`<button type="button" class="primary big" ${attrs}${disabled?' disabled':''}>${label}</button>`;
const listenButton=(text:string,label='Listen')=>`<button type="button" class="lp-listen" data-say="${esc(text)}">${speaker}<span>${label}</span></button>`;
/* "I am busy (use 很).": the hint is the word to use, shown apart from the sentence. */
const englishWithUse=(english:string)=>{const m=english.match(/^(.*?)\s*\(use (.+?)\)([.?!]?)$/u);return m?`${esc(m[1]+m[3])} <small class="lp-use">Use <span lang="zh-Hans">${esc(m[2])}</span></small>`:esc(english)};
const rotate=<T,>(items:readonly T[],by:number)=>items.map((_,i)=>items[(i+by)%items.length]);

export function openLesson(host:LessonHost){
 const {script,pack}=host,dialog=document.createElement('dialog');
 dialog.className='explorer lesson-player';dialog.setAttribute('aria-label',script.title);
 document.body.append(dialog);
 let at=0,finished=false,started=Date.now(),timer:number|undefined,open=true,active=0;
 /* words this lesson showed the learner can produce or recognise unaided */
 const gained=new Map<string,'wrote'|'knew'>();
 /* a screen left alone counts for two minutes at most */
 const count=()=>{active+=Math.min(Date.now()-started,120000);started=Date.now()};
 const q=<T extends Element>(s:string)=>dialog.querySelector<T>(s)!;
 const all=<T extends Element>(s:string)=>Array.from(dialog.querySelectorAll<T>(s));
 const silence=()=>{window.clearTimeout(timer);host.stop()};
 const end=()=>{if(!open)return;open=false;if(!finished)count();silence();window.removeEventListener('hashchange',end);if(dialog.open)dialog.close();dialog.remove();host.closed(finished,active)};
 window.addEventListener('hashchange',end);dialog.addEventListener('close',end);
 const say=(text:string,done?:()=>void)=>{silence();host.play(text,done)};

 const bindBreaks=()=>all<HTMLElement>('[data-break]').forEach(b=>b.onclick=()=>{silence();host.breakdown(b.dataset.break!)});
 /** The frame every step sits in. */
 const frame=(body:string,foot='')=>{
  const done=Math.round(at/script.steps.length*100);
  dialog.innerHTML=`<header class="lp-top"><button type="button" class="icon-btn" data-close aria-label="Leave the lesson">${cross}</button><div class="meter" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${done}"><i style="width:${done}%"></i></div></header><div class="lp-body">${body}</div><div class="lp-foot">${foot}</div>`;
  q<HTMLButtonElement>('[data-close]').onclick=end;
  all<HTMLElement>('[data-say]').forEach(b=>b.onclick=()=>say(b.dataset.say!));
  bindBreaks();dialog.scrollTop=0;
 };
 const go=()=>{silence();count();at++;if(at<script.steps.length)render(script.steps[at]);else finale()};
 const onGo=()=>{const b=dialog.querySelector<HTMLButtonElement>('[data-go]');if(b){b.onclick=go;b.focus({preventScroll:true})}};
 const later=(ms:number)=>{window.clearTimeout(timer);timer=window.setTimeout(()=>{if(open)go()},ms)};
 /** The way on after a right answer, with what there is to know about it. */
 const carryOn=(html:string,form='')=>{const foot=q('.lp-foot');foot.innerHTML=`<div class="lp-verdict" role="status">${html}</div>${form?breakButton(form):''}${big('Continue')}`;bindBreaks();onGo()};

 /** Pick one of a few; wrong picks stay marked and can be tried again. */
 const choose=(right:string,then:(firstTry:boolean,response:string)=>void)=>{
  let tried='';
  all<HTMLButtonElement>('[data-pick]').forEach(b=>b.onclick=()=>{
   const value=b.dataset.pick!;if(!tried)tried=value;
   if(value!==right){b.dataset.result='incorrect';b.disabled=true;return}
   b.dataset.result='correct';all<HTMLButtonElement>('[data-pick]').forEach(x=>x.disabled=true);then(tried===right,tried);
  });
 };
 const choices=(items:readonly (readonly [value:string,label:string])[],cls='')=>`<div class="lp-choices ${cls}">${items.map(([v,label])=>`<button type="button" class="choice" data-pick="${esc(v)}">${label}</button>`).join('')}</div>`;

 type Task={head:string;spoken:string;after:string;form:string;done:(response:string,firstTry:boolean)=>void};
 /** Tiles tapped into place: characters for a word, words for a sentence. */
 const compose=(task:Task,solution:readonly string[],tiles:readonly string[],accept:(joined:string)=>boolean)=>{
  let picked:number[]=[],first='';
  frame(`${task.head}<div class="lp-slots" role="status" aria-label="Your answer" lang="zh-Hans"></div><div class="lp-tiles">${tiles.map((t,i)=>`<button type="button" data-tile="${i}" lang="zh-Hans">${esc(t)}</button>`).join('')}</div>`,`<button type="button" class="textbutton" data-show>Show me</button>`);
  const draw=(mark='')=>{
   q<HTMLElement>('.lp-slots').dataset.result=mark;
   q('.lp-slots').innerHTML=solution.map((_,i)=>`<button type="button" data-slot="${i}" ${picked[i]===undefined?'disabled':''}>${picked[i]===undefined?'':esc(tiles[picked[i]])}</button>`).join('');
   all<HTMLButtonElement>('[data-tile]').forEach(b=>b.disabled=picked.includes(Number(b.dataset.tile))||mark==='correct');
   all<HTMLButtonElement>('[data-slot]').forEach(b=>b.onclick=()=>{if(mark==='correct')return;picked.splice(Number(b.dataset.slot),1);draw()});
  };
  const solved=(response:string)=>{draw('correct');task.done(first||response,!first);say(task.spoken);carryOn(task.after,task.form)};
  all<HTMLButtonElement>('[data-tile]').forEach(b=>b.onclick=()=>{
   if(picked.length>=solution.length)picked=[];
   picked.push(Number(b.dataset.tile));draw();
   if(picked.length<solution.length)return;
   const response=picked.map(i=>tiles[i]).join('');
   if(accept(response)){solved(response);return}
   if(!first)first=response;draw('incorrect');
   timer=window.setTimeout(()=>{picked=[];draw()},700);
  });
  q<HTMLButtonElement>('[data-show]').onclick=()=>{
   window.clearTimeout(timer);picked=[];
   for(const piece of solution){const free=tiles.findIndex((t,i)=>t===piece&&!picked.includes(i));picked.push(free>=0?free:tiles.indexOf(piece))}
   if(!first)first=' ';solved(solution.join(''));
  };
  draw();
 };
 /** Writing with nothing to copy from. Only the first answer is kept. */
 const typed=(task:Task,placeholder:string,right:(response:string)=>boolean,tilesInstead:()=>void)=>{
  frame(`${task.head}<form class="lp-type"><input type="text" aria-label="Your answer" placeholder="${placeholder}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done"><button type="submit" class="lp-listen">Check</button></form><p class="small lp-status" role="status"></p>`,`<button type="button" class="textbutton" data-tiles>Use tiles instead</button>`);
  let tried=false;
  q<HTMLButtonElement>('[data-tiles]').onclick=()=>{host.tiles.set(true);tilesInstead()};
  q<HTMLFormElement>('.lp-type').onsubmit=event=>{
   event.preventDefault();const input=q<HTMLInputElement>('.lp-type input'),response=input.value.trim();if(!response)return;
   const ok=right(response),firstTry=!tried;
   if(firstTry){tried=true;task.done(response,ok)}
   if(!ok){q('.lp-status').textContent='Not that one. Try again, or use tiles.';input.select();return}
   input.disabled=true;q<HTMLButtonElement>('.lp-type button').disabled=true;q('.lp-status').textContent='';say(task.spoken);carryOn(task.after,task.form);
  };
 };

 const render=(step:Step)=>{
  switch(step.kind){
  case 'sounds':
   frame(`<h2>The tune is part of the word</h2><p>Mandarin has four tones. The same sound with another tone is another word. Tap each one.</p><div class="lp-tones">${TONES.map(([zh,py,en],n)=>`<button type="button" data-say="${zh}">${contour(n)}<strong>${py}</strong><span lang="zh-Hans">${zh}</span><small>${en}</small></button>`).join('')}</div>`,big('I hear it'));onGo();break;
  case 'ear':
   frame(`<h2>Which one is this?</h2>${listenButton('马','Play again')}${choices([['mā',`${contour(0)}<strong>mā</strong><small>stays high</small>`],['mǎ',`${contour(2)}<strong>mǎ</strong><small>dips low</small>`]],'two')}`);
   choose('mǎ',()=>{carryOn('<strong>Yes: mǎ, horse.</strong><span>You will pick up tones word by word.</span>')});say('马');break;
  case 'writing':
   frame(`<h2>Characters, not letters</h2><p>Each character is one syllable with its own meaning. The small Latin spelling, pinyin, tells you how to say it.</p><div class="lp-glyphs">${[['人','rén','person'],['口','kǒu','mouth'],['木','mù','tree']].map(([zh,py,en])=>`<button type="button" data-say="${zh}"><small>${py}</small><b lang="zh-Hans">${zh}</b><span>${en}</span></button>`).join('')}</div>`,big('Teach me a word'));onGo();break;
  case 'meet':{
   const w=step.word,links=(w.links??[]).map(l=>`<span><b lang="zh-Hans">${esc(l.form)}</b> ${RELATION_LABEL[l.relation]}${l.char?` (${esc(l.char)})`:''}</span>`);
   frame(`<p class="lp-label">New word</p>${host.stack(w.form,w.pinyin)}<h2>${esc(w.gloss)}</h2>${listenButton(w.form)}${links.length?`<ul class="lp-links" aria-label="Linked words">${links.map(l=>`<li>${l}</li>`).join('')}</ul>`:''}${w.characters.length?`<ul class="lp-parts">${w.characters.map(c=>`<li><b lang="zh-Hans">${esc(c.char)}</b><span><strong>${esc(c.pinyin)}</strong> ${esc(c.meaning)}${c.parts?`<small>${esc(c.parts)}</small>`:''}</span></li>`).join('')}</ul>`:''}${host.note([w.form,...Array.from(w.form)],script.lessonId+':'+w.form)}`,`${breakButton(w.form)}${big('Got it')}`);onGo();say(w.form);break}
  case 'trace':{
   const chars=Array.from(step.word.form).filter(c=>/\p{Script=Han}/u.test(c)),at=chars.indexOf(step.char)+1;
   /* a longer word says which of its characters this is */
   const where=chars.length>1&&at>0?`<p>Character ${at} of ${chars.length} in <b lang="zh-Hans">${esc(step.word.form)}</b> · ${esc(step.word.gloss)}</p>`:'';
   frame(`<p class="lp-label">Your turn to write</p><h2><span lang="zh-Hans">${esc(step.char)}</span> stroke by stroke</h2>${where}<p>Start at the number and follow the line.</p><div class="lp-trace"></div>`,`<button type="button" class="textbutton" data-go>Skip</button>`);
   onGo();const foot=q('.lp-foot');
   void mountTrace(q<HTMLElement>('.lp-trace'),step.char,{onDone:()=>{if(!foot.isConnected)return;foot.innerHTML=big('Continue');onGo()}});break}
  case 'listen':
   frame(`<h2>What did you hear?</h2>${listenButton(step.word.form,'Play again')}${choices(step.options.map(o=>[o.form,esc(o.gloss)] as const))}`);
   choose(step.word.form,()=>carryOn(`<strong lang="zh-Hans">${esc(step.word.form)}</strong><span>${esc(step.word.pinyin)} · ${esc(step.word.gloss)}</span>`));say(step.word.form);break;
  case 'match':{
   let chosen:HTMLButtonElement|null=null,left=step.words.length;
   frame(`<h2>Put them in pairs</h2><div class="lp-match"><div>${step.words.map(w=>`<button type="button" class="choice" data-form="${esc(w.form)}" lang="zh-Hans">${esc(w.form)}</button>`).join('')}</div><div>${rotate(step.words,1).map(w=>`<button type="button" class="choice" data-meaning="${esc(w.form)}">${esc(w.gloss)}</button>`).join('')}</div></div>`);
   all<HTMLButtonElement>('[data-form]').forEach(b=>b.onclick=()=>{all<HTMLElement>('[data-form]').forEach(x=>x.removeAttribute('aria-pressed'));all<HTMLElement>('[data-result="incorrect"]').forEach(x=>delete x.dataset.result);chosen=b;b.setAttribute('aria-pressed','true');say(b.dataset.form!)});
   all<HTMLButtonElement>('[data-meaning]').forEach(b=>b.onclick=()=>{
    if(!chosen)return;
    if(chosen.dataset.form!==b.dataset.meaning){b.dataset.result='incorrect';return}
    all<HTMLElement>('[data-result="incorrect"]').forEach(x=>delete x.dataset.result);
    for(const x of [chosen,b]){x.dataset.result='correct';x.disabled=true}chosen=null;
    if(!--left)carryOn('<strong>All paired.</strong>');
   });break}
  case 'write':case 'dictation':{
   const w=step.word,e=step.exercise,card=promptCard(e.prompt),han=/\p{Script=Han}/u,heard=step.kind==='dictation';
   const label=step.review?'<p class="lp-label">Review</p>':'';
   const head=heard?`${label}<h2>Write what you hear</h2>${listenButton(w.form,'Play again')}`:`${label}<h2${han.test(card.ask)?' lang="zh-Hans"':''}>${esc(card.ask)}</h2>${card.note?`<p>${esc(card.note)}</p>`:''}`;
   const after=`<strong lang="zh-Hans">${esc(w.form)}</strong><span>${esc(w.pinyin)} · ${esc(w.gloss)}</span>`;
   const answers=heard?[w.form]:[w.form,...e.answers.filter(a=>han.test(a))];
   let logged=false;
   /* hearing the word, or having its characters offered, is help */
   const log=(response:string,helped:boolean,ok:boolean)=>{if(logged)return;logged=true;if(ok&&!helped)gained.set(w.form,'wrote');void host.record(e,response,helped,Date.now()-started)};
   const task={head,spoken:w.form,after,form:w.form};
   const withTiles=()=>{
    compose({...task,done:(response,ok)=>log(response,true,ok)},Array.from(hanOnly(w.form)),step.tiles,joined=>answers.some(a=>hanOnly(a)===joined));
    if(!step.typed&&!step.review)return;
    q('.lp-foot').insertAdjacentHTML('beforeend','<button type="button" class="textbutton" data-type>Type it instead</button>');
    q<HTMLButtonElement>('[data-type]').onclick=()=>{host.tiles.set(false);keyboard()};
   };
   const keyboard=()=>{
    const latin=!heard&&e.answers.some(a=>!han.test(a));
    typed({...task,done:(response,ok)=>log(response,heard,ok)},latin?'Characters or pinyin':'Chinese characters',response=>heard?hanOnly(response)===hanOnly(w.form):evaluate(pack,e,response,true),withTiles);
    if(heard)say(w.form);
   };
   if(step.typed&&!host.tiles.get())keyboard();else{withTiles();if(heard)say(w.form)}break}
  case 'hand':{
   const w=step.word;
   frame(`<p class="lp-label">Write it by hand, from memory</p><h2>${esc(step.char)===w.form?esc(w.gloss):`The ${Array.from(w.form).indexOf(step.char)===0?'first':'next'} character of “${esc(w.gloss)}”`}</h2><p>${esc(w.pinyin)}</p><div class="lp-trace"></div>`,`<button type="button" class="textbutton" data-go>Skip</button>`);
   onGo();const foot=q('.lp-foot');
   void mountTrace(q<HTMLElement>('.lp-trace'),step.char,{memory:true,onDone:()=>{if(!foot.isConnected)return;carryOn(`<strong lang="zh-Hans">${esc(w.form)}</strong><span>${esc(w.pinyin)} · ${esc(w.gloss)}</span>`,w.form)}});break}
  case 'read':{
   /* wrong answers come from this lesson's words, so the pick takes some thought */
   const w=step.word,answer=step.exercise.answers[0],same=(a:string,b:string)=>a.toLowerCase()===b.toLowerCase();
   const near=rotate(script.words.map(x=>x.gloss),at%Math.max(1,script.words.length));
   /* a word that looks alike or means the opposite is the fairest wrong answer */
   const contrast=(w.links??[]).filter(l=>l.relation==='antonym'||l.relation==='shares-character').map(l=>l.gloss);
   const wrong=[...new Set([...contrast,...near,...step.exercise.choices??[]])].filter(g=>!same(g,answer)&&!same(g,w.gloss)).slice(0,2);
   const list=[answer,...wrong];
   frame(`<h2>${step.review?'Review':'Now without help'}</h2><p class="lp-hanzi" lang="zh-Hans">${esc(w.form)}</p><p>What does it mean?</p>${choices(rotate(list,at%list.length).map(c=>[c,esc(same(c,w.gloss)?w.gloss:c)] as const))}`);
   choose(answer,(firstTry,response)=>{if(firstTry&&step.review)gained.set(w.form,'knew');void host.record(step.exercise,response,false,Date.now()-started);say(w.form);carryOn(`<strong>${esc(w.pinyin)}</strong><span>${esc(w.gloss)}</span>`,w.form)});break}
  case 'scene':{
   let turn=0;
   const show=(choosing=!step.typed)=>{
    const t=step.scene.turns[turn];
    const top=`<p class="lp-label">${esc(step.scene.title)} · ${turn+1} of ${step.scene.turns.length}</p><p class="lp-what">${esc(t.what)}</p>${t.say?`<button type="button" class="lp-bubble" data-say="${esc(t.say[0])}"><b lang="zh-Hans">${esc(t.say[0])}</b><small>${esc(t.say[1])} · ${esc(t.say[2])}</small></button>`:''}`;
    const onward=()=>{
     say(t.replies[0]);
     q('.lp-foot').innerHTML=`${breakButton(t.replies[0])}${big('Continue','data-turn')}`;bindBreaks();
     const next=q<HTMLButtonElement>('[data-turn]');next.focus({preventScroll:true});
     next.onclick=()=>{if(++turn<step.scene.turns.length){silence();show()}else go()};
    };
    if(choosing){
     frame(`${top}<p class="small">What do you say?</p>${choices(rotate(t.replies,turn%3).map(r=>[r,`<span lang="zh-Hans">${esc(r)}</span>`] as const),'reply')}`);
     choose(t.replies[0],onward);
    }else{
     frame(`${top}<form class="lp-type"><input type="text" aria-label="Your reply" lang="zh-Hans" placeholder="Your reply in characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button type="submit" class="lp-listen">Reply</button></form><p class="small lp-status" role="status"></p>`,`<button type="button" class="textbutton" data-choices>Show the choices</button>`);
     q<HTMLButtonElement>('[data-choices]').onclick=()=>show(true);
     q<HTMLFormElement>('.lp-type').onsubmit=event=>{
      event.preventDefault();const input=q<HTMLInputElement>('.lp-type input');if(!input.value.trim())return;
      if(hanOnly(input.value)!==hanOnly(t.replies[0])){q('.lp-status').textContent='Not quite what fits here.';input.select();return}
      input.disabled=true;q<HTMLButtonElement>('.lp-type button').disabled=true;q('.lp-status').textContent='';onward();
     };
    }
    if(t.say)say(t.say[0]);
   };
   show();break}
  case 'pattern':{
   const fixed=step.examples.some(x=>x.tokens.some(t=>t.fixed));
   /* lead with the word that carries the pattern, then what it does */
   const key=[...new Set(step.examples[0].tokens.filter(t=>t.fixed).map(t=>t.form))].join(' … ');
   frame(`<p class="lp-label">A new way to build a sentence</p><h2>${key?`<span lang="zh-Hans">${esc(key)}</span> · `:''}${esc(step.gloss.charAt(0).toUpperCase()+step.gloss.slice(1))}</h2><div class="lp-examples">${step.examples.map(x=>`<button type="button" class="lp-example" data-say="${esc(x.zh)}">${tokenRow(x.tokens)}<span>${englishWithUse(x.english)}</span></button>`).join('')}</div>${fixed?'<p>The marked word is the pattern. Change the others to say something else.</p>':''}`,big('My turn'));onGo();say(step.examples[0].zh);break}
  case 'check':{
   const e=step.exercise;
   frame(`<p class="lp-label">Check</p>${e.display?`<p class="lp-display" lang="zh-Hans">${esc(e.display)}</p>`:''}<h2>${esc(e.prompt)}</h2>${choices((e.choices??[]).map(c=>[c,esc(c)] as const))}`);
   choose(e.answers[0],(firstTry,response)=>{void host.record(e,response,false,Date.now()-started);carryOn(esc(e.explanation??''))});break}
  case 'context':{
   frame(`<p class="lp-label">In a sentence</p><h2>The words in use</h2><div class="lp-examples">${step.lines.map(x=>`<button type="button" class="lp-example" data-say="${esc(x.zh)}"><span class="lp-zh" lang="zh-Hans">${esc(x.zh).replace(esc(x.word),`<mark class="lp-hit">${esc(x.word)}</mark>`)}</span><span>${esc(x.english)}</span></button>`).join('')}</div><p class="small">Tap a sentence to hear it.</p>`,big('Got it'));onGo();say(step.lines[0].zh);break}
  case 'build':case 'gap':{
   const x=step.sentence,e=step.exercise,gap=step.kind==='gap'?step:undefined;
   const solution=gap?[x.tokens[gap.at].form]:x.tokens.map(t=>t.form),whole=solution.join('');
   const head=`<h2>${gap?'Fill the gap':'Say it in Chinese'}</h2><p class="lp-what">${esc(x.english)}</p>${gap?tokenRow(x.tokens,gap.at):''}`;
   const after=`<strong lang="zh-Hans">${esc(x.zh)}</strong><span>${esc(x.tokens.map(t=>t.pinyin).join(' '))}</span>`;
   let logged=false;
   const log=(response:string,helped:boolean)=>{if(logged)return;logged=true;void host.record(e,response,helped,Date.now()-started)};
   const task={head,spoken:x.zh,after,form:x.zh};
   const withTiles=()=>{
    compose({...task,done:response=>log(response,true)},solution,step.tiles,joined=>joined===whole);
    if(!step.typed)return;
    q('.lp-foot').insertAdjacentHTML('beforeend','<button type="button" class="textbutton" data-type>Type it instead</button>');
    q<HTMLButtonElement>('[data-type]').onclick=()=>{host.tiles.set(false);keyboard()};
   };
   const sound=(value:string)=>pinyinKey(value);
   const keyboard=()=>typed({...task,done:response=>log(response,!!gap)},gap?'The missing word':'Your sentence',
    response=>gap?hanOnly(response)===whole||!!sound(response)&&sound(response)===sound(x.tokens[gap.at].pinyin):hanOnly(response)===x.zh||evaluate(pack,e,response,true),withTiles);
   if(step.typed&&!host.tiles.get())keyboard();else withTiles();break}
  case 'story':{
   const text=pathTexts.find(t=>t.id===step.textId),passage=host.passage(step.textId);
   if(!text||!passage){go();break}
   const intro=()=>{
    frame(`<p class="lp-label">Read it yourself</p><h2 lang="zh-Hans">${esc(text.title)}</h2><p>A short scene made of words you have met. Play a line, read it, and tap it if you want the meaning.</p><p class="small">Names: ${text.names.map(n=>`<span lang="zh-Hans">${esc(n)}</span> ${NAMES[n]??''}`).join(', ')}</p><ol class="lp-story">${text.lines.map(([zh,py,en])=>`<li><button type="button" class="lp-line" aria-expanded="false"><span lang="zh-Hans">${pathTokens(pack,zh,text.names,text.extra).map(t=>esc(t.text)).join('')}</span><small hidden>${esc(py)}<br>${esc(en)}</small></button><button type="button" class="icon-btn" data-say="${esc(zh)}" aria-label="Listen to this line">${speaker}</button></li>`).join('')}</ol>`,big('I’ve read it','data-asked'));
    all<HTMLButtonElement>('.lp-line').forEach(b=>b.onclick=()=>{const s=b.querySelector('small')!;s.hidden=!s.hidden;b.setAttribute('aria-expanded',String(!s.hidden))});
    q<HTMLButtonElement>('[data-asked]').onclick=()=>{silence();ask(new ReadingRun(passage,'reading'))};
   };
   const ask=(run:ReadingRun)=>{
    const question=run.current!;
    frame(`<p class="lp-label">Did you get it?</p><h2>${esc(question.prompt)}</h2>${choices(question.choices.map((c,i)=>[String(i),esc(c)] as const))}`,`<button type="button" class="textbutton" data-again>Read it again</button>`);
    q<HTMLButtonElement>('[data-again]').onclick=intro;
    choose(String(question.answer),(_,response)=>{
     run.answer(Number(response));run.next();
     if(!run.complete){timer=window.setTimeout(()=>ask(run),700);return}
     host.finishReading(run);carryOn('<strong>You read it.</strong>');
    });
   };
   intro();break}
  }
 };

 const finale=()=>{
  finished=true;const next=host.next(),stand=host.standing(),words=script.words as Word[];
  const reviewed=[...new Map(script.steps.flatMap(s=>'review' in s&&s.review?[[s.word.form,s.word]]:[])).values()].filter(w=>gained.has(w.form));
  const moved=(w:Word)=>{const how=gained.get(w.form);return how==='wrote'?'<em class="good">written from memory</em>':how==='knew'?'<em class="good">you know it</em>':'<em>new · comes back tomorrow</em>'};
  frame(`<h2>${stand?'One stop further':'Lesson done'}</h2>${stand?`${track(stand.done,stand.total)}<p class="small">${esc(stand.chapter)} · ${stand.done} of ${stand.total}</p>`:''}<ul class="lp-learned">${[...words,...reviewed].map(w=>`<li><button type="button" data-break="${esc(w.form)}"><b lang="zh-Hans">${esc(w.form)}</b><span><strong>${esc(w.pinyin)}</strong>${esc(w.gloss)}${moved(w)}</span>${linked}</button></li>`).join('')}</ul>`,`${next?big(`Next: ${esc(next.title)}`,'data-next'):''}<button type="button" class="${next?'textbutton':'primary big'}" data-done>Done for now</button>`);
  dialog.querySelector('.meter i')?.setAttribute('style','width:100%');
  q<HTMLButtonElement>('[data-done]').onclick=end;
  const button=dialog.querySelector<HTMLButtonElement>('[data-next]');if(button)button.onclick=()=>{end();next!.open()};
 };

 dialog.showModal();render(script.steps[0]);
}
