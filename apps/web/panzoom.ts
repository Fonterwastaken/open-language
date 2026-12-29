/** Drag to move, pinch or wheel to zoom, for one SVG group inside a viewport
 * whose viewBox is centred on 0,0. A drag never counts as a tap on a node. */
export type View={x:number;y:number;k:number};

export function panZoom(svg:SVGSVGElement,group:SVGGElement,view:View,{min=.35,max=4}={}){
 const apply=()=>group.setAttribute('transform',`translate(${view.x.toFixed(1)} ${view.y.toFixed(1)}) scale(${view.k.toFixed(3)})`);
 /* screen pixels to viewBox units, measured from the centre */
 const at=(cx:number,cy:number)=>{const r=svg.getBoundingClientRect(),unit=svg.viewBox.baseVal.width/(r.width||1);return [(cx-r.left-r.width/2)*unit,(cy-r.top-r.height/2)*unit] as const};
 const zoom=(factor:number,cx=0,cy=0)=>{const k=Math.min(max,Math.max(min,view.k*factor)),f=k/view.k;view.x=cx-(cx-view.x)*f;view.y=cy-(cy-view.y)*f;view.k=k;apply()};
 const pointers=new Map<number,readonly [number,number]>();let moved=0;
 const spread=()=>{const [a,b]=[...pointers.values()];return [Math.hypot(a[0]-b[0],a[1]-b[1]),(a[0]+b[0])/2,(a[1]+b[1])/2] as const};
 svg.addEventListener('pointerdown',e=>{if(!pointers.size)moved=0;pointers.set(e.pointerId,at(e.clientX,e.clientY))});
 svg.addEventListener('pointermove',e=>{
  const last=pointers.get(e.pointerId);if(!last)return;
  const next=at(e.clientX,e.clientY),before=pointers.size===2?spread():undefined;
  pointers.set(e.pointerId,next);moved+=Math.hypot(next[0]-last[0],next[1]-last[1]);
  /* capture only once it is clearly a drag, so a tap still reaches its node */
  if(moved>6&&!svg.hasPointerCapture(e.pointerId))svg.setPointerCapture(e.pointerId);
  if(before){const after=spread();view.x+=after[1]-before[1];view.y+=after[2]-before[2];zoom(after[0]/(before[0]||1),after[1],after[2])}
  else if(pointers.size===1){view.x+=next[0]-last[0];view.y+=next[1]-last[1];apply()}
 });
 const lift=(e:PointerEvent)=>{pointers.delete(e.pointerId)};
 svg.addEventListener('pointerleave',e=>{if(!svg.hasPointerCapture(e.pointerId))lift(e)});
 svg.addEventListener('pointerup',lift);svg.addEventListener('pointercancel',lift);
 svg.addEventListener('wheel',e=>{e.preventDefault();const [x,y]=at(e.clientX,e.clientY);zoom(Math.exp(-e.deltaY*.0015),x,y)},{passive:false});
 svg.addEventListener('click',e=>{if(moved>6){e.stopPropagation();e.preventDefault()}},true);
 apply();
 return {zoom:(factor:number)=>zoom(factor),apply};
}

export const zoomControls='<div class="zoom-controls"><button type="button" data-zoom="1.35" aria-label="Zoom in">+</button><button type="button" data-zoom="0.74" aria-label="Zoom out">−</button></div>';
