/** Markup for the learner screens. Pure functions: data in, HTML out.
 * main.ts gathers evidence-based numbers and binds events; nothing here
 * computes or claims anything about what a learner knows. */

export const esc=(x:unknown)=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

const backIcon='<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>';
/** The one header every screen uses, so titles stay put between screens. */
export function pageHead(title:string,back?:{label:string;href?:string;id?:string},aside=''){
 const b=!back?'':back.href?`<a class="icon-btn page-back" href="${back.href}" aria-label="${esc(back.label)}">${backIcon}</a>`:`<button type="button" class="icon-btn page-back" id="${back.id}" aria-label="${esc(back.label)}">${backIcon}</button>`;
 return `<header class="screen-head page-head">${b}<h1>${esc(title)}</h1>${aside}</header>`;
}

/** A stretch of the path: stops behind, the one you are on, and the flag at the end.
 * Long chapters show a window around the current stop. */
export function track(done:number,total:number){
 const size=Math.min(total,11),from=Math.max(0,Math.min(done-2,total-size));
 const stops=Array.from({length:size},(_,i)=>{const at=from+i;return `<i class="${at<done?'d':at===done?'h':''}"></i>`}).join('<u></u>');
 return `<div class="road" role="img" aria-label="${Math.min(done,total)} of ${total} stops done">${stops}<u></u><i class="flag"></i></div>`;
}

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

const playIcon='<svg class="ui-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15a1 1 0 0 0 1.500.87l12-7.500a1 1 0 0 0 0-1.740l-12-7.500A1 1 0 0 0 7 4.500z"/></svg>';

export function ring(done:number,total:number,label:string){
 const f=total?Math.min(1,done/total):0,c=2*Math.PI*16;
 return `<svg class="ring" viewBox="0 0 40 40" role="img" aria-label="${esc(label)}"><circle cx="20" cy="20" r="16"/><circle class="ring-fill" cx="20" cy="20" r="16" stroke-dasharray="${(c*f).toFixed(1)} ${c.toFixed(1)}"/>${f>=1?'<path d="m13 20 5 5 9-10"/>':''}</svg>`;
}

export type Place={id:string;title:string;detail:string;lessonId?:string};
export function placeCard(p:Place,art:string){
 const inner=`${art}<strong>${esc(p.title)}</strong><small>${esc(p.detail)}</small>`;
 return p.lessonId?`<button type="button" class="place" data-course-lesson="${esc(p.lessonId)}">${inner}</button>`:`<a class="place" href="#course">${inner}</a>`;
}

export type Today={reading:string;
 /** Where the learner is on the path, their words and their week. */
 journey:string;
 title:string;description:string;action:string;art:{html:string;bg:string;fg:string};goalReached:boolean;
 todayMinutes:number;minutes:number;streak:number;
 repair:string;error:string;
};
export function todayScreen(d:Today){
 const mins=Math.floor(d.todayMinutes);
 return `<section class="screen today">
 ${pageHead('Today',undefined,`<a class="goal-ring" href="#settings" aria-label="${mins} of ${d.minutes} minutes practised today. Change your daily goal"><span><strong>${mins} of ${d.minutes} min</strong><small>${d.streak?`${d.streak} ${d.streak===1?'day':'days'} running`:d.goalReached?'Goal reached':'Daily goal'}</small></span>${ring(d.todayMinutes,d.minutes,'Daily goal')}</a>`)}
 <article class="hero" style="--hero:${d.art.bg};--hero-ink:${d.art.fg}">${d.art.html}<div class="hero-copy"><h2>${esc(d.title)}</h2><p>${esc(d.description)}</p><button type="button" class="primary big hero-start" id="start">${playIcon}${esc(d.action)}</button></div></article>
 ${d.journey}
 ${d.reading}
 ${d.repair}
 <p class="error" role="alert">${esc(d.error)}</p>
</section>`;
}

