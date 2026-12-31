/** The learner's road, drawn: the path of stops, where Today sits on it, and
 * what changed day by day. Markup only; the numbers come from the course and
 * the learner's own answers. */
import type {Chapter,JourneyDay,LearningPath,PathWord,Stop} from '../../packages/learner-experience/src/learning-path.js';
import {esc,pageHead,track} from './screens.js';

export const STATUS_LABEL={write:'you can write it',know:'you know it',seen:'seen',ahead:'ahead'} as const;
const chips=(words:readonly PathWord[])=>words.length?`<span class="chips">${words.map(w=>`<button type="button" class="wchip ${w.status}" data-explore="${esc(w.form)}" lang="zh-Hans" aria-label="${esc(`${w.form}, ${w.gloss}, ${STATUS_LABEL[w.status]}`)}">${esc(w.form)}</button>`).join('')}</span>`:'';
const legend='<ul class="legend" aria-label="Word colours"><li class="write">you can write it</li><li class="know">you know it</li><li class="seen">seen</li><li class="ahead">ahead</li></ul>';

const stopItem=(s:Stop,here:boolean,locked:boolean)=>{
 /* the ring fills with the words the learner can write from memory */
 const total=s.words.length,written=s.words.filter(w=>w.status==='write').length,pct=total?Math.round(100*written/total):0;
 return `<li class="stop${s.done?' done':''}${here?' here':''}"><i class="dot" style="--p:${pct}" aria-hidden="true"></i><div${here?' class="stop-card"':''}>
 ${here?'<p class="small">You are here</p>':''}
 <button type="button" class="stop-title" data-course-lesson="${esc(s.lessonId)}"${locked?' disabled':''}>${esc(s.title)}</button>
 ${total?`<small class="stop-meta">${written} of ${total} written from memory</small>`:''}
 ${chips(s.words)}
 ${here&&!locked?`<button type="button" class="primary big" data-course-lesson="${esc(s.lessonId)}">${s.words.some(w=>w.status!=='ahead')?'Carry on':'Start this stop'}</button>`:''}</div></li>`;};
const route=(stops:readonly Stop[],hereId:string,locked:boolean)=>`<ol class="route">${stops.map(s=>stopItem(s,s.lessonId===hereId,locked)).join('')}</ol>`;
const bar=(done:number,total:number)=>`<span class="meter" aria-hidden="true"><i style="width:${total?Math.round(100*done/total):0}%"></i></span>`;

/** The chapter you are in, opened around your stop; the rest folded away. */
function current(c:Chapter,index:number,at:number,locked:boolean){
 const from=Math.max(0,at-2),to=Math.min(c.stops.length,at+4),hereId=c.stops[at]?.lessonId??'';
 const fold=(list:readonly Stop[],one:string,many:string)=>list.length?`<details class="fold"><summary>${list.length} ${list.length===1?one:many}</summary>${route(list,'',locked)}</details>`:'';
 return `<section class="chapter current" aria-labelledby="chapter-${c.id}"><h2 id="chapter-${c.id}">${index+1} · ${esc(c.title)}</h2><p class="small">${esc(c.goal)}</p>
 ${fold(c.stops.slice(0,from),'earlier stop','earlier stops')}
 ${route(c.stops.slice(from,to),hereId,locked)}
 ${fold(c.stops.slice(to),'more stop ahead','more stops ahead')}
 <p class="flag-note"><i aria-hidden="true"></i><span><strong>End of chapter</strong>${c.done>=c.stops.length?'You have been through every stop.':`${c.stops.length-c.done} ${c.stops.length-c.done===1?'stop':'stops'} to go.`}</span></p>
 ${c.extras.length?fold(c.extras,'extra practice stop','extra practice stops'):''}</section>`;
}

