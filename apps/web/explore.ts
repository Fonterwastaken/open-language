/** One place to write a character and walk its links: the words it appears in,
 * the shapes it is built from and the characters that look like it. */
import {connections,hanCharacters,type Connections} from '../../packages/learner-experience/src/connections.js';
import type {Pack} from '../../packages/language-ir/src/index.js';
import {mountTrace} from './trace.js';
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

type Node={key:string;kind:'word'|'part'|'similar';form:string;small:string;met?:boolean};

function graph(data:Connections){
 const words:Node[]=data.words.map(w=>({key:'w'+w.form,kind:'word',form:w.form,small:w.gloss.split(/[;(]/u)[0].trim(),met:w.met}));
 const parts:Node[]=data.parts.map(p=>({key:'p'+p,kind:'part',form:p,small:'part'}));
 const similar:Node[]=data.similar.slice(0,2).map(s=>({key:'s'+s,kind:'similar',form:s,small:'same family'}));
 const list=[...words,...parts,...similar].slice(0,8);
 if(!list.length)return '<p class="small">No linked words in the course yet.</p>';
 const at=list.map((_,i)=>{const a=-Math.PI/2+2*Math.PI*(i+(list.length%4===0?.5:0))/list.length;return [50+37*Math.cos(a),50+40*Math.sin(a)]});
 return `<div class="graph"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${list.map((n,i)=>`<line class="${n.kind}" x1="50" y1="50" x2="${at[i][0].toFixed(1)}" y2="${at[i][1].toFixed(1)}"/>`).join('')}</svg><span class="graph-hub" lang="zh-Hans">${esc(data.char)}</span>${list.map((n,i)=>`<button type="button" class="graph-node ${n.kind}${n.met?' met':''}" style="left:${at[i][0].toFixed(1)}%;top:${at[i][1].toFixed(1)}%" data-node="${esc(n.form)}" data-kind="${n.kind}" aria-pressed="false"><b lang="zh-Hans">${esc(n.form)}</b><small>${esc(n.small)}</small></button>`).join('')}</div>`;
}

let close:(()=>void)|null=null;
export function closeExplorer(){close?.()}
export const explorerOpen=()=>!!close;

export function openExplorer(start:string,host:ExplorerHost){
 const first=hanCharacters(start);
 if(!first.length)return;
 closeExplorer();
 const dialog=document.createElement('dialog');dialog.className='explorer';dialog.setAttribute('aria-label','Write and explore');
 let tabs=first,char=first[0],memory=false;
 const draw=()=>{
  const data=connections(host.pack,char,host.met);
  dialog.innerHTML=`<header><div class="explorer-tabs" role="group" aria-label="Characters">${tabs.map(c=>`<button type="button" lang="zh-Hans" data-char="${esc(c)}" aria-pressed="${c===char}">${esc(c)}</button>`).join('')}</div><button type="button" class="icon-btn" data-close aria-label="Close"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
  <div class="explorer-reading"><p><strong>${esc(data.pinyin)}</strong>${data.gloss?` <span>${esc(data.gloss)}</span>`:''}</p><button type="button" class="icon-btn" data-say="${esc(char)}" aria-label="Listen to ${esc(char)}">${speaker}</button></div>
  <div class="segmented" role="group" aria-label="Writing mode"><button type="button" data-mode="trace" aria-pressed="${!memory}">Trace</button><button type="button" data-mode="memory" aria-pressed="${memory}">From memory</button></div>
  <div class="explorer-pad"></div>
  <section class="explorer-links"><h2>Linked in this course</h2>${graph(data)}<div class="graph-detail" role="status"></div></section>`;
  void mountTrace(dialog.querySelector<HTMLElement>('.explorer-pad')!,char,{memory});
 };
 const go=(next:string,form=next)=>{host.stop();tabs=hanCharacters(form);char=next;draw();dialog.scrollTop=0;dialog.querySelector<HTMLElement>(`[data-char="${char}"]`)?.focus({preventScroll:true})};
 const detail=(form:string,kind:string)=>{
  const data=connections(host.pack,char,host.met),word=data.words.find(w=>w.form===form);
  if(kind!=='word'||!word){go(form);return}
  dialog.querySelectorAll('[data-node]').forEach(n=>n.setAttribute('aria-pressed',String(n.getAttribute('data-node')===form)));
  const panel=dialog.querySelector<HTMLElement>('.graph-detail')!;
  panel.innerHTML=`<div><b lang="zh-Hans">${esc(word.form)}</b><span><strong>${esc(word.pinyin)}</strong><small>${esc(word.gloss)}</small></span><button type="button" class="icon-btn" data-say="${esc(word.form)}" aria-label="Listen to ${esc(word.form)}">${speaker}</button></div><p>${hanCharacters(word.form).filter(c=>c!==char).map(c=>`<button type="button" class="secondary compact" data-walk="${esc(c)}" data-in="${esc(word.form)}">Explore ${esc(c)}</button>`).join('')}</p>`;
  panel.scrollIntoView({block:'nearest'});
 };
 dialog.addEventListener('click',ev=>{
  const el=(ev.target as Element).closest<HTMLButtonElement>('button');if(!el)return;
  if(el.hasAttribute('data-close'))closeExplorer();
  else if(el.dataset.char){char=el.dataset.char;draw()}
  else if(el.dataset.say)host.play(el.dataset.say);
  else if(el.dataset.mode){memory=el.dataset.mode==='memory';draw()}
  else if(el.dataset.node)detail(el.dataset.node,el.dataset.kind!);
  else if(el.dataset.walk)go(el.dataset.walk,el.dataset.in);
 });
 const done=()=>{if(close!==done)return;close=null;window.removeEventListener('hashchange',done);host.stop();if(dialog.open)dialog.close();dialog.remove()};
 close=done;dialog.addEventListener('close',done);window.addEventListener('hashchange',done);
 document.body.append(dialog);draw();dialog.showModal();
}