export type Activity={title:string;detail:string;icon:string;href?:string;id?:string};
export const resumeLink='<a class="saved-lesson-link" href="#learn"><span><strong>Resume your lesson</strong><small>Conversation and speaking open again once it is finished.</small></span><span aria-hidden="true">›</span></a>';
export function waysToPractise(activities:Activity[]){
 const tile=(a:Activity)=>{const inner=`<span class="ic" aria-hidden="true">${a.icon}</span><strong>${esc(a.title)}</strong><small>${esc(a.detail)}</small>`;return a.href?`<a class="activity" href="${a.href}">${inner}</a>`:`<button type="button" class="activity" id="${a.id}">${inner}</button>`};
 return `<section class="section"><h2>Ways to practise</h2><div class="activity-grid">${activities.map(tile).join('')}</div></section>`;
}
export function placesScreen(d:{resume:boolean;error:string;places:string;activities:Activity[];repair:string}){
 const tile=(a:Activity)=>{const inner=`<span class="ic" aria-hidden="true">${a.icon}</span><strong>${esc(a.title)}</strong><small>${esc(a.detail)}</small>`;return a.href?`<a class="activity" href="${a.href}">${inner}</a>`:`<button type="button" class="activity" id="${a.id}">${inner}</button>`};
 return `<section class="screen practice-hub">${d.resume?'<a class="saved-lesson-link" href="#learn"><span><strong>Resume your lesson</strong><small>Conversation and speaking open again once it is finished.</small></span><span aria-hidden="true">›</span></a>':''}${pageHead('Places')}<p class="error" role="alert">${esc(d.error)}</p>
 ${d.places?`<div class="place-grid">${d.places}</div><a class="textbutton" href="#course">All lessons</a>`:''}
 <section class="section"><h2>Ways to practise</h2><div class="activity-grid">${d.activities.map(tile).join('')}</div></section>
 ${d.repair}</section>`;
}

/** The way into the character map. */
export const mapEntry=(lit:number)=>`<a class="map-entry" href="#map"><span><strong>Your character map</strong><small>${lit?`${lit} ${lit===1?'character':'characters'} lit`:'Lights up as you learn'}</small></span><i aria-hidden="true">›</i></a>`;

export function vocabularyHeader(d:{lit:number;understood:number;due:number;written:number;estimate?:{estimate:number;total:number;when:string}}){
 const [count,what]=d.understood||!d.due?[d.understood,`${d.understood===1?'word':'words'} you understand`]:[d.due,`${d.due===1?'word':'words'} to check`];
 return `<section class="vocab"><p class="vocab-number"><strong>${count}</strong><span>${what}</span></p>
 <div class="row wrap">${d.due?`<a class="primary" href="#check">${playIcon}Check ${Math.min(d.due,10)} ${Math.min(d.due,10)===1?'word':'words'}</a>`:''}<button type="button" class="secondary" id="size-test">${d.estimate?'Measure again':'Measure my vocabulary'}</button></div>
 ${d.estimate?`<p class="small">Estimate on ${esc(d.estimate.when)}: about ${d.estimate.estimate.toLocaleString('en')} of the ${d.estimate.total.toLocaleString('en')} words in this course.</p>`:''}
 <p class="small"><a href="#progress">${d.written?`${d.written} written from memory · `:''}See progress ›</a></p></section>
 ${mapEntry(d.lit)}`;
}

