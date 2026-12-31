/** The reading path on screen. The next text is its own progress meter: words
 * the learner has met are written in, the rest are still faint. */
import type {Pack} from '../../packages/language-ir/src/index.js';
import {hanCount,pathTokens,nextText,type PathStep} from '../../packages/learner-experience/src/path-reading.js';
import {ReadingRun,type ReadingPassage} from '../../packages/learner-experience/src/reading-practice.js';
import {noteFor} from '../../packages/learner-experience/src/grammar-notes.js';
import {esc,pageHead} from './screens.js';

export type Pace={seconds:number;lookups:number};

const words=(n:number)=>`${n} ${n===1?'word':'words'}`;
const status=(s:PathStep)=>s.state==='read'?'Read':s.state==='ready'?(s.missing.length?'Ready · 1 new word':'Ready to read'):`${words(s.missing.length)} to go`;

/** The text itself, filling in. */
function filling(pack:Pack,s:PathStep){
 let at=0;
 return s.text.lines.slice(0,3).map(([line])=>pathTokens(pack,line,s.text.names,s.text.extra).map(t=>{
  if(!t.lexical)return esc(t.text);
  if(t.extra)return `<span class="fresh">${esc(t.text)}</span>`;
  const known=s.words[at++]?.known??false;
  return `<span class="${known?'in':'out'}">${esc(t.text)}</span>`;
 }).join('')).join(' ');
}

/** One square per word: a page that lights up as its words are met. */
function mosaic(s:PathStep){
 const shown=s.words.slice(0,30);
 return `<span class="mosaic ${s.state}" style="--columns:${Math.ceil(Math.sqrt(shown.length*.8))}" aria-hidden="true">${shown.map(w=>`<i${w.known?' class="in"':''}></i>`).join('')}</span>`;
}

/** The lesson that teaches the next missing word of a locked text. */
export type LessonFor=(step:PathStep)=>string|undefined;

export function nextReadingCard(pack:Pack,steps:readonly PathStep[],lessonFor:LessonFor){
 const s=nextText(steps);
 if(!s)return '';
 const have=s.words.filter(w=>w.known).length,ready=s.state==='ready',lesson=ready?undefined:lessonFor(s);
 const action=ready?`data-read="${s.text.id}"`:lesson?`data-course-lesson="${esc(lesson)}"`:'data-read-path';
 return `<section class="section next-read"><div class="section-head"><h2>${ready?'You can read this':'Your next reading'}</h2><a href="#read">All ${steps.length}</a></div>
 <button type="button" class="page-card ${s.state}" ${action}><span class="page-text" lang="zh-Hans">${filling(pack,s)}</span><span class="page-meter" role="progressbar" aria-label="Words of this text you have met" aria-valuemin="0" aria-valuemax="${s.words.length}" aria-valuenow="${have}"><i style="width:${Math.round(100*have/s.words.length)}%"></i></span><span class="page-foot"><strong>${status(s)}</strong><span>${ready?'Read it ›':lesson?'Learn them ›':`${Math.round(100*have/Math.max(1,s.words.length))}% · ${have} of ${s.words.length} words in`}</span></span></button></section>`;
}

export function readingPathScreen(steps:readonly PathStep[],pace:Readonly<Record<string,Pace>>,lessonFor:LessonFor){
 const done=steps.filter(s=>s.state==='read'),characters=done.reduce((n,s)=>n+s.characters,0),next=nextText(steps);
 return `<section class="screen reading-path">${pageHead('Reading',{label:'Back to Today',href:'#learn'})}
 <p class="read-total">${characters?`You have read <strong>${characters}</strong> Chinese characters in ${done.length} ${done.length===1?'text':'texts'}.`:'Short texts open as you learn their words.'}</p>
 <ol class="trail">${steps.map(s=>{
  const open=s.state!=='locked',p=pace[s.text.id],lesson=!open&&s===next?lessonFor(s):undefined;
  return `<li class="${s.state}${s===next?' next':''}${s.text.story?' story':''}"><button type="button" ${open?`data-read="${s.text.id}"`:`data-locked="${s.text.id}" aria-expanded="${s===next}"`}>${mosaic(s)}<span class="trail-copy"><strong lang="zh-Hans">${esc(s.text.title)}</strong><small>${esc(s.text.translation)}</small>${s.text.story?`<small class="story-tag">Longer story · ${s.text.extra.length} new words</small>`:''}<em>${status(s)}${s.state==='read'&&p?` · ${p.seconds} s`:''}</em></span></button>${open?'':`<div class="trail-missing"${s===next?'':' hidden'}><p>Still to meet: <span lang="zh-Hans">${esc(s.missing.join(' · '))}</span></p>${lesson?`<button type="button" class="secondary compact" data-course-lesson="${esc(lesson)}">Learn them</button>`:''}</div>`}</li>`}).join('')}</ol></section>`;
}