export type PathView={path:LearningPath;locked:boolean;resume:string;activities:string;repair:string;error:string};
export function pathScreen(d:PathView){
 const {chapters,here,side}=d.path,now=here?chapters[here.chapter]:undefined;
 return `<section class="screen path-screen">
 ${pageHead('Your path',undefined,'<a class="head-link" href="#progress">Your journey ›</a>')}
 ${d.resume}
 <div class="overview">${chapters.map((c,i)=>`<span class="${i===here?.chapter?'now':''}" style="flex:${Math.max(1,Math.sqrt(c.stops.length))}" title="${esc(c.title)}">${bar(c.done,c.stops.length)}<small>${i+1}</small></span>`).join('')}</div>
 ${now?`<p class="small">Chapter ${here!.chapter+1} of ${chapters.length} · ${now.done} of ${now.stops.length} stops</p>`:''}
 ${legend}
 ${chapters.map((c,i)=>i===here?.chapter?current(c,i,here!.stop,d.locked):`<details class="chapter" data-chapter="${i}"><summary><span><strong>${i+1} · ${esc(c.title)}</strong><small>${esc(c.goal)}</small></span><em>${c.done} of ${c.stops.length}</em>${bar(c.done,c.stops.length)}</summary><div></div></details>`).join('')}
 ${side.length?`<details class="chapter" data-chapter="side"><summary><span><strong>Sounds &amp; tones</strong><small>A side road, whenever your ear wants it.</small></span><em>${side.filter(s=>s.done).length} of ${side.length}</em></summary><div></div></details>`:''}
 ${d.activities}
 ${d.repair}
 <p class="error" role="alert">${esc(d.error)}</p>
</section>`;
}
/** A folded chapter draws its stops the first time it is opened. */
export function bindPath(root:ParentNode,path:LearningPath,locked:boolean,drawn:()=>void){
 root.querySelectorAll<HTMLDetailsElement>('details[data-chapter]').forEach(d=>d.addEventListener('toggle',()=>{
  const body=d.querySelector('div')!;if(!d.open||body.childElementCount)return;
  const c=d.dataset.chapter==='side'?undefined:path.chapters[Number(d.dataset.chapter)];
  body.innerHTML=c?route(c.stops,'',locked)+(c.extras.length?`<details class="fold"><summary>${c.extras.length} extra practice stops</summary>${route(c.extras,'',locked)}</details>`:''):route(path.side,'',locked);
  drawn();
 }));
}

/* ---------- on Today ---------- */
export function pathCard(path:LearningPath){
 const here=path.here,c=here&&path.chapters[here.chapter];if(!c)return '';
 return `<a class="path-card" href="#explore"><span class="row"><strong>${esc(c.title)}</strong><small>stop ${Math.min(here!.stop+1,c.stops.length)} of ${c.stops.length}</small></span>${track(here!.stop,c.stops.length)}<small>See your path ›</small></a>`;
}
export function wordsCard(words:LearningPath['words']){
 const total=words.write+words.know+words.seen;if(!total)return '';
 const share=(n:number)=>`${(100*n/total).toFixed(1)}%`;
 return `<a class="words-card" href="#progress"><span class="row"><strong>Your words</strong><small>${total} met</small></span><span class="stack-bar" aria-hidden="true"><i class="write" style="width:${share(words.write)}"></i><i class="know" style="width:${share(words.know)}"></i><i class="seen" style="width:${share(words.seen)}"></i></span><span class="legend"><span class="write"><b>${words.write}</b> can write</span><span class="know"><b>${words.know}</b> know</span><span class="seen"><b>${words.seen}</b> seen</span></span></a>`;
}
export function weekCard(practised:ReadonlySet<string>,now=new Date()){
 const monday=new Date(now);monday.setHours(12,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
 const days=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return d});
 const done=days.filter(d=>practised.has(d.toDateString())).length;
 return `<section class="week-card" aria-label="This week: practised on ${done} ${done===1?'day':'days'}"><strong>This week</strong><ol>${days.map(d=>`<li class="${practised.has(d.toDateString())?'on':''}${d.toDateString()===now.toDateString()?' today':''}"><i></i>${'SMTWTFS'[d.getDay()]}</li>`).join('')}</ol></section>`;
}

