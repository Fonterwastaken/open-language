/** One place to write a character and walk its links: the words it appears in,
 * the shapes it is built from and the characters that look like it. */
import {connections,hanCharacters} from '../../packages/learner-experience/src/connections.js';
import type {Pack} from '../../packages/language-ir/src/index.js';
import {mountTrace} from './trace.js';
import {webGraph,type WebNode} from './web-graph.js';
import {esc} from './screens.js';

export type ExplorerHost={pack:Pack;met:ReadonlySet<string>;play:(text:string)=>void;stop:()=>void};

const speaker='<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500h3l5-4v13l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" stroke-linecap="round"/></svg>';

/** The button that opens the explorer, drawn as a small graph. */
export function exploreTile(pack:Pack,form:string){
 const chars=hanCharacters(form);
 if(!chars.length||chars.length>6)return '';
 const linked=new Set(chars.flatMap(c=>connections(pack,c,new Set(),999).words.map(w=>w.form)));linked.delete(form);
 return `<button type="button" class="explore-tile" data-explore="${esc(chars.join(''))}"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 32L12 14M32 32l22-14M32 32L14 50M32 32l20 18"/><circle cx="12" cy="14" r="6"/><circle cx="54" cy="18" r="5"/><circle cx="14" cy="50" r="5"/><circle cx="52" cy="50" r="6"/><circle class="hub" cx="32" cy="32" r="14"/><text x="32" y="38" text-anchor="middle" lang="zh-Hans">${esc(chars[0])}</text></svg><span><strong>Write it &amp; see its links</strong><small>Stroke order${linked.size?` · ${linked.size} related ${linked.size===1?'word':'words'}`:''}</small></span><i aria-hidden="true">›</i></button>`;
}

let close:(()=>void)|null=null;
export function closeExplorer(){close?.()}
export const explorerOpen=()=>!!close;

/** One short writing turn between two exercises. Skippable, and nothing about
 * it is recorded as evidence. `done` runs once the learner moves on. */
export function openWriteStep(char:string,host:ExplorerHost,done:()=>void){
 closeExplorer();
 const data=connections(host.pack,char,host.met);
 const dialog=document.createElement('dialog');dialog.className='explorer write-step';dialog.setAttribute('aria-label','Write '+char);
 dialog.innerHTML=`<h2>Now write it</h2><div class="explorer-reading"><p><strong>${esc(data.pinyin)}</strong>${data.gloss?` <span>${esc(data.gloss)}</span>`:''}</p><button type="button" class="icon-btn" data-say aria-label="Listen to ${esc(char)}">${speaker}</button></div><div class="explorer-pad"></div><button type="button" class="textbutton" data-next>Skip</button>`;
 const next=dialog.querySelector<HTMLButtonElement>('[data-next]')!;
 let advance=true;
 const end=()=>{if(close!==abandon)return;close=null;window.removeEventListener('hashchange',abandon);host.stop();if(dialog.open)dialog.close();dialog.remove();if(advance)done()};
 const abandon=()=>{advance=false;end()};
 close=abandon;dialog.addEventListener('close',end);window.addEventListener('hashchange',abandon);
 next.onclick=end;dialog.querySelector<HTMLButtonElement>('[data-say]')!.onclick=()=>host.play(char);
 document.body.append(dialog);dialog.showModal();
 void mountTrace(dialog.querySelector<HTMLElement>('.explorer-pad')!,char,{onDone:()=>{next.textContent='Continue';next.className='primary big'}});
}

export function openExplorer(start:string,host:ExplorerHost){
 const first=hanCharacters(start);
 if(!first.length)return;
 closeExplorer();
 const dialog=document.createElement('dialog');dialog.className='explorer';dialog.setAttribute('aria-label','Write and explore');
 let tabs=first,char=first[0],memory=false;
 dialog.innerHTML=`<header><div class="explorer-tabs" role="group" aria-label="Characters"></div><button type="button" class="icon-btn" data-close aria-label="Close"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
  <div class="explorer-reading"></div>
  <div class="segmented" role="group" aria-label="Writing mode"><button type="button" data-mode="trace">Trace</button><button type="button" data-mode="memory">From memory</button></div>
  <div class="explorer-pad"></div>
  <section class="explorer-links"><h2>Linked in this course</h2><p class="small">Tap to grow it. Drag to move, pinch to zoom.</p><div class="explorer-web"></div><div class="graph-detail" role="status"></div></section>`;
 const show=()=>{
  const data=connections(host.pack,char,host.met);
  dialog.querySelector('.explorer-tabs')!.innerHTML=tabs.map(c=>`<button type="button" lang="zh-Hans" data-char="${esc(c)}" aria-pressed="${c===char}">${esc(c)}</button>`).join('');
  dialog.querySelector('.explorer-reading')!.innerHTML=`<p><strong>${esc(data.pinyin)}</strong>${data.gloss?` <span>${esc(data.gloss)}</span>`:''}</p><button type="button" class="icon-btn" data-say="${esc(char)}" aria-label="Listen to ${esc(char)}">${speaker}</button>`;
  dialog.querySelectorAll<HTMLElement>('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.mode==='memory')===memory)));
  void mountTrace(dialog.querySelector<HTMLElement>('.explorer-pad')!,char,{memory});
 };
 const detail=(node:WebNode)=>{
  const panel=dialog.querySelector<HTMLElement>('.graph-detail')!;
  const word=node.kind==='word'?connections(host.pack,hanCharacters(node.form)[0],host.met,999).words.find(w=>w.form===node.form):undefined;
  const data=word??connections(host.pack,node.form,host.met);
  panel.innerHTML=`<div><b lang="zh-Hans">${esc(node.form)}</b><span><strong>${esc(data.pinyin)}</strong><small>${esc(data.gloss)}</small></span><button type="button" class="icon-btn" data-say="${esc(node.form)}" aria-label="Listen to ${esc(node.form)}">${speaker}</button></div>${node.kind==='char'&&node.form!==char?`<p><button type="button" class="secondary compact" data-write="${esc(node.form)}">Write ${esc(node.form)}</button></p>`:''}`;
  panel.scrollIntoView({block:'nearest'});
 };
 dialog.addEventListener('click',ev=>{
  const el=(ev.target as Element).closest<HTMLButtonElement>('button');if(!el)return;
  if(el.hasAttribute('data-close'))closeExplorer();
  else if(el.dataset.char){char=el.dataset.char;show();web.focus(char)}
  else if(el.dataset.say)host.play(el.dataset.say);
  else if(el.dataset.mode){memory=el.dataset.mode==='memory';show()}
  else if(el.dataset.write){host.stop();char=el.dataset.write;if(!tabs.includes(char))tabs=[...first,char];show();el.parentElement!.remove();dialog.scrollTo({top:0})}
 });
 const done=()=>{if(close!==done)return;close=null;window.removeEventListener('hashchange',done);host.stop();if(dialog.open)dialog.close();dialog.remove()};
 close=done;dialog.addEventListener('close',done);window.addEventListener('hashchange',done);
 document.body.append(dialog);show();dialog.showModal();
 const web=webGraph(dialog.querySelector<HTMLElement>('.explorer-web')!,host,first.join('')===start?start:first.join(''),detail);
}
