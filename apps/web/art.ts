/** Flat screen-print art for the course, drawn in code, plus Chinese characters
 * rendered from the stroke data the app already ships (Make Me a Hanzi, Arphic
 * Public License). Real shapes look the same on every device, which system
 * fonts do not. Everything here is decoration or a picture of a written form;
 * none of it carries meaning that the text beside it does not. */
import {esc} from './screens.js';

type Glyph={strokes:string[];medians:number[][][]};
const cache=new Map<string,Promise<Glyph|null>>();
export function glyphData(char:string){
 let p=cache.get(char);
 if(!p){p=fetch(new URL('../../character-data/'+char.codePointAt(0)!.toString(16)+'.json',import.meta.url)).then(r=>r.ok?r.json():null).then((d:Glyph|null)=>Array.isArray(d?.strokes)&&Array.isArray(d?.medians)?d:null).catch(()=>null);cache.set(char,p);void p.then(d=>{if(!d)cache.delete(char)})}
 return p;
}
const paths=(d:Glyph)=>d.strokes.map(s=>`<path d="${esc(s)}"/>`).join('');
const isHan=(c:string)=>/\p{Script=Han}/u.test(c);

/** A character inside an SVG picture: plain text until its strokes arrive. */
const mark=(char:string,x:number,y:number,size:number,fill:string,rotate=0)=>`<g data-glyph="${esc(char)}" data-box="${x} ${y} ${size}" fill="${fill}"${rotate?` transform="rotate(${rotate} ${x+size/2} ${y+size/2})"`:''}><text x="${x+size/2}" y="${y+size*.86}" text-anchor="middle" font-size="${size*.9}">${esc(char)}</text></g>`;

/** Replace placeholders with drawn strokes. Safe to run again after any render. */
export function hydrateGlyphs(root:ParentNode){
 root.querySelectorAll<SVGGElement>('g[data-glyph]:not([data-done])').forEach(g=>{
  const [x,y,size]=g.dataset.box!.split(' ').map(Number);g.dataset.done='';
  void glyphData(g.dataset.glyph!).then(d=>{if(d)g.innerHTML=`<g transform="translate(${x} ${y}) scale(${size/1024}) translate(0 900) scale(1 -1)">${paths(d)}</g>`});
 });
 root.querySelectorAll<HTMLElement>('.tian:not(.plain)>span:not([data-done]),[data-han]:not([data-done])').forEach(cell=>{
  const char=cell.dataset.han||cell.textContent!.trim();cell.dataset.done='';
  if(Array.from(char).length!==1||!isHan(char))return;
  void glyphData(char).then(d=>{if(d)cell.innerHTML=`<span class="sr-only">${esc(char)}</span><svg class="han-svg" viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(0 900) scale(1 -1)">${paths(d)}</g></svg>`});
 });
}

