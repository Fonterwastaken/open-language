/** Trace a character stroke by stroke over its outline. Guidance, not a grade:
 * nothing here is recorded as evidence of what the learner can write. */
import {handwritingFeedback,type Stroke} from '../../packages/learner-experience/src/handwriting.js';
import {glyphData} from './art.js';
import {esc} from './screens.js';

export async function mountTrace(host:HTMLElement,char:string,{memory=false,onDone}:{memory?:boolean;onDone?:()=>void}={}){
 host.innerHTML='<p class="small" role="status">Loading strokes…</p>';
 const data=await glyphData(char);
 if(!host.isConnected)return;
 if(!data){host.innerHTML='<p class="small" role="status">Stroke data is not available offline yet. Try again when online.</p>';return}
 const medians=data.medians.map(m=>m.map(([x,y])=>[x,900-y] as const));
 const total=medians.length;let index=0,misses=0,ink:[number,number][]=[];let drawing=false;
 host.innerHTML=`<svg class="trace-pad${memory?' memory':''}" viewBox="0 0 1024 1024" role="img" aria-label="${memory?'Write':'Trace'} ${esc(char)}, ${total} strokes"><rect class="trace-grid" x="4" y="4" width="1016" height="1016" rx="56"/><path class="trace-lines" d="M0 512H1024M512 0V1024M0 0L1024 1024M1024 0L0 1024"/><g transform="translate(0 900) scale(1 -1)">${data.strokes.map((s,i)=>`<path class="trace-stroke" data-stroke="${i}" d="${esc(s)}"/>`).join('')}</g><polyline class="trace-guide"/><circle class="trace-start" r="34"/><text class="trace-number" text-anchor="middle"></text><polyline class="trace-ink"/></svg><p class="small trace-status" role="status"></p><div class="row"><button type="button" class="secondary compact" data-trace-show>Show next stroke</button><button type="button" class="textbutton compact" data-trace-reset>Start over</button></div>`;
 const svg=host.querySelector('svg')!,strokes=host.querySelectorAll<SVGPathElement>('.trace-stroke'),guide=host.querySelector('.trace-guide')!,start=host.querySelector('.trace-start')!,number=host.querySelector('.trace-number')!,line=host.querySelector('.trace-ink')!,status=host.querySelector('.trace-status')!;
 const draw=(message='')=>{
  strokes.forEach((p,i)=>{p.classList.toggle('done',i<index);p.classList.toggle('next',i===index)});
  const m=medians[index];line.setAttribute('points','');
  guide.setAttribute('points',m?m.map(p=>p.join(',')).join(' '):'');
  for(const el of [start,number,guide])el.toggleAttribute('hidden',!m);
  if(m){start.setAttribute('cx',String(m[0][0]));start.setAttribute('cy',String(m[0][1]));number.setAttribute('x',String(m[0][0]));number.setAttribute('y',String(m[0][1]+16));number.textContent=String(index+1)}
  if(!m&&onDone){onDone();onDone=undefined}
  svg.classList.toggle('complete',!m);svg.classList.toggle('helping',misses>=2);
  status.textContent=message||(m?`Stroke ${index+1} of ${total}`:(memory?'All strokes written.':'All strokes traced.'));
 };
 const point=(e:PointerEvent):[number,number]=>{const r=svg.getBoundingClientRect();return [(e.clientX-r.left)/r.width*1024,(e.clientY-r.top)/r.height*1024]};
 svg.addEventListener('pointerdown',e=>{if(index>=total)return;e.preventDefault();svg.setPointerCapture(e.pointerId);drawing=true;ink=[point(e)];line.setAttribute('points',ink[0].join(','))});
 svg.addEventListener('pointermove',e=>{if(!drawing)return;ink.push(point(e));line.setAttribute('points',ink.map(p=>p.join(',')).join(' '))});
 svg.addEventListener('pointercancel',()=>{drawing=false;draw()});
 svg.addEventListener('pointerup',()=>{
  if(!drawing)return;drawing=false;
  const unit=(s:readonly (readonly [number,number])[]):Stroke=>s.map(([x,y])=>[x/1024,y/1024] as const);
  const result=handwritingFeedback([unit(ink)],[unit(medians[index])]);
  if(result.kind==='matched'){index++;misses=0;draw()}
  else{misses++;draw(result.kind==='direction'?'Other way round.':memory&&misses<2?'Not that stroke. Try again.':'Not that shape. Start at the number.')}
 });
 host.querySelector<HTMLButtonElement>('[data-trace-show]')!.onclick=()=>{if(index<total){index++;misses=0;draw()}};
 host.querySelector<HTMLButtonElement>('[data-trace-reset]')!.onclick=()=>{index=0;misses=0;draw()};
 draw();
}
