/** One canvas of course links that grows where you tap: a character opens its
 * words and shapes, a word opens its other characters. Nothing already drawn
 * moves, so the picture stays where you left it. */
import {connections,hanCharacters} from '../../packages/learner-experience/src/connections.js';
import {esc} from './screens.js';
import {panZoom,zoomControls} from './panzoom.js';
import type {ExplorerHost} from './explore.js';

export type WebNode={key:string;kind:'char'|'word';form:string;x:number;y:number;from?:WebNode;open:boolean;met:boolean};

export function webGraph(root:HTMLElement,host:ExplorerHost,start:string,onPick:(node:WebNode)=>void){
 root.innerHTML=`<div class="web-frame"><svg class="web" viewBox="-180 -180 360 360" aria-label="Linked words and shapes. Drag to move, pinch to zoom."><g></g></svg>${zoomControls}</div>`;
 const svg=root.querySelector<SVGSVGElement>('svg')!,group=svg.querySelector<SVGGElement>('g')!;
 const nodes=new Map<string,WebNode>(),edges=new Map<string,[WebNode,WebNode]>();
 const width=svg.clientWidth||360,height=svg.clientHeight||340;
 svg.setAttribute('viewBox',`${-width/2} ${-height/2} ${width} ${height}`);
 const view={x:0,y:0,k:1},pan=panZoom(svg,group,view);
 root.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach(b=>b.onclick=()=>pan.zoom(Number(b.dataset.zoom)));
 let selected='';

 const join=(a:WebNode,b:WebNode)=>{if(a!==b)edges.set([a.key,b.key].sort().join('|'),[a,b])};
 const node=(kind:WebNode['kind'],form:string,from?:WebNode,met=false)=>{
  const key=kind[0]+form,old=nodes.get(key);
  if(old){if(from)join(from,old);return undefined}
  const made:WebNode={key,kind,form,x:0,y:0,from,open:false,met};nodes.set(key,made);if(from)join(from,made);return made;
 };
 const grow=(p:WebNode)=>{
  if(p.open)return;p.open=true;
  const data=p.kind==='char'?connections(host.pack,p.form,host.met,5):undefined;
  const fresh=(data
   ?[...data.words.map(w=>node('word',w.form,p,w.met)),...data.parts.map(c=>node('char',c,p)),...data.similar.slice(0,2).map(c=>node('char',c,p))]
   :hanCharacters(p.form).map(c=>node('char',c,p))).filter((n):n is WebNode=>!!n);
  const away=p.from?Math.atan2(p.y-p.from.y,p.x-p.from.x):-Math.PI/2,arc=p.from?Math.PI*1.1:Math.PI*2;
  fresh.forEach((n,i)=>{const a=away+(p.from?(i+.5)/fresh.length-.5:(i+(fresh.length%4===0?.5:0))/fresh.length)*arc;n.x=p.x+Math.cos(a)*112;n.y=p.y+Math.sin(a)*112});
  for(let round=0;round<120;round++)for(const n of fresh)for(const other of nodes.values()){
   if(other===n)continue;
   const dx=n.x-other.x,dy=(n.y-other.y)*1.5,d=Math.hypot(dx,dy);
   if(d<88){const push=(88-d)/(d||1)/3;n.x+=(dx||1)*push;n.y+=(dy||1)*push/1.5}
  }
 };
 const shape=(n:WebNode)=>{
  const chosen=n.key===selected,cls=`web-node ${n.kind}${n.met?' met':''}${n.open?' open':''}${chosen?' chosen':''}`;
  const w=Math.max(64,Array.from(n.form).length*22+24);
  const word=n.kind==='word'?connections(host.pack,hanCharacters(n.form)[0],host.met,999).words.find(x=>x.form===n.form):undefined;
  const gloss=word?.gloss.split(/[;(,]/u)[0].trim()??'';
  return `<g class="${cls}" role="button" tabindex="0" data-key="${esc(n.key)}" aria-pressed="${chosen}" aria-label="${esc(n.form)}" transform="translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})">${n.kind==='char'
   ?`<circle r="27"/><text class="form" y="9" lang="zh-Hans">${esc(n.form)}</text>`
   :`<rect x="${-w/2}" y="-24" width="${w}" height="48" rx="14"/><text class="form" y="${gloss?0:7}" lang="zh-Hans">${esc(n.form)}</text><text class="gloss" y="17">${esc(gloss.length>12?gloss.slice(0,11)+'…':gloss)}</text>`}</g>`;
 };
 const render=()=>{group.innerHTML=[...edges.values()].map(([a,b])=>`<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}"/>`).join('')+[...nodes.values()].map(shape).join('')};
 /* a node is dragged by its own hold; the nodes linked to it follow on a spring, so the shape keeps its look.
  * Dragging the empty canvas still pans, and a drag never counts as a tap. */
 let drag:{node:WebNode;moved:boolean}|undefined,dragged=false;
 const world=(cx:number,cy:number)=>{const r=svg.getBoundingClientRect(),unit=svg.viewBox.baseVal.width/(r.width||1);return {x:((cx-r.left-r.width/2)*unit-view.x)/view.k,y:((cy-r.top-r.height/2)*unit-view.y)/view.k}};
 svg.addEventListener('pointerdown',e=>{
  dragged=false;
  const el=(e.target as Element).closest<SVGGElement>('[data-key]'),n=el&&nodes.get(el.dataset.key!);
  if(!n)return;
  e.stopPropagation();drag={node:n,moved:false};svg.setPointerCapture(e.pointerId);
 },true);
 svg.addEventListener('pointermove',e=>{
  if(!drag)return;
  const p=world(e.clientX,e.clientY),n=drag.node;
  if(!drag.moved&&Math.hypot(p.x-n.x,p.y-n.y)<4)return;
  drag.moved=true;n.x=p.x;n.y=p.y;
  for(const [a,b] of edges.values()){
   const other=a===n?b:b===n?a:undefined;if(!other)continue;
   const ang=Math.atan2(other.y-n.y,other.x-n.x),tx=n.x+Math.cos(ang)*112,ty=n.y+Math.sin(ang)*112;
   other.x+=(tx-other.x)*.25;other.y+=(ty-other.y)*.25;
  }
  render();
 });
 const release=()=>{if(!drag)return;dragged=drag.moved;drag=undefined};
 svg.addEventListener('pointerup',release);svg.addEventListener('pointercancel',release);
 svg.addEventListener('click',e=>{if(dragged){e.stopPropagation();e.preventDefault();dragged=false}},true);
 let frame=0;
 const centre=(n:WebNode)=>{
  cancelAnimationFrame(frame);
  /* the middle of the node and what hangs off it, so neither gets cut off */
  const near=[n,...[...edges.values()].flatMap(([a,b])=>a===n?[b]:b===n?[a]:[])];
  const middle=(at:(p:WebNode)=>number)=>(Math.min(...near.map(at))+Math.max(...near.map(at)))/2;
  const from={x:view.x,y:view.y},to={x:-middle(p=>p.x)*view.k,y:-middle(p=>p.y)*view.k},began=performance.now();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){Object.assign(view,to);pan.apply();return}
  const step=(now:number)=>{const t=Math.min(1,(now-began)/260),e=1-(1-t)**3;view.x=from.x+(to.x-from.x)*e;view.y=from.y+(to.y-from.y)*e;pan.apply();if(t<1)frame=requestAnimationFrame(step)};
  frame=requestAnimationFrame(step);
 };
 const select=(n:WebNode,move=true)=>{grow(n);selected=n.key;render();if(move)centre(n);onPick(n)};
 const pick=(e:Event)=>{const el=(e.target as Element).closest<SVGGElement>('[data-key]'),n=el&&nodes.get(el.dataset.key!);if(n){select(n);if(e.type==='keydown')group.querySelector<SVGGElement>(`[data-key="${CSS.escape(n.key)}"]`)?.focus()}};
 svg.addEventListener('click',pick);
 svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(e)}});

 const chars=hanCharacters(start),first=node('char',chars[0])!;
 grow(first);
 const whole=chars.length>1?nodes.get('w'+start):undefined;
 if(whole)grow(whole);
 selected=first.key;render();
 return {focus(char:string){const n=nodes.get('c'+char)??node('char',char)!;grow(n);selected=n.key;render();centre(n)}};
}
