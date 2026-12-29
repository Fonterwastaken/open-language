/** A map of every character in the course. The ones inside words the learner
 * has answered correctly are lit. It shows what has been met, not mastery. */
import type {Pack,Unit} from '../../packages/language-ir/src/index.js';
import {hanCharacters} from '../../packages/learner-experience/src/connections.js';
import {esc} from './screens.js';
import {panZoom,zoomControls} from './panzoom.js';

export type Star={char:string;x:number;y:number;tone:number;lit:boolean};
export type Sky={stars:Star[];links:[number,number][];lit:number;hidden:Unit[]};

const WORDS=['lexeme','function','morpheme'];
const TONE_MARKS=['\u0304','\u0301','\u030c','\u0300'];
export const TONE_COLOURS=['#ff7180','#ffb224','#3ecf8e','#66a3ff','#a7a29a'];
/** The same character always starts in the same place, so the map is the same
 * every time it is drawn. */
const seeded=(char:string,salt:number)=>{const n=Math.sin(char.codePointAt(0)!*12.9898+salt*78.233)*43758.5453;return n-Math.floor(n)};

export function characterSky(pack:Pack,met:readonly Unit[]):Sky{
 const words=pack.units.filter(u=>WORDS.includes(u.kind)&&hanCharacters(u.form).length>0);
 const tone=new Map<string,number>();
 for(const u of words){
  const chars=Array.from(u.form),syllables=(u.transliteration??'').trim().split(/[\s'’-]+/u);
  if(chars.length===syllables.length)chars.forEach((c,i)=>{if(!tone.has(c)){const d=syllables[i].normalize('NFD'),at=TONE_MARKS.findIndex(m=>d.includes(m));tone.set(c,at<0?4:at)}});
 }
 const lit=new Set(met.flatMap(u=>hanCharacters(u.form))),forms=new Set(met.map(u=>u.form));
 const chars=[...new Set([...words.flatMap(u=>hanCharacters(u.form)),...lit])],index=new Map(chars.map((c,i)=>[c,i]));
 const links=new Map<string,[number,number]>();
 for(const u of words){const list=hanCharacters(u.form);for(let i=1;i<list.length;i++){const a=index.get(list[i-1])!,b=index.get(list[i])!;links.set(a<b?a+','+b:b+','+a,[a,b])}}
 const core=40+Math.sqrt(lit.size)*30;
 const stars=chars.map(char=>{
  const on=lit.has(char),angle=seeded(char,1)*Math.PI*2,r=on?Math.sqrt(seeded(char,2))*core:core+40+Math.sqrt(seeded(char,2))*(core*.9+220);
  return {char,x:Math.cos(angle)*r,y:Math.sin(angle)*r,tone:tone.get(char)??4,lit:on};
 });
 gather(stars,[...links.values()]);
 const seen=new Set<string>();
 const hidden=words.filter(u=>{const length=Array.from(u.form).length;return length>1&&length<5&&!forms.has(u.form)&&!seen.has(u.form)&&Array.from(u.form).every(c=>lit.has(c))&&!!seen.add(u.form)});
 return {stars,links:[...links.values()],lit:lit.size,hidden};
}

/** Pull characters that share a word together, so clusters form and the lines
 * between them stay short. */
function gather(stars:Star[],links:readonly [number,number][]){
 const lit=stars.filter(s=>s.lit),joined=links.filter(([a,b])=>stars[a].lit&&stars[b].lit);
 for(let round=0;round<90;round++){
  for(const [i,j] of joined){
   const a=stars[i],b=stars[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,pull=(d-70)/d*.03;
   a.x+=dx*pull;a.y+=dy*pull;b.x-=dx*pull;b.y-=dy*pull;
  }
  for(const s of lit){s.x*=.995;s.y*=.995}
  spread(lit,48,1);
 }
 spread(lit,48,60);
}

/** Push overlapping characters apart. A grid keeps this quick for thousands of
 * them. */
function spread(stars:Star[],gap:number,rounds:number){
 for(let round=0;round<rounds;round++){
  const cells=new Map<string,Star[]>();let touched=false;
  for(const s of stars){const key=Math.floor(s.x/gap)+','+Math.floor(s.y/gap);(cells.get(key)??cells.set(key,[]).get(key)!).push(s)}
  for(const a of stars){
   const cx=Math.floor(a.x/gap),cy=Math.floor(a.y/gap);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const b of cells.get((cx+i)+','+(cy+j))??[]){
    if(a===b)continue;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    if(d>=gap)continue;
    const push=(gap-d)/2/(d||1),mx=(dx||.5)*push,my=(dy||.5)*push;
    a.x-=mx;a.y-=my;b.x+=mx;b.y+=my;touched=true;
   }
  }
  if(!touched)return;
 }
}

/** Half the width that holds every lit character, with room around them. */
const reach=(sky:Sky)=>Math.max(150,...sky.stars.filter(s=>s.lit).map(s=>Math.hypot(s.x,s.y)+40));

function drawing(sky:Sky){
 const on=(i:number)=>sky.stars[i].lit,n=(v:number)=>v.toFixed(0);
 const lines=sky.links.filter(([a,b])=>on(a)&&on(b)).map(([a,b])=>`M${n(sky.stars[a].x)} ${n(sky.stars[a].y)}L${n(sky.stars[b].x)} ${n(sky.stars[b].y)}`).join('');
 return `<path class="sky-link" d="${lines}"/>`
  +`<path class="sky-dark" d="${sky.stars.filter(s=>!s.lit).map(s=>`M${n(s.x)} ${n(s.y)}h.1`).join('')}"/>`
  +sky.stars.filter(s=>s.lit).map(s=>`<g class="star" role="button" tabindex="0" data-star="${esc(s.char)}" aria-label="${esc(s.char)}" transform="translate(${n(s.x)} ${n(s.y)})"><circle r="17" fill="${TONE_COLOURS[s.tone]}"/><text y="7" text-anchor="middle" lang="zh-Hans">${esc(s.char)}</text></g>`).join('');
}

export function mapMarkup(sky:Sky){
 const head=sky.lit?`<p class="map-count"><strong>${sky.lit}</strong> <span>${sky.lit===1?'character':'characters'} lit, of ${sky.stars.length.toLocaleString('en')}</span></p><p class="small">A character lights up when you get a word with it right.</p>`:`<p class="small">Every dot is a character in the course. Finish a lesson to light your first one.</p>`;
 const hidden=sky.hidden.length?`<section class="section"><h2>${sky.hidden.length} ${sky.hidden.length===1?'word hides':'words hide'} in them</h2><p class="small">Made only of characters you have lit. Can you guess what they mean?</p><div class="hidden-words">${sky.hidden.slice(0,8).map(u=>`<button type="button" data-hidden="${esc(u.id)}" aria-expanded="false"><b lang="zh-Hans">${esc(u.form)}</b><small>Show</small></button>`).join('')}</div></section>`:'';
 return `${head}<div class="sky-frame"><svg class="sky" aria-label="Map of characters. Drag to move, pinch to zoom."><g>${drawing(sky)}</g></svg>${zoomControls}</div>${sky.lit?'<button type="button" class="primary big" id="share-map">Share my map</button>':''}${hidden}<p class="small" id="map-status" role="status"></p>`;
}

export function bindMap(root:HTMLElement,sky:Sky,open:(char:string)=>void){
 const svg=root.querySelector<SVGSVGElement>('.sky')!,group=svg.querySelector<SVGGElement>('g')!;
 const width=svg.clientWidth||360,height=svg.clientHeight||420;
 svg.setAttribute('viewBox',`${-width/2} ${-height/2} ${width} ${height}`);
 const pan=panZoom(svg,group,{x:0,y:0,k:Math.min(1.4,Math.min(width,height)/2/reach(sky))},{min:.2,max:5});
 root.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach(b=>b.onclick=()=>pan.zoom(Number(b.dataset.zoom)));
 const pick=(e:Event)=>{const star=(e.target as Element).closest<SVGGElement>('[data-star]');if(star)open(star.dataset.star!)};
 svg.addEventListener('click',pick);
 svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(e)}});
 root.querySelectorAll<HTMLButtonElement>('[data-hidden]').forEach(b=>b.onclick=()=>{
  const u=sky.hidden.find(x=>x.id===b.dataset.hidden)!,shown=b.getAttribute('aria-expanded')==='true';
  b.setAttribute('aria-expanded',String(!shown));b.querySelector('small')!.textContent=shown?'Show':`${u.transliteration??''} · ${u.gloss}`;
 });
 const share=root.querySelector<HTMLButtonElement>('#share-map');
 if(share)share.onclick=()=>{void shareMap(sky).then(how=>{const el=root.querySelector('#map-status');if(el)el.textContent=how})};
}