export function bindReadingPath(root:ParentNode,open:(id:string)=>void){
 root.querySelectorAll<HTMLButtonElement>('button[data-read]').forEach(b=>b.onclick=()=>open(b.dataset.read!));
 root.querySelectorAll<HTMLButtonElement>('[data-read-path]').forEach(b=>b.onclick=()=>{location.hash='read'});
 root.querySelectorAll<HTMLButtonElement>('[data-locked]').forEach(b=>b.onclick=()=>{
  const list=b.parentElement!.querySelector<HTMLElement>('.trail-missing')!;list.hidden=!list.hidden;b.setAttribute('aria-expanded',String(!list.hidden));
 });
}

export type ReaderHost={
 pack:Pack;passage:ReadingPassage;step:PathStep;previous?:Pace;
 play:(text:string,done?:()=>void)=>void;stop:()=>void;
 gloss:(form:string)=>{pinyin:string;gloss:string};
 /** A finished attempt. Returns the characters read across the whole path. */
 finish:(run:ReadingRun,pace:Pace,correct:boolean)=>number;
 closed:()=>void;
};

const speaker='<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500h3l5-4v13l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" stroke-linecap="round"/></svg>';
const cross='<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

let close:(()=>void)|null=null;
export function closeReader(){close?.()}

/** Listen, then read, then one question. */
export function openReader(host:ReaderHost){
 closeReader();
 const {text}=host.step,lines=text.lines;
 const dialog=document.createElement('dialog');dialog.className='explorer reader-path';dialog.setAttribute('aria-label',text.translation);
 let stage:'listen'|'read'|'question'|'result'='listen',playing=-1,started=0,pace:Pace={seconds:0,lookups:0},total=0,correct=false;
 let run=new ReadingRun(host.passage,'reading'),right=0;
 const looked=new Set<string>();
 const tokens=(line:string)=>pathTokens(host.pack,line,text.names,text.extra);
 const fresh=()=>text.extra.length?`<section class="new-words"><h3>New in this ${text.story?'story':'text'}</h3><ul>${text.extra.map(([w,p,g])=>`<li><b lang="zh-Hans">${esc(w)}</b><strong>${esc(p)}</strong><small>${esc(g)}</small></li>`).join('')}</ul></section>`:'';

 const page=(translated:boolean)=>`<div class="read-lines">${lines.map(([line,pinyin,english],i)=>`<div class="read-line${i===playing?' playing':''}" data-row="${i}"><p lang="zh-Hans">${tokens(line).map(t=>t.lexical&&!t.name?`<button type="button" data-word="${esc(t.text)}"${t.extra||host.step.missing.includes(t.text)?' class="new"':''}>${esc(t.text)}</button>`:esc(t.text)).join('')}</p><button type="button" class="icon-btn" data-line="${i}" aria-label="Listen to line ${i+1}">${speaker}</button>${translated?`<small>${esc(pinyin)}<br>${esc(english)}</small>`:''}</div>`).join('')}</div>`;

 const draw=()=>{
  const q=run.current??host.passage.question,count=host.passage.questions.length;
  const head=`<header><span></span><button type="button" class="icon-btn" data-close aria-label="Close">${cross}</button></header><h2 lang="zh-Hans">${esc(text.title)}</h2>`;
  if(stage==='listen')dialog.innerHTML=`${head}<p class="read-sub">${esc(text.translation)}</p><button type="button" class="listen-big" data-all aria-label="${playing<0?'Listen to the whole text':'Stop'}">${speaker}</button><p class="small read-status" role="status" data-audio-error>${playing<0?'Listen first. Guess what it is about.':`Line ${playing+1} of ${lines.length}`}</p><button type="button" class="primary big" data-show>Show the text</button>${fresh()}`;
  else if(stage==='read')dialog.innerHTML=`${head}${page(false)}<div class="read-tray" role="status"><p class="small" data-audio-error>Tap a word if you need it.</p></div><button type="button" class="primary big" data-read-done>I’ve read it</button>`;
  else if(stage==='question')dialog.innerHTML=`${head}${page(false)}<div class="read-tray" role="status"></div><section class="read-question">${count>1?`<p class="small">Question ${run.index+1} of ${count}</p>`:''}<h3>${esc(q.prompt)}</h3>${q.choices.map((c,i)=>`<button type="button" class="choice" data-choice="${i}">${esc(c)}</button>`).join('')}</section>`;
  else{
   const faster=correct&&host.previous&&host.previous.seconds>pace.seconds?host.previous.seconds-pace.seconds:0;
   dialog.innerHTML=`${head}<div class="read-result ${correct?'good':'wrong'}" role="status"><strong>${correct?'You read it':'Not quite'}</strong><p>${correct?`${host.step.characters} characters in ${pace.seconds} s${pace.lookups?`, ${words(pace.lookups)} looked up`:', nothing looked up'}${faster?`. ${faster} s faster than last time`:''}.`:run.answers.length>1?`${right} of ${run.answers.length} right. Read it once more, then answer again.`:'Read it once more, then answer again.'}</p>${correct?`<p class="read-running">${total} characters read so far</p>`:''}</div>${correct?page(true):''}<button type="button" class="primary big" ${correct?'data-close':'data-again'}>${correct?'Done':'Read again'}</button>`;
  }
 };
 const stopAll=()=>{host.stop();playing=-1};
 const mark=()=>dialog.querySelectorAll('[data-row]').forEach(r=>r.classList.toggle('playing',Number(r.getAttribute('data-row'))===playing));
 const playFrom=(i:number)=>{
  if(!dialog.isConnected)return;
  if(i>=lines.length){playing=-1;if(stage==='listen')draw();else mark();return}
  playing=i;if(stage==='listen')draw();else mark();
  host.play(lines[i][0],()=>{if(playing===i)playFrom(i+1)});
 };
 const show=()=>{stopAll();stage='read';started=performance.now();draw();dialog.scrollTop=0};
 dialog.addEventListener('click',ev=>{
  const el=(ev.target as Element).closest<HTMLButtonElement>('button');if(!el)return;
  if(el.hasAttribute('data-close'))closeReader();
  else if(el.hasAttribute('data-all')){if(playing<0)playFrom(0);else{stopAll();draw()}}
  else if(el.hasAttribute('data-show'))show();
  else if(el.dataset.line){stopAll();mark();host.play(lines[Number(el.dataset.line)][0])}
  else if(el.dataset.word){
   const form=el.dataset.word,own=text.extra.find(x=>x[0]===form),info=own?{pinyin:own[1],gloss:own[2]}:host.gloss(form),note=noteFor(form);if(stage!=='result')looked.add(form);
   const tray=dialog.querySelector<HTMLElement>('.read-tray');
   tray?.classList.add('open');
   if(tray)tray.innerHTML=`<p><b lang="zh-Hans">${esc(form)}</b> <strong>${esc(info.pinyin)}</strong> <span>${esc(info.gloss)}</span></p>${note?`<p class="tray-note"><strong>${esc(note.title)}.</strong> ${esc(note.text)}</p>`:''}`;
  }else if(el.hasAttribute('data-read-done')){
   stopAll();pace={seconds:Math.max(1,Math.round((performance.now()-started)/1000)),lookups:looked.size};stage='question';draw();
   const question=dialog.querySelector('.read-question')!;question.scrollIntoView({block:'nearest'});question.querySelector<HTMLButtonElement>('button')!.focus({preventScroll:true});
  }else if(el.dataset.choice){
   if(!run.answer(Number(el.dataset.choice)))return;
   run.next();
   if(!run.complete){draw();dialog.querySelector('.read-question')!.scrollIntoView({block:'nearest'});dialog.querySelector<HTMLButtonElement>('.read-question button')!.focus({preventScroll:true});return}
   right=run.answers.filter(a=>a.correct).length;correct=right===run.answers.length;pace={...pace,lookups:looked.size};total=host.finish(run,pace,correct);stopAll();stage='result';draw();dialog.scrollTop=0;
  }else if(el.hasAttribute('data-again')){run=new ReadingRun(host.passage,'reading');show()}
 });
 const done=()=>{if(close!==done)return;close=null;window.removeEventListener('hashchange',done);stopAll();if(dialog.open)dialog.close();dialog.remove();host.closed()};
 close=done;dialog.addEventListener('close',done);window.addEventListener('hashchange',done);
 document.body.append(dialog);draw();dialog.showModal();
}

/** A text whose words are all met and which is not read yet: the reading to open now. Empty when there is none.
 * Shown once, until it is read, so an unlocked text is never missed. */
export function unlockBanner(steps:readonly PathStep[]){
 const s=steps.find(x=>x.state==='ready');
 if(!s)return '';
 return `<section class="section unlock-card" aria-label="New reading unlocked"><h2 lang="zh-Hans">${esc(s.text.title)}</h2><p class="small">${esc(s.text.translation)}${s.text.story?' · a longer story':''}</p><p class="small unlock-note">New reading unlocked</p><button type="button" class="primary big" data-read="${esc(s.text.id)}">Read it</button></section>`;
}

/** Characters in every text the learner has finished. */
export const charactersRead=(steps:readonly PathStep[])=>steps.filter(s=>s.state==='read').reduce((n,s)=>n+s.text.lines.reduce((m,[line])=>m+hanCount(line),0),0);