const INK='#1d0f0a',CREAM='#fbf1de',RED='#ff5c38',DEEP='#d93c18',SUN='#ffbe2e',JADE='#1a9c73',INDIGO='#34439a',PLUM='#7b3a74',SKY='#4a9fc9';
type Motif=(bg:string)=>string;
const steam=(x:number,y:number,c:string)=>`<path d="M${x} ${y+30}c-9-11 11-16 1-30M${x+18} ${y+30}c-9-11 11-16 1-30M${x+36} ${y+30}c-9-11 11-16 1-30" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const bubble=(x:number,y:number,w:number,h:number,c:string,left=true)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h/2}" fill="${c}"/><path d="M${left?x+16:x+w-16} ${y+h-8}l${left?-10:10} 20l${left?28:-28}-10z" fill="${c}"/>`;
const motifs:Record<string,Motif>={
 tones:()=>`<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="12"><path d="M22 34H66" stroke="${CREAM}"/><path d="M86 52L128 22" stroke="${SUN}"/><path d="M20 90L42 118L72 80" stroke="${INK}"/><path d="M88 80L130 126" stroke="${CREAM}"/></g>`,
 bubble:()=>`${bubble(18,30,84,48,CREAM)}${bubble(58,76,76,46,INK,false)}<g fill="${RED}"><circle cx="42" cy="54" r="5"/><circle cx="60" cy="54" r="5"/><circle cx="78" cy="54" r="5"/></g>`,
 badge:()=>`<g transform="rotate(-8 75 80)"><rect x="24" y="40" width="102" height="78" rx="12" fill="${CREAM}"/><path d="M24 52q0-12 12-12h78q12 0 12 12v14H24z" fill="${INK}"/><path d="M40 96h70" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 13"/></g>`,
 hotpot:()=>`<circle cx="70" cy="82" r="56" fill="${INK}"/><circle cx="70" cy="82" r="46" fill="${CREAM}"/><path d="M70 36a46 46 0 0 1 0 92c-28-18 28-30 0-46s-22-30 0-46z" fill="${DEEP}"/><circle cx="92" cy="70" r="6" fill="${SUN}"/><circle cx="96" cy="98" r="4" fill="${SUN}"/><circle cx="46" cy="70" r="7" fill="${JADE}"/><circle cx="52" cy="100" r="8" fill="#e7d2a6"/><path d="M150 6L86 62M150 24L98 74" stroke="${SUN}" stroke-width="6" stroke-linecap="round"/>`,
 cup:()=>`<path d="M36 72h78c0 36-16 54-39 54S36 108 36 72z" fill="${CREAM}"/><ellipse cx="75" cy="72" rx="39" ry="9" fill="${INK}"/><rect x="55" y="124" width="40" height="9" rx="4" fill="${CREAM}"/><path d="M40 92h70" stroke="${RED}" stroke-width="7"/>${steam(56,20,CREAM)}`,
 street:()=>`<path d="M-6 96q22-2 32-24h36q10 22 32 24z" fill="${INK}"/><rect x="6" y="96" width="74" height="60" fill="${INK}"/><path d="M62 116q22-2 30-20h40q8 18 28 20z" fill="#1a2250"/><rect x="74" y="116" width="72" height="40" fill="#1a2250"/><g fill="${SUN}"><rect x="20" y="108" width="14" height="18" rx="2"/><rect x="46" y="108" width="14" height="18" rx="2"/><rect x="94" y="126" width="14" height="16" rx="2"/></g><path d="M0 22Q40 48 96 40" stroke="${CREAM}" stroke-width="1.500" fill="none"/><ellipse cx="24" cy="44" rx="10" ry="12" fill="${RED}"/><ellipse cx="58" cy="53" rx="10" ry="12" fill="${RED}"/><path d="M114 16a24 24 0 1 0 20 36a20 20 0 0 1-20-36z" fill="${SUN}"/>`,
 market:()=>`<g transform="rotate(38 62 90)"><path d="M44 62q18-10 36 0q2 40-18 76q-20-36-18-76z" fill="${CREAM}"/><path d="M62 60c-4-20-20-28-30-24c4 16 16 24 30 24zM62 60c0-24 10-36 22-36c4 18-6 32-22 36z" fill="${JADE}"/><path d="M51 82h10M62 98h11M53 112h7" stroke="#d8c7a4" stroke-width="3" stroke-linecap="round"/></g><circle cx="112" cy="106" r="24" fill="${RED}"/><path d="M112 86l-10-6 8 1 2-9 3 9 9-2-7 7z" fill="${JADE}"/>`,
 clock:()=>`<circle cx="75" cy="80" r="52" fill="${CREAM}"/><circle cx="75" cy="80" r="52" fill="none" stroke="${INK}" stroke-width="8"/><path d="M75 48v32l24 16" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="75" cy="80" r="7" fill="${RED}"/>`,
 mountain:()=>`<circle cx="104" cy="46" r="24" fill="${SUN}"/><path d="M-10 140L46 56l56 84z" fill="${INK}"/><path d="M50 140l48-64 62 64z" fill="${CREAM}"/><path d="M46 56l18 28-12-6-8 9-7-9-9 4z" fill="${CREAM}"/>`,
 link:()=>`<circle cx="55" cy="80" r="36" fill="none" stroke="${CREAM}" stroke-width="14"/><circle cx="96" cy="80" r="36" fill="none" stroke="${INK}" stroke-width="14"/><path d="M76 109a36 36 0 0 0 10-14" fill="none" stroke="${CREAM}" stroke-width="14"/>`,
 train:()=>`<rect x="38" y="24" width="74" height="96" rx="26" fill="${CREAM}"/><rect x="50" y="42" width="50" height="32" rx="9" fill="${INK}"/><circle cx="57" cy="96" r="8" fill="${RED}"/><circle cx="93" cy="96" r="8" fill="${RED}"/><path d="M56 120l-14 22M94 120l14 22M46 134h58" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
 idea:()=>`<g stroke="${CREAM}" stroke-width="7" stroke-linecap="round"><path d="M75 16v18M32 34l13 13M118 34l-13 13M16 76h18M134 76h-18"/></g><circle cx="75" cy="78" r="32" fill="${SUN}"/><path d="M62 108h26v14q0 8-13 8t-13-8z" fill="${INK}"/>`,
 books:()=>`<g transform="rotate(-6 75 80)"><rect x="28" y="96" width="96" height="24" rx="5" fill="${INK}"/><rect x="36" y="72" width="88" height="24" rx="5" fill="${CREAM}"/><rect x="24" y="48" width="92" height="24" rx="5" fill="${SUN}"/><path d="M44 48v24M106 72v24M42 96v24" stroke="${RED}" stroke-width="6"/></g>`,
};

type Art={motif:keyof typeof motifs;bg:string;char:string};
const ART:Record<string,Art>={
 sounds:{motif:'tones',bg:INDIGO,char:'声'},conversation:{motif:'bubble',bg:JADE,char:'话'},introductions:{motif:'badge',bg:RED,char:'名'},food:{motif:'hotpot',bg:JADE,char:'吃'},everyday:{motif:'cup',bg:PLUM,char:'天'},places:{motif:'street',bg:INDIGO,char:'路'},shopping:{motif:'market',bg:SUN,char:'菜'},plans:{motif:'clock',bg:SKY,char:'时'},experiences:{motif:'mountain',bg:RED,char:'过'},connected:{motif:'link',bg:PLUM,char:'和'},
 'next-daily':{motif:'bubble',bg:RED,char:'家'},'next-travel':{motif:'train',bg:SKY,char:'车'},'next-ideas':{motif:'idea',bg:JADE,char:'想'},'connected-daily':{motif:'cup',bg:SUN,char:'友'},'connected-travel':{motif:'street',bg:PLUM,char:'行'},'connected-ideas':{motif:'link',bg:INDIGO,char:'因'},'expanded-daily':{motif:'clock',bg:JADE,char:'人'},'expanded-travel':{motif:'train',bg:RED,char:'处'},'expanded-ideas':{motif:'idea',bg:PLUM,char:'问'},
 'bank-people':{motif:'books',bg:RED,char:'人'},'bank-time':{motif:'books',bg:SKY,char:'时'},'bank-food':{motif:'books',bg:JADE,char:'食'},'bank-travel':{motif:'books',bg:INDIGO,char:'行'},'bank-things':{motif:'books',bg:PLUM,char:'物'},'bank-body':{motif:'books',bg:RED,char:'身'},'bank-nature':{motif:'books',bg:JADE,char:'山'},'bank-money':{motif:'books',bg:SUN,char:'钱'},'bank-work':{motif:'books',bg:INDIGO,char:'工'},'bank-numbers':{motif:'books',bg:SKY,char:'数'},'bank-describe':{motif:'books',bg:PLUM,char:'美'},'bank-feelings':{motif:'books',bg:RED,char:'心'},'bank-actions':{motif:'books',bg:JADE,char:'做'},'bank-connect':{motif:'books',bg:SUN,char:'和'},
};
Object.assign(ART,{'lab-tone':{motif:'tones',bg:INDIGO,char:'声'},'lab-phoneme':{motif:'bubble',bg:JADE,char:'音'},'lab-listening':{motif:'idea',bg:PLUM,char:'听'},'lab-hanzi':{motif:'badge',bg:RED,char:'字'},'lab-dictation':{motif:'books',bg:SKY,char:'写'},'lab-pitch':{motif:'mountain',bg:JADE,char:'说'},'lab-sandhi':{motif:'link',bg:PLUM,char:'连'}} satisfies Record<string,Art>);
const artFor=(id:string):Art=>ART[id]??{motif:'bubble',bg:RED,char:'学'};
/** A slightly darker ink of the same colour, for the large background character. */
const shade=(hex:string)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*.82).toString(16).padStart(2,'0')).join('');

export function poster(id:string){
 const a=artFor(id);
 return `<span class="art" aria-hidden="true"><svg viewBox="0 0 150 150" preserveAspectRatio="xMidYMid slice"><rect width="150" height="150" fill="${a.bg}"/>${mark(a.char,40,-16,136,shade(a.bg),-6)}${motifs[a.motif](a.bg)}</svg></span>`;
}

/** The lesson's first words on a card, so the picture shows what will be learnt. */
export function heroArt(id:string,words:{form:string;pinyin:string}[]):{html:string;bg:string;fg:string}{
 const a=artFor(id);const picked:{form:string;pinyin:string}[]=[];let count=0;
 for(const w of words){const n=Array.from(w.form).length;if(!Array.from(w.form).every(isHan)||count+n>4)continue;picked.push(w);count+=n;if(picked.length===3)break}
 const chars=picked.flatMap(w=>Array.from(w.form)),size=chars.length>3?58:chars.length>2?68:84,gap=picked.length>1?14:0;
 const width=chars.length*size+(picked.length-1)*gap,cardW=Math.max(196,width+48),x0=(cardW-width)/2;
 let x=x0;
 const inner=picked.map(w=>{const list=Array.from(w.form),span=list.length*size;const out=`<text x="${x+span/2}" y="36" text-anchor="middle" font-size="19" font-weight="700" fill="${CREAM}">${esc(w.pinyin)}</text>`+list.map((c,i)=>mark(c,x+i*size,70,size,INK)).join('');x+=span+gap;return out}).join('');
 const card=picked.length?`<g transform="translate(${(358-cardW)/2} 46) rotate(-4 ${cardW/2} 82)"><rect x="7" y="10" width="${cardW}" height="170" rx="22" fill="${INK}" opacity=".22"/><rect width="${cardW}" height="170" rx="22" fill="${CREAM}"/><path d="M0 22Q0 0 22 0H${cardW-22}Q${cardW} 0 ${cardW} 22V54H0Z" fill="${INK}"/>${inner}</g>`:`<g transform="translate(78 14) scale(1.350)">${motifs[a.motif](a.bg)}</g>`;
 return {bg:a.bg,fg:a.bg===INDIGO||a.bg===PLUM?CREAM:INK,html:`<span class="art hero-art" aria-hidden="true"><svg viewBox="0 0 358 250" preserveAspectRatio="xMidYMid slice"><rect width="358" height="250" fill="${a.bg}"/>${mark(a.char,150,-58,290,shade(a.bg),8)}<circle cx="48" cy="40" r="24" fill="${a.bg===SUN?RED:SUN}"/>${card}${picked.length&&cardW<=220?`<g transform="translate(282 160) scale(.55)">${motifs[a.motif==='badge'?'cup':a.motif](a.bg)}</g>`:''}</svg></span>`};
}

/** A wide strip for a situation inside a lesson. */
export function banner(id:string){
 const a=artFor(id);
 return `<span class="art banner-art" aria-hidden="true"><svg viewBox="0 0 358 130" preserveAspectRatio="xMidYMid slice"><rect width="358" height="130" fill="${a.bg}"/>${mark(a.char,14,-30,188,shade(a.bg),-8)}<circle cx="44" cy="36" r="18" fill="${a.bg===SUN?RED:SUN}"/><g transform="translate(196 -10) scale(.95)">${motifs[a.motif](a.bg)}</g></svg></span>`;
}

/** A picture for something that has a topic but no lesson art of its own. */
const TOPICS:[RegExp,string][]=[[/caf|food|drink|tea|coffee|restaurant|order|eat|meal|water/i,'food'],[/introduc|name|meet/i,'introductions'],[/shop|buy|market|price|pay|cost/i,'shopping'],[/travel|station|train|hotel|trip|airport|direction|way|where|lost/i,'next-travel'],[/plan|time|tomorrow|weekend|appointment|later/i,'plans'],[/school|study|class|learn|read|book|work|office|job/i,'bank-hsk1'],[/family|home|day|daily|morning|night|friend/i,'everyday'],[/help|health|doctor|problem|sick/i,'next-ideas'],[/greet|hello|polite|thank|sorry|neighbou?r/i,'conversation']];
export const topicArt=(text:string)=>poster(TOPICS.find(([r])=>r.test(text))?.[1]??'connected-ideas');

/** A cover drawn from the text's own characters. */
export function cover(title:string){
 const chars=Array.from(title).filter(isHan).slice(0,4);
 const bg=[RED,JADE,INDIGO,PLUM,SKY,SUN][Array.from(title).reduce((n,c)=>n+c.codePointAt(0)!,0)%6],ink=bg===SUN?INK:CREAM;
 const boxes:[number,number,number][]=chars.length<2?[[27,30,96]]:chars.length===2?[[11,42,64],[75,42,64]]:[[19,18,54],[77,18,54],[19,78,54],[77,78,54]];
 return `<span class="art" aria-hidden="true"><svg viewBox="0 0 150 150" preserveAspectRatio="xMidYMid slice"><rect width="150" height="150" fill="${bg}"/>${chars.map((c,i)=>mark(c,boxes[i][0],boxes[i][1],boxes[i][2],ink)).join('')}</svg></span>`;
}
