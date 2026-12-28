/** Markup for the learner screens. Pure functions: data in, HTML out.
 * main.ts gathers evidence-based numbers and binds events; nothing here
 * computes or claims anything about what a learner knows. */

export const esc=(x:unknown)=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

/** Chinese practice-grid cells for short words; plain Han text for sentences
 * and for anything that is not Chinese. */
export function tian(form:string,size:'sm'|'md'|'lg'='md'){
 const chars=Array.from(form),cls=size==='md'?'':' '+size;
 if(chars.length>6||!chars.every(c=>/\p{Script=Han}/u.test(c)))return `<span class="tian plain${cls}" lang="zh-Hans">${esc(form)}</span>`;
 return `<span class="tian${cls}" lang="zh-Hans" role="img" aria-label="${esc(form)}">${chars.map(c=>`<span aria-hidden="true">${esc(c)}</span>`).join('')}</span>`;
}

export type Word={form:string;pinyin:string;gloss:string;known?:boolean;review?:boolean};
export type Row={icon:string;title:string;detail:string;href?:string;id?:string;end?:string;data?:string};

export function rows(list:(Row|false|undefined|'')[]){
 const items=list.filter((x):x is Row=>!!x);
 if(!items.length)return '';
 return `<div class="rows">${items.map(r=>{
  const inner=`<span class="ic" aria-hidden="true">${r.icon}</span><span><strong>${esc(r.title)}</strong><small>${esc(r.detail)}</small></span><span class="end" aria-hidden="true">${esc(r.end??'›')}</span>`;
  return r.href?`<a class="row-link" href="${r.href}">${inner}</a>`:`<button type="button" class="row-link" ${r.id?`id="${r.id}"`:''} ${r.data??''}>${inner}</button>`;
 }).join('')}</div>`;
}

const meter=(done:number,total:number,label:string)=>`<div class="meter" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${total||1}" aria-valuenow="${Math.min(done,total)}"><i style="width:${total?Math.min(100,100*done/total):0}%"></i></div>`;

export type Today={
 heading:string;title:string;description:string;module:string;action:string;words:Word[];done:number;total:number;
 minutes:number;options:readonly number[];due:number;
 goal?:{title:string;description:string;done:number;total:number};
 days:{label:string;practised:boolean;today:boolean}[];todayMinutes:number;goalReached:boolean;
 repair:string;more:Row[];error:string;
};
export function todayScreen(d:Today){
 return `<section class="screen today">
 <header class="screen-head"><h1>${esc(d.heading)}</h1></header>
 <div class="today-grid">
  <article class="next-card">
   <div class="next-title"><h2>${esc(d.title)}</h2><p>${esc(d.description)}</p></div>
   ${d.words.length?`<ul class="lesson-words" aria-label="Words in this lesson">${d.words.map(w=>`<li class="${w.known?'known':''}">${tian(w.form,'sm')}<span class="py">${esc(w.pinyin)}</span><span class="gl">${esc(w.gloss)}${w.known?'<span class="sr-only"> (recalled)</span>':''}</span></li>`).join('')}</ul>`:''}
   ${d.total?`<div class="stack tight"><div class="lesson-meta"><span>${esc(d.module)}</span><span>${d.done} of ${d.total} recalled</span></div>${meter(d.done,d.total,'Lesson progress')}</div>`:''}
   <div class="duration" role="group" aria-label="Session length">${d.options.map(n=>`<button type="button" data-quick-minutes="${n}" aria-pressed="${n===d.minutes}">${n} min</button>`).join('')}</div>
   <button class="primary big" id="start">${esc(d.action)}</button>
  </article>
  <div class="side">
   ${d.due?`<div class="tile attention"><h3>${d.due} ${d.due===1?'item is':'items are'} due for review</h3><p class="small">A quick recall now helps it stick.</p><button class="secondary" id="review-due">Review only</button></div>`:''}
   <div class="tile"><div class="section-head"><h3>This week</h3><small>${d.todayMinutes} of ${d.minutes} min today${d.goalReached?' ✓':''}</small></div>
    <ul class="week">${d.days.map(x=>`<li class="${x.practised?'on':''} ${x.today?'today':''}"><i aria-hidden="true"></i>${esc(x.label)}<span class="sr-only">${x.practised?' practised':' no practice'}</span></li>`).join('')}</ul></div>
   ${d.goal?`<div class="tile"><div class="section-head"><h3>Working toward</h3><a href="#progress">All goals</a></div><p><strong>${esc(d.goal.title)}</strong></p>${meter(d.goal.done,d.goal.total,'Goal progress')}<small>${d.goal.done} of ${d.goal.total} parts recalled on your own</small></div>`:''}
  </div>
 </div>
 ${d.repair}
 <section class="section"><h2>Something else</h2>${rows(d.more)}</section>
 <p class="error" role="alert">${esc(d.error)}</p>
</section>`;
}