/** A picture made on this device. Nothing is uploaded; the learner decides
 * where it goes. */
export function drawShareImage(sky:Sky){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
 const c=canvas.getContext('2d')!,font=(weight:number,size:number,family='-apple-system, system-ui, sans-serif')=>{c.font=`${weight} ${size}px ${family}`};
 const HAN='"Kaiti SC", "KaiTi", "Songti SC", serif';
 c.fillStyle='#121113';c.fillRect(0,0,1080,1350);
 c.save();c.beginPath();c.rect(0,270,1080,840);c.clip();
 const scale=Math.min(3.2,400/reach(sky));c.translate(540,690);c.scale(scale,scale);
 const line=(a:Star,b:Star,colour:string,w:number)=>{c.strokeStyle=colour;c.lineWidth=w/scale;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()};
 for(const [a,b] of sky.links){const x=sky.stars[a],y=sky.stars[b];if(x.lit&&y.lit)line(x,y,'#ff5c3888',2.5)}
 for(const s of sky.stars){
  if(!s.lit){c.fillStyle='#f6f3ee33';c.beginPath();c.arc(s.x,s.y,2.4/scale,0,7);c.fill();continue}
  c.fillStyle=TONE_COLOURS[s.tone];c.beginPath();c.arc(s.x,s.y,17,0,7);c.fill();
  c.fillStyle='#121113';font(600,21,HAN);c.textAlign='center';c.textBaseline='middle';c.fillText(s.char,s.x,s.y+1);
 }
 c.restore();c.textAlign='left';c.textBaseline='alphabetic';
 font(800,34);c.fillStyle='#f6f3ee';c.fillText('open language',64,82);const brand=c.measureText('open language').width;c.fillStyle='#ff5c38';c.fillText('.',64+brand,82);
 c.fillStyle='#f6f3ee';font(800,150);c.fillText(String(sky.lit),58,232);const w=c.measureText(String(sky.lit)).width;
 font(700,40);c.fillText('Chinese characters lit',84+w,182);c.fillStyle='#a7a29a';font(500,34);c.fillText('openlang.app',84+w,228);
 if(sky.hidden.length){
  c.fillStyle='#1d1c1f';c.beginPath();c.rect(48,1130,984,176);c.fill();
  c.fillStyle='#f6f3ee';font(700,38);c.fillText(`+${sky.hidden.length} ${sky.hidden.length===1?'word hides':'words hide'} in them`,84,1196);
  let x=84;font(600,52,HAN);c.fillStyle='#ff5c38';
  for(const u of sky.hidden){const width=c.measureText(u.form).width;if(x+width>996)break;c.fillText(u.form,x,1272);x+=width+44}
 }
 return canvas;
}

async function shareMap(sky:Sky){
 const blob=await new Promise<Blob|null>(resolve=>drawShareImage(sky).toBlob(resolve,'image/png'));
 if(!blob)return 'The picture could not be made on this device.';
 const file=new File([blob],'my-characters.png',{type:'image/png'});
 if(navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return ''}catch(e){if((e as Error).name==='AbortError')return ''}
 }
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 return 'Picture saved to your downloads.';
}
