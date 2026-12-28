// Short, optional feedback tones. No audio files, no network requests.
let context:AudioContext|undefined;
export function primeFeedbackSound(){try{context??=new AudioContext();if(context.state==='suspended')void context.resume().catch(()=>{})}catch{/* Sound is optional. */}}
export function feedbackSound(correct:boolean){if(!context||context.state!=='running')return;try{const start=context.currentTime;const notes=correct?[523.25,659.25]:[330,262];for(const [i,f] of notes.entries()){const o=context.createOscillator(),g=context.createGain(),t=start+i*.09;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+.14)}}catch{}}
export function bindDrawing(canvas:HTMLCanvasElement,clear:HTMLElement|null,undo?:HTMLElement|null){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 let active:number|null=null;const strokes:[number,number][][]=[];ctx.strokeStyle=getComputedStyle(canvas).color;ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';
 const pos=(e:PointerEvent):[number,number]=>{const r=canvas.getBoundingClientRect(),clamp=(n:number)=>Math.max(0,Math.min(1,n));return [clamp((e.clientX-r.left)/Math.max(1,r.width)),clamp((e.clientY-r.top)/Math.max(1,r.height))]};
 const draw=(points:[number,number][])=>{if(!points.length)return;ctx.beginPath();const [x,y]=points[0];ctx.moveTo(x*canvas.width,y*canvas.height);ctx.lineTo(x*canvas.width+.1,y*canvas.height+.1);for(const [a,b] of points.slice(1))ctx.lineTo(a*canvas.width,b*canvas.height);ctx.stroke()};
 const redraw=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);for(const s of strokes)draw(s)};
 const finish=()=>{const id=active;active=null;if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)};
 const clearAll=()=>{finish();strokes.length=0;redraw()};
 canvas.onpointerdown=e=>{if(active!==null||e.button!==0||strokes.length>=128)return;active=e.pointerId;canvas.setPointerCapture(e.pointerId);const point=pos(e);strokes.push([point]);draw([point])};
 canvas.onpointermove=e=>{if(active!==e.pointerId)return;const s=strokes.at(-1);if(!s||s.length>=4096)return;const point=pos(e),previous=s.at(-1)!;if(point[0]===previous[0]&&point[1]===previous[1])return;s.push(point);draw([previous,point])};
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===active)finish()};
 if(clear)clear.onclick=clearAll;if(undo)undo.onclick=()=>{finish();strokes.pop();redraw()};
 return {strokes:()=>strokes.map(p=>p.map(([x,y])=>[x,y] as [number,number])),clear:clearAll};
}

/** IME-safe entry: never submit partial composition on Enter, including
 * legacy Safari keyCode 229. Commit only the finished composition to draft. */
export function bindAnswerEntry(input:HTMLInputElement,check:HTMLButtonElement,save:(value:string)=>void,clearError:()=>void){
 let composing=false;
 const update=()=>{clearError();if(composing){check.disabled=true;return;}save(input.value);check.disabled=!input.value.trim();};
 input.addEventListener('compositionstart',()=>{composing=true;check.disabled=true;});
 input.addEventListener('compositionend',()=>{composing=false;update();});
 input.addEventListener('input',event=>{if((event as InputEvent).isComposing){check.disabled=true;return;}update();});
 input.addEventListener('keydown',event=>{if(event.key!=='Enter')return;if(composing||event.isComposing||event.keyCode===229)return;event.preventDefault();if(!check.disabled)check.click();});
}