export type Goal={title:string;description:string;done:number;total:number;checked:number;next?:{id:string;title:string}};
export type Progress={
 words:Word[];patterns:number;calendar:{day:string;label:string;count:number}[];
 goals:Goal[];skills:Row[];repairs:string;details:string;busy:boolean;
};
export function progressScreen(d:Progress){
 const known=d.words.filter(w=>!w.review).length,review=d.words.length-known,week=d.calendar.reduce((n,x)=>n+x.count,0),peak=Math.max(1,...d.calendar.map(x=>x.count));
 const chip=(g:Goal)=>g.total&&g.done>=g.total?(g.checked>=g.total?'<span class="chip good">Done</span>':'<span class="chip good">All recalled</span>'):g.done?'<span class="chip warn">In progress</span>':'<span class="chip">Not started</span>';
 const goal=(g:Goal)=>`<div class="goal"><div class="goal-head"><h3>${esc(g.title)}</h3>${chip(g)}</div><p class="small">${esc(g.description)}</p>${meter(g.done,g.total,g.title)}<small>${g.done} of ${g.total} recalled · ${g.checked} used in a new situation</small>${g.next&&!d.busy&&g.done<g.total?`<button type="button" class="textbutton compact" data-course-lesson="${esc(g.next.id)}">Practise “${esc(g.next.title)}”</button>`:''}</div>`;
 return `<section class="screen progress">
 <header class="screen-head"><h1>Your Mandarin</h1><p>Only what you answered without help counts here.</p></header>
 <section class="section"><div class="section-head"><h2>Words you can recall</h2><a href="#library">All words</a></div>
  ${d.words.length?`<div class="tile"><div class="row wrap"><span class="big-number">${known}</span><p class="small">${known===1?'word':'words'}${d.patterns?` and ${d.patterns} sentence ${d.patterns===1?'pattern':'patterns'}`:''}${review?` · ${review} to revisit (red frame)`:''}</p></div><ul class="collection">${d.words.slice(0,24).map(w=>`<li class="${w.review?'review':''}">${tian(w.form,'sm')}<span>${esc(w.pinyin)}</span></li>`).join('')}</ul></div>`:`<div class="empty"><p>Your words will collect here. A word appears once you recall it without a hint.</p><a class="primary compact" href="#learn">Start a lesson</a></div>`}
 </section>
 <section class="section"><h2>What you can do</h2><div class="rows">${d.goals.slice(0,3).map(goal).join('')}</div>${d.goals.length>3?`<details class="path-panel"><summary>${d.goals.length-3} more goals</summary><div class="rows">${d.goals.slice(3).map(goal).join('')}</div></details>`:''}</section>
 <section class="section"><div class="section-head"><h2>Last 7 days</h2><small>${week} new ${week===1?'word or pattern':'words and patterns'}</small></div><div class="tile"><ul class="bars" aria-label="New recalls per day">${d.calendar.map(x=>`<li><span>${x.count||''}</span><span class="track"><i style="height:${100*x.count/peak}%"></i></span><span>${esc(x.day)}</span><span class="sr-only">${x.count} on ${esc(x.label)}</span></li>`).join('')}</ul></div></section>
 ${d.repairs}
 <section class="section"><h2>Skills</h2>${rows(d.skills)}<small>Speaking and handwriting are practice only; nothing grades them.</small></section>
 <details class="path-panel"><summary>Detailed measurements</summary>${d.details}</details>
 <details class="path-panel"><summary>How progress is counted</summary><p class="small">A word counts when you type it without hints. Choosing from options, hinted answers and guided exercises do not count. A later mistake moves it back to “revisit”. These numbers describe written practice in this app; they are not a fluency level or a speaking score.</p></details>
</section>`;
}
