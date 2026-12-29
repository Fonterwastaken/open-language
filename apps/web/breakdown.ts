/** The breakdown window: a word as a small tree of characters and their parts.
 * Tap a word to move to it, or write a character from here. */
import type {Pack} from '../../packages/language-ir/src/index.js';
import {breakdownWord,wordsIn,type CharacterBreakdown,type Origins,type Part} from '../../packages/learner-experience/src/word-breakdown.js';
import {esc} from './screens.js';

export type BreakdownHost={pack:Pack;met:ReadonlySet<string>;play:(text:string)=>void;stop:()=>void;write:(char:string)=>void};

const icon=(d:string)=>`<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const speaker=icon('M4 9.5h3l5-4v13l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11');
const cross=icon('M6 6l12 12M18 6L6 18');

let loaded:Promise<Origins>|undefined;
/** Fetched on first use; a word still opens without it, just with no parts. */
const origins=()=>loaded??=fetch('./character-data/origins.json').then(r=>r.ok?r.json():Promise.reject()).then(d=>d.characters as Origins).catch(()=>{loaded=undefined;return {} as Origins});

const role={meaning:'meaning',sound:'sound','':'part'} as const;
const branch=(parts:readonly Part[]):string=>parts.length?`<ul>${parts.map(p=>`<li><button type="button" class="bd-node ${role[p.role]}" ${p.parts.length?'data-open aria-expanded="false"':'disabled'}><b lang="zh-Hans">${esc(p.char)}</b><span>${esc([p.pinyin,p.meaning].filter(Boolean).join(' · ')||'a shape')}</span>${p.role?`<small>${p.role}</small>`:''}</button>${p.parts.length?`<div hidden>${branch(p.parts)}</div>`:''}</li>`).join('')}</ul>`:'';
const character=(c:CharacterBreakdown)=>`<section class="bd-char">
 <div class="bd-tree"><div class="bd-node root"><b lang="zh-Hans">${esc(c.char)}</b><span><strong>${esc(c.pinyin)}</strong> ${esc(c.meaning)}</span></div>${branch(c.parts)}</div>
 ${c.story?`<p>${esc(c.story)}</p>`:''}
 ${c.words.length?`<p class="bd-label">Also in</p><div class="bd-kin">${c.words.map(w=>`<button type="button" data-word="${esc(w.form)}"${w.met?' class="met"':''}><b lang="zh-Hans">${esc(w.form)}</b><span>${esc(w.gloss.split(/[;(]/u)[0].trim())}</span></button>`).join('')}</div>`:''}
 <button type="button" class="textbutton" data-write="${esc(c.char)}">Write ${esc(c.char)}</button>
</section>`;

let close:(()=>void)|null=null;
export const closeBreakdown=()=>close?.();

export async function openBreakdown(form:string,host:BreakdownHost){
 closeBreakdown();
 const dialog=document.createElement('dialog');dialog.className='explorer breakdown';dialog.setAttribute('aria-label','Break down '+form);
 const back:string[]=[];
 let now=form,data:Origins={};
 const show=()=>{
  const words=wordsIn(host.pack,now),sentence=words.length>1&&!host.pack.units.some(u=>u.form===now);
  const word=sentence?undefined:breakdownWord(host.pack,data,now,host.met);
  dialog.innerHTML=`<header>${back.length?`<button type="button" class="icon-btn" data-back aria-label="Back">${icon('m15 5-7 7 7 7')}</button>`:'<span></span>'}<button type="button" class="icon-btn" data-close aria-label="Close">${cross}</button></header>
  <div class="bd-head"><button type="button" class="bd-say" data-say="${esc(now)}" aria-label="Listen"><b lang="zh-Hans">${esc(now)}</b>${speaker}</button>${word?`<p><strong>${esc(word.pinyin)}</strong> ${esc(word.gloss)}</p>`:''}</div>
  ${word?word.characters.map(character).join(''):`<p class="bd-label">The words in it</p><div class="bd-kin">${words.map(w=>{const x=breakdownWord(host.pack,data,w);return `<button type="button" data-word="${esc(w)}" class="met"><b lang="zh-Hans">${esc(w)}</b><span>${esc(x.pinyin)} · ${esc(x.gloss.split(/[;(]/u)[0].trim())}</span></button>`}).join('')}</div>`}
  ${word?'<p class="small bd-source">Parts and explanations from <a href="./character-data/origins-licence/NOTICE-makemeahanzi.txt" target="_blank" rel="noopener">Make Me a Hanzi</a> (LGPL). A memory aid, not checked history.</p>':''}`;
  dialog.scrollTop=0;
 };
 dialog.addEventListener('click',event=>{
  const el=(event.target as Element).closest<HTMLElement>('button');if(!el)return;
  if(el.hasAttribute('data-close'))done();
  else if(el.hasAttribute('data-back')){now=back.pop()!;show()}
  else if(el.dataset.say)host.play(el.dataset.say);
  else if(el.dataset.word){back.push(now);now=el.dataset.word;show()}
  else if(el.dataset.write){done();host.write(el.dataset.write)}
  else if(el.hasAttribute('data-open')){const more=el.nextElementSibling as HTMLElement;more.hidden=!more.hidden;el.setAttribute('aria-expanded',String(!more.hidden))}
 });
 const done=()=>{if(close!==done)return;close=null;window.removeEventListener('hashchange',done);host.stop();if(dialog.open)dialog.close();dialog.remove()};
 close=done;dialog.addEventListener('close',done);window.addEventListener('hashchange',done);
 document.body.append(dialog);show();dialog.showModal();
 data=await origins();if(dialog.isConnected&&Object.keys(data).length)show();
}