/* ---------- the journey so far ---------- */
const date=(day:number)=>new Date(day).toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'});
/** Words so far, one column a practised day: written under known under seen. */
function growth(days:readonly JourneyDay[]){
 /* the last fourteen calendar days, so a day with nothing new still has a place on the axis */
 const midnight=new Date().setHours(0,0,0,0),fortnight:number[]=[];
 for(let i=13;i>=0;i--){const d=new Date(midnight);d.setDate(d.getDate()-i);fortnight.push(d.getTime())}
 const sorted=[...days].sort((a,b)=>a.day-b.day),met=new Set<string>(),knew=new Set<string>(),wrote=new Set<string>();
 let at=0;
 const columns=fortnight.map(day=>{
  while(at<sorted.length&&sorted[at].day<=day){const d=sorted[at++];d.met.forEach(w=>met.add(w));d.knew.forEach(w=>knew.add(w));d.wrote.forEach(w=>wrote.add(w))}
  const write=wrote.size,know=[...knew].filter(w=>!wrote.has(w)).length;
  return {day,write,know,seen:met.size-write-know,total:met.size};
 });
 const peak=Math.max(1,...columns.map(c=>c.total));
 const seg=(cls:string,n:number)=>n?`<i class="${cls}" style="height:${(100*n/peak).toFixed(1)}%"></i>`:'';
 const today=new Date().setHours(0,0,0,0),short=(day:number)=>String(new Date(day).getDate());
 return `<p class="small">Words you have met, day by day</p><ol class="growth" aria-label="Words over your practice days">${columns.map(c=>`<li aria-label="${esc(date(c.day))}: ${c.total} words, ${c.know} known, ${c.write} written"><em aria-hidden="true">${c.total||''}</em><span aria-hidden="true">${seg('seen',c.seen)}${seg('know',c.know)}${seg('write',c.write)}</span><small aria-hidden="true">${esc(short(c.day))}</small></li>`).join('')}</ol>`;
}
const list=(label:string,words:readonly string[],cls:string)=>words.length?`<p><small>${label}</small><span class="chips">${words.slice(0,24).map(w=>`<button type="button" class="wchip ${cls}" data-explore="${esc(w)}" lang="zh-Hans">${esc(w)}</button>`).join('')}${words.length>24?`<small>+${words.length-24}</small>`:''}</span></p>`:'';
export function journeyMarkup(path:LearningPath,days:readonly JourneyDay[]){
 const {write,know,seen}=path.words;
 if(!days.length)return '<section class="section"><div class="tile"><p>Your journey starts with your first lesson. Every day you practise adds a column here.</p><a class="primary" href="#learn">Start</a></div></section>';
 return `<section class="section"><div class="totals"><p class="write"><strong>${write}</strong><small>can write</small></p><p class="know"><strong>${know}</strong><small>know</small></p><p class="seen"><strong>${seen}</strong><small>seen</small></p></div>
  <div class="tile">${growth(days)}</div></section>
 <section class="section"><h2>Chapters</h2><div class="tile chapter-bars">${path.chapters.map((c,i)=>`<p><span>${i+1} · ${esc(c.title)}</span><small>${c.done} of ${c.stops.length}</small>${bar(c.done,c.stops.length)}</p>`).join('')}</div></section>
 <section class="section"><h2>Day by day</h2><ol class="days">${[...days].reverse().slice(0,30).map(d=>`<li><h3>${esc(date(d.day))}</h3>${list('Met',d.met,'seen')}${list('Recognised on your own',d.knew,'know')}${list('Wrote from memory',d.wrote,'write')}${d.met.length+d.knew.length+d.wrote.length?'':'<p><small>Practised words you already had.</small></p>'}</li>`).join('')}</ol></section>`;
}
