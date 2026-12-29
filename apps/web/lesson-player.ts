/** One lesson, one step at a time: meet, hear, say, write, use, read. */
import type {Exercise,Pack} from '../../packages/language-ir/src/index.js';
import {evaluate} from '../../packages/learning-runtime/src/index.js';
import type {LessonScript,Step,Word} from '../../packages/learner-experience/src/lesson-script.js';
import {pathTexts,pathTokens} from '../../packages/learner-experience/src/path-reading.js';
import {ReadingRun,type ReadingPassage} from '../../packages/learner-experience/src/reading-practice.js';
import {promptCard} from '../../packages/learner-experience/src/prompt-card.js';
import {mountTrace} from './trace.js';
import {SpeakingRecorder} from './speaking-recorder.js';
import {esc} from './screens.js';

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
};

const icon=(d:string)=>`<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const speaker=icon('M4 9.5h3l5-4v13l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11');
const cross=icon('M6 6l12 12M18 6L6 18');
const TONES=[['妈','mā','mum','M3 5h22'],['麻','má','numb','M3 13L25 3'],['马','mǎ','horse','M3 6l8 8 14-11'],['骂','mà','scold','M3 3l22 11']] as const;
const contour=(n:number)=>`<svg class="t${n+1}" viewBox="0 0 28 16" aria-hidden="true"><path d="${TONES[n][3]}"/></svg>`;
const NAMES:Record<string,string>={小明:'Xiaoming',小红:'Xiaohong',豆豆:'Doudou',老王:'Old Wang',王大爷:'Grandpa Wang'};
const big=(label:string,attrs='data-go',disabled=false)=>`<button type="button" class="primary big" ${attrs}${disabled?' disabled':''}>${label}</button>`;
const listenButton=(text:string,label='Listen')=>`<button type="button" class="lp-listen" data-say="${esc(text)}">${speaker}<span>${label}</span></button>`;
const rotate=<T,>(items:readonly T[],by:number)=>items.map((_,i)=>items[(i+by)%items.length]);

export function openLesson(host:LessonHost){
 const {script,pack}=host,dialog=document.createElement('dialog');
 dialog.className='explorer lesson-player';dialog.setAttribute('aria-label',script.title);
 document.body.append(dialog);
 const recorder=new SpeakingRecorder();
 let at=0,finished=false,started=Date.now(),timer:number|undefined,open=true,active=0;
 /* a screen left alone counts for two minutes at most */
 const count=()=>{active+=Math.min(Date.now()-started,120000);started=Date.now()};
 const q=<T extends Element>(s:string)=>dialog.querySelector<T>(s)!;
 const all=<T extends Element>(s:string)=>Array.from(dialog.querySelectorAll<T>(s));
 const silence=()=>{window.clearTimeout(timer);recorder.cancel();host.stop()};
 const end=()=>{if(!open)return;open=false;if(!finished)count();silence();window.removeEventListener('hashchange',end);if(dialog.open)dialog.close();dialog.remove();host.closed(finished,active)};
 window.addEventListener('hashchange',end);dialog.addEventListener('close',end);
 const say=(text:string,done?:()=>void)=>{silence();host.play(text,done)};

 /** The frame every step sits in. */
 const frame=(body:string,foot='')=>{
  const done=Math.round(at/script.steps.length*100);
  dialog.innerHTML=`<header class="lp-top"><button type="button" class="icon-btn" data-close aria-label="Leave the lesson">${cross}</button><div class="meter" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${done}"><i style="width:${done}%"></i></div></header><div class="lp-body">${body}</div><div class="lp-foot">${foot}</div>`;
  q<HTMLButtonElement>('[data-close]').onclick=end;
  all<HTMLElement>('[data-say]').forEach(b=>b.onclick=()=>say(b.dataset.say!));
  dialog.scrollTop=0;
 };
 const go=()=>{silence();count();at++;if(at<script.steps.length)render(script.steps[at]);else finale()};
 const onGo=()=>{const b=dialog.querySelector<HTMLButtonElement>('[data-go]');if(b){b.onclick=go;b.focus({preventScroll:true})}};
 const later=(ms:number)=>{window.clearTimeout(timer);timer=window.setTimeout(()=>{if(open)go()},ms)};
 /** The way on after a right answer, with what there is to know about it. */
 const carryOn=(html:string)=>{const foot=q('.lp-foot');foot.innerHTML=`<div class="lp-verdict" role="status">${html}</div>${big('Continue')}`;onGo()};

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

 /** Characters tapped into place; used for writing a word and building a sentence. */
 const compose=(head:string,answers:readonly string[],tiles:readonly string[],spoken:string,after:string,done:(response:string)=>void)=>{
  const want=[...answers[0].replace(/[^\p{Script=Han}]/gu,'')].length;
  let picked:number[]=[],misses=0,first='';
  frame(`${head}<div class="lp-slots" role="status" aria-label="Your answer" lang="zh-Hans"></div><div class="lp-tiles">${tiles.map((t,i)=>`<button type="button" data-tile="${i}" lang="zh-Hans">${esc(t)}</button>`).join('')}</div>`,`<button type="button" class="textbutton" data-show>Show me</button>`);
  const draw=(mark='')=>{
   q<HTMLElement>('.lp-slots').dataset.result=mark;
   q('.lp-slots').innerHTML=Array.from({length:want},(_,i)=>`<button type="button" data-slot="${i}" ${picked[i]===undefined?'disabled':''}>${picked[i]===undefined?'':esc(tiles[picked[i]])}</button>`).join('');
   all<HTMLButtonElement>('[data-tile]').forEach(b=>b.disabled=picked.includes(Number(b.dataset.tile))||mark==='correct');
   all<HTMLButtonElement>('[data-slot]').forEach(b=>b.onclick=()=>{if(mark==='correct')return;picked.splice(Number(b.dataset.slot),1);draw()});
  };
  const solved=(response:string)=>{draw('correct');done(first||response);say(spoken);carryOn(after)};
  all<HTMLButtonElement>('[data-tile]').forEach(b=>b.onclick=()=>{
   if(picked.length>=want)picked=[];
   picked.push(Number(b.dataset.tile));draw();
   if(picked.length<want)return;
   const response=picked.map(i=>tiles[i]).join('');
   if(answers.some(a=>a.replace(/[^\p{Script=Han}]/gu,'')===response)){solved(response);return}
   if(!first)first=response;misses++;draw('incorrect');
   timer=window.setTimeout(()=>{picked=[];draw()},700);
  });
  q<HTMLButtonElement>('[data-show]').onclick=()=>{
   window.clearTimeout(timer);const answer=[...answers[0].replace(/[^\p{Script=Han}]/gu,'')];picked=[];
   for(const c of answer)picked.push(tiles.findIndex((t,i)=>t===c&&!picked.includes(i))>=0?tiles.findIndex((t,i)=>t===c&&!picked.includes(i)):tiles.indexOf(c));
   if(!first)first=' ';solved(answers[0]);
  };
  draw();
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
   const w=step.word;
   frame(`<p class="lp-label">New word</p>${host.stack(w.form,w.pinyin)}<h2>${esc(w.gloss)}</h2>${listenButton(w.form)}${w.characters.length?`<ul class="lp-parts">${w.characters.map(c=>`<li><b lang="zh-Hans">${esc(c.char)}</b><span><strong>${esc(c.pinyin)}</strong> ${esc(c.meaning)}${c.parts?`<small>${esc(c.parts)}</small>`:''}</span></li>`).join('')}</ul>`:''}${host.note([w.form,...Array.from(w.form)],script.lessonId+':'+w.form)}`,big('Got it'));onGo();say(w.form);break}
  case 'say':{
   const w=step.word;let url='';
   frame(`<p class="lp-label">Your turn to speak</p>${host.stack(w.form,w.pinyin)}<p>${esc(w.gloss)}</p><div class="lp-row">${listenButton(w.form,'Hear it')}<button type="button" class="lp-listen" data-record>${icon('M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3')}<span>Record</span></button><button type="button" class="lp-listen" data-mine hidden>${icon('M7 5l12 7-12 7z')}<span>Yours</span></button></div><p class="small lp-status" role="status">Say it out loud, then compare. Nothing is saved or sent.</p>`,big('I said it'));
   onGo();say(w.form);
   const record=q<HTMLButtonElement>('[data-record]'),mine=q<HTMLButtonElement>('[data-mine]'),status=q('.lp-status');
   record.onclick=()=>{
    if(recorder.status==='recording'){recorder.finish();return}
    host.stop();void recorder.start((state,ready)=>{
     if(!record.isConnected)return;
     record.querySelector('span')!.textContent=state==='recording'?'Stop':'Record';
     if(state==='ready'&&ready){url=ready;mine.hidden=false;status.textContent='Play yours, then the model. Close enough? Carry on.'}
     if(state==='error')status.textContent='No microphone here. Just say it aloud.';
    });
   };
   mine.onclick=()=>{host.stop();if(url)void new Audio(url).play().catch(()=>{})};break}
  case 'trace':{
   frame(`<p class="lp-label">Your turn to write</p><h2><span lang="zh-Hans">${esc(step.char)}</span> stroke by stroke</h2><p>Start at the number and follow the line.</p><div class="lp-trace"></div>`,`<button type="button" class="textbutton" data-go>Skip</button>`);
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
  case 'write':{
   const w=step.word,e=step.exercise,card=promptCard(e.prompt),han=/\p{Script=Han}/u;
   const head=`${step.review?'<p class="lp-label">Review</p>':''}<h2${han.test(card.ask)?' lang="zh-Hans"':''}>${esc(card.ask)}</h2>${card.note?`<p>${esc(card.note)}</p>`:''}`;
   const after=`<strong>${esc(w.pinyin)}</strong><span>${esc(w.gloss)}</span>`;
   let logged=false;
   const log=(response:string,helped:boolean)=>{if(logged)return;logged=true;void host.record(e,response,helped,Date.now()-started)};
   const withTiles=()=>{
    compose(head,[w.form,...e.answers.filter(a=>han.test(a))],step.tiles,w.form,after,response=>log(response,true));
    if(!step.review)return;
    q('.lp-foot').insertAdjacentHTML('beforeend','<button type="button" class="textbutton" data-type>Type it instead</button>');
    q<HTMLButtonElement>('[data-type]').onclick=()=>{host.tiles.set(false);typed()};
   };
   /* writing with nothing to copy from, which is what a review is for */
   const typed=()=>{
    const latin=e.answers.some(a=>!han.test(a));
    frame(`${head}<form class="lp-type"><input type="text" aria-label="Your answer" placeholder="${latin?'Characters or pinyin':'Chinese characters'}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done"><button type="submit" class="lp-listen">Check</button></form><p class="small lp-status" role="status"></p>`,`<button type="button" class="textbutton" data-tiles>Use character tiles</button>`);
    q<HTMLButtonElement>('[data-tiles]').onclick=()=>{host.tiles.set(true);withTiles()};
    q<HTMLFormElement>('.lp-type').onsubmit=event=>{
     event.preventDefault();const input=q<HTMLInputElement>('.lp-type input'),response=input.value.trim();if(!response)return;
     log(response,false);
     if(!evaluate(pack,e,response,true)){q('.lp-status').textContent='Not that one. Try again, or use the tiles.';input.select();return}
     input.disabled=true;q<HTMLButtonElement>('.lp-type button').disabled=true;q('.lp-status').textContent='';say(w.form);carryOn(`<strong lang="zh-Hans">${esc(w.form)}</strong><span>${esc(w.pinyin)} · ${esc(w.gloss)}</span>`);
    };
   };
   if(step.review&&!host.tiles.get())typed();else withTiles();break}
  case 'read':{
   /* wrong answers come from this lesson's words, so the pick takes some thought */
   const w=step.word,answer=step.exercise.answers[0],same=(a:string,b:string)=>a.toLowerCase()===b.toLowerCase();
   const near=rotate(script.words.map(x=>x.gloss),at%Math.max(1,script.words.length));
   const wrong=[...new Set([...near,...step.exercise.choices??[]])].filter(g=>!same(g,answer)&&!same(g,w.gloss)).slice(0,2);
   const list=[answer,...wrong];
   frame(`<h2>${step.review?'Review':'Now without help'}</h2><p class="lp-hanzi" lang="zh-Hans">${esc(w.form)}</p><p>What does it mean?</p>${choices(rotate(list,at%list.length).map(c=>[c,esc(same(c,w.gloss)?w.gloss:c)] as const))}`);
   choose(answer,(_,response)=>{void host.record(step.exercise,response,false,Date.now()-started);say(w.form);carryOn(`<strong>${esc(w.pinyin)}</strong><span>${esc(w.gloss)}</span>`)});break}
  case 'scene':{
   let turn=0;
   const show=()=>{
    const t=step.scene.turns[turn];
    frame(`<p class="lp-label">${esc(step.scene.title)} · ${turn+1} of ${step.scene.turns.length}</p><p class="lp-what">${esc(t.what)}</p>${t.say?`<button type="button" class="lp-bubble" data-say="${esc(t.say[0])}"><b lang="zh-Hans">${esc(t.say[0])}</b><small>${esc(t.say[1])} · ${esc(t.say[2])}</small></button>`:''}<p class="small">What do you say?</p>${choices(rotate(t.replies,turn%3).map(r=>[r,`<span lang="zh-Hans">${esc(r)}</span>`] as const),'reply')}`);
    if(t.say)say(t.say[0]);
    choose(t.replies[0],()=>{
     say(t.replies[0]);
     q('.lp-foot').innerHTML=big('Continue','data-turn');
     const next=q<HTMLButtonElement>('[data-turn]');next.focus({preventScroll:true});
     next.onclick=()=>{if(++turn<step.scene.turns.length){silence();show()}else go()};
    });
   };
   show();break}
  case 'pattern':{
   const e=step.exercise,card=promptCard(e.prompt,true);
   compose(`<p class="lp-label">A sentence pattern</p><h2 lang="zh-Hans">${esc(step.pattern)}</h2><p>${esc(step.gloss)}</p><p class="lp-what">${esc(card.ask)}</p>`,e.answers,e.tiles??[],e.answers[0],`<strong lang="zh-Hans">${esc(e.answers[0])}</strong>`,response=>void host.record(e,response,true,Date.now()-started));break}
  case 'build':{
   const card=promptCard(step.english,true);
   compose(`<h2>${esc(card.ask)}</h2>${card.note?`<p>${esc(card.note)}</p>`:''}`,step.exercise.answers,step.tiles,step.exercise.answers[0],`<strong lang="zh-Hans">${esc(step.exercise.answers[0])}</strong>`,response=>void host.record(step.exercise,response,true,Date.now()-started));break}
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
  finished=true;const next=host.next(),words=script.words as Word[];
  frame(`<h2>Lesson done</h2><p>You can now say ${words.length===1?'this':'these'}:</p><ul class="lp-learned">${words.map(w=>`<li><button type="button" data-say="${esc(w.form)}"><b lang="zh-Hans">${esc(w.form)}</b><span><strong>${esc(w.pinyin)}</strong>${esc(w.gloss)}</span>${speaker}</button></li>`).join('')}</ul><p class="small">They come back at the start of later lessons.</p>`,`${next?big(`Next: ${esc(next.title)}`,'data-next'):''}<button type="button" class="${next?'textbutton':'primary big'}" data-done>Done for now</button>`);
  dialog.querySelector('.meter i')?.setAttribute('style','width:100%');
  q<HTMLButtonElement>('[data-done]').onclick=end;
  const button=dialog.querySelector<HTMLButtonElement>('[data-next]');if(button)button.onclick=()=>{end();next!.open()};
 };

 dialog.showModal();render(script.steps[0]);
}