export type CheckCard={index:number;total:number;form:string;sizing:boolean;answered?:{ok:boolean;typed:string;meaning:string;pinyin:string;self:boolean}};
export function checkScreen(d:CheckCard){
 const a=d.answered;
 return `<section class="exercise lesson-screen check-screen">
 <header class="lesson-top"><a class="icon-btn" href="#library" aria-label="Stop checking"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a><div class="meter" role="progressbar" aria-label="Words checked" aria-valuemin="0" aria-valuemax="${d.total}" aria-valuenow="${d.index}"><i style="width:${100*d.index/d.total}%"></i></div><small>${d.index+1} / ${d.total}</small></header>
 <div class="check-word">${tian(d.form,'lg')}${a?`<p class="check-pinyin">${esc(a.pinyin)}</p>`:''}</div>
 ${a?`<div class="feedback ${a.ok?'':'wrong'}" role="status" tabindex="-1"><strong>${a.ok?'You knew it':a.typed?'Not the listed meaning':'Here it is'}</strong><p class="check-meaning">${esc(a.meaning)}</p>${!a.ok&&a.typed?`<p class="small">You wrote “${esc(a.typed)}”.</p><button type="button" class="textbutton compact" id="check-self">${a.self?'Counted':'Mine means the same'}</button>`:''}<button type="button" class="secondary compact" id="check-listen">Listen</button></div><div class="lesson-action"><button type="button" class="primary" id="check-next">${d.index+1<d.total?'Next':'Finish'}</button></div>`
 :`<form id="check-form" class="check-form"><label for="meaning">What does it mean?</label><input id="meaning" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120" placeholder="Type it in English" enterkeyhint="done"><div class="lesson-action"><button type="submit" class="primary">Check</button><button type="button" class="textbutton" id="check-skip">I don’t know</button></div></form>`}
</section>`;
}

export function checkDoneScreen(d:{sizing:boolean;right:number;total:number;understood:number;estimate?:{estimate:number;total:number};missed:{form:string;pinyin:string;gloss:string}[]}){
 return `<section class="screen check-done">
 <header class="done-head">${ring(1,1,'Check finished')}<div><h1>${d.estimate?`About ${d.estimate.estimate.toLocaleString('en')} words`:`${d.right} of ${d.total}`}</h1><p>${d.estimate?`of the ${d.estimate.total.toLocaleString('en')} in this course. You knew ${d.right} of ${d.total} sampled.`:`You understand ${d.understood} ${d.understood===1?'word':'words'} so far.`}</p></div></header>
 ${d.missed.length?`<section class="section"><h2>${d.sizing?'Words you didn’t know':'Coming back soon'}</h2>${trackList(d.missed)}</section>`:''}
 <a class="primary big" href="#library">Done</a>
</section>`;
}

export function trackList(words:{form:string;pinyin:string;gloss:string}[]){
 return `<ul class="tracks">${words.map(w=>`<li><b lang="zh-Hans">${esc(w.form)}</b><span><strong>${esc(w.pinyin)}</strong><small>${esc(w.gloss)}</small></span><button type="button" class="icon-btn" data-track="${esc(w.form)}" aria-label="Listen to ${esc(w.form)}">${playIcon}</button></li>`).join('')}</ul>`;
}

export type Goal={title:string;description:string;done:number;total:number;checked:number;started?:boolean;next?:{id:string;title:string}};
export type Progress={
 journey:string;
 goals:Goal[];skills:Row[];repairs:string;details:string;busy:boolean;strength:Strengths;
};
/** How firmly the course words are held, by chapter. Levels 0-4, see word-strength. */
export type Strengths={total:number;learned:number;durable:number;chapters:{title:string;levels:number[]}[]};
const pct=(n:number,total:number)=>total?Math.round(100*n/total):0;
/** Every word of the course as one square, coloured by how firmly it is held. The number is a count, not a grade. */
export function strengthPanel(s:Strengths){
 const legend=['Not met','Met','Fading','Learned','Durable'].map((label,i)=>`<li><i data-level="${i}" aria-hidden="true"></i>${label}</li>`).join('');
 return `<section class="section strength" aria-label="Word strength">
 <div class="strength-head">${ring(s.learned,s.total,'Words learned')}<div><strong class="big-number">${pct(s.learned,s.total)}%</strong><p class="small">of the course words are learned, and ${s.durable} are durable. Counted from your own record, not a test score.</p></div></div>
 <ul class="strength-legend">${legend}</ul>
 <div class="strength-chapters">${s.chapters.map(c=>{const learned=c.levels.filter(l=>l>=3).length;return `<details class="strength-chapter"><summary><span>${esc(c.title)}</span><b>${pct(learned,c.levels.length)}%</b></summary><div class="strength-grid" role="img" aria-label="${learned} of ${c.levels.length} words learned">${c.levels.map(l=>`<i data-level="${l}"></i>`).join('')}</div></details>`}).join('')}</div>
 </section>`;
}
export function progressScreen(d:Progress){
 const chip=(g:Goal)=>g.total&&g.done>=g.total?(g.checked>=g.total?'<span class="chip good">Done</span>':'<span class="chip good">All recalled</span>'):g.done||g.started?'<span class="chip warn">In progress</span>':'<span class="chip">Not started</span>';
 const goal=(g:Goal)=>`<div class="goal"><div class="goal-head"><h3>${esc(g.title)}</h3>${chip(g)}</div><p class="small">${esc(g.description)}</p>${meter(g.done,g.total,g.title)}<small>${g.done} of ${g.total} recalled · ${g.checked} used in a new situation</small>${g.next&&!d.busy&&g.done<g.total?`<button type="button" class="textbutton compact" data-course-lesson="${esc(g.next.id)}">Practise “${esc(g.next.title)}”</button>`:''}</div>`;
 return `<section class="screen progress">
 ${pageHead('Your journey',{label:'Back to your path',href:'#explore'})}
 ${d.journey}
 ${strengthPanel(d.strength)}
 <details class="path-panel"><summary>What you can do</summary><div class="rows">${d.goals.map(goal).join('')}</div></details>
 ${d.repairs}
 <section class="section"><h2>Skills</h2>${rows(d.skills)}</section>
 <details class="path-panel"><summary>Detailed measurements</summary>${d.details}</details>
 <details class="path-panel"><summary>How progress is counted</summary><p class="small">Seen: you have met the word. Know: you picked or typed its meaning in a review, with no help. Can write: you typed it from memory. Tiles and hints count as practice, not as proof.</p></details>
</section>`;
}
