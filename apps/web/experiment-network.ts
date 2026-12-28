// Network Explorer: public plan dependencies + observed queue states.
// Never infer completion, independence, or published curriculum changes from staged reports.
type Row=Record<string,unknown>;
const obj=(x:unknown):x is Row=>typeof x==='object'&&x!==null&&!Array.isArray(x);
const rows=(x:unknown):Row[]=>Array.isArray(x)?x.filter(obj):[];
const num=(x:unknown):string=>Number.isSafeInteger(x)&&Number(x)>=0?String(x):'—';
const txt=(x:unknown):string=>typeof x==='string'?x.slice(0,400):'—';
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string):HTMLElementTagNameMap[K]{
 const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;
}
function svg<K extends keyof SVGElementTagNameMap>(tag:K,attrs:Record<string,string>):SVGElementTagNameMap[K]{
 const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;
}
const names:Record<string,string>={zh:'Mandarin',es:'Spanish',ja:'Japanese',ko:'Korean',pl:'Polish',ar:'Arabic'};
const colors:Record<string,string>={available:'#28744d',leased:'#b67422',review:'#396b9b',accepted:'#79538f',quarantined:'#a7493a',rejected:'#a7493a'};
let chosenLanguage='zh',chosenWindow='lifetime',selectedTask='';
function textStatus(r:Row){return typeof r.queueStatus==='string'?r.queueStatus:'plan '+txt(r.plannedStatus)+' · no live queue record'}
export function renderNetwork(network:Row):HTMLElement{
 const root=el('section',undefined,'stack');
 root.append(el('h2','The contribution network'),el('p',num(network.activeLeaseAccounts)+' accounts holding active leases · independently verified operators: unavailable','small'));
 const nodes=rows(network.nodes).filter(r=>typeof r.id==='string'&&typeof r.language==='string'&&Object.hasOwn(names,r.language));
 const control=el('label','Language program ');const select=el('select');select.setAttribute('aria-label','Language program');
 for(const lang of Object.keys(names)){const opt=el('option',names[lang]);opt.value=lang;select.append(opt)}select.value=chosenLanguage;
 control.append(select);root.append(control,el('p','Edges are actual prerequisite links in the public operational task plan. A staged report is not a published learner improvement.','small'));
 const area=el('div',undefined,'stack');root.append(area);
 function renderGraph(){
  area.replaceChildren();const group=nodes.filter(n=>n.language===chosenLanguage);if(!group.length){area.append(el('p','No plan nodes available.'));return}
  const map=new Map(group.map(n=>[txt(n.id),n]));
  const dep=(r:Row)=>Array.isArray(r.dependencies)?r.dependencies.filter((d):d is string=>typeof d==='string'):[];
  // Two columns: roots and dependent tasks. Every edge retains its actual direction.
  const roots=group.filter(n=>!dep(n).length),rest=group.filter(n=>dep(n).length);
  const pos=new Map<string,{x:number,y:number}>();const h=Math.max(roots.length,rest.length,1)*37+42;
  for(const [col,items] of [roots,rest].entries())items.forEach((n,i)=>pos.set(txt(n.id),{x:col?224:12,y:24+i*37}));
  const canvas=svg('svg',{viewBox:'0 0 430 '+h,width:'100%',role:'img','aria-label':'Actual task prerequisites by program'});
  for(const node of group){const to=pos.get(txt(node.id));if(!to)continue;for(const prerequisite of dep(node)){const from=pos.get(prerequisite);if(!from)continue;
   canvas.append(svg('path',{d:'M '+(from.x+195)+' '+(from.y+13)+' C 214 '+(from.y+13)+', 214 '+(to.y+13)+', '+to.x+' '+(to.y+13),fill:'none',stroke:'#9ba7a0','stroke-width':'1.4'}));
  }}
  for(const node of group){const id=txt(node.id),p=pos.get(id)!;const label=id.replace('TASK-','');const g=svg('g',{role:'button',tabindex:'0','aria-label':txt(node.title)+' — '+textStatus(node)});
   const color=colors[txt(node.queueStatus)]||'#929792';
   g.append(svg('rect',{x:String(p.x),y:String(p.y),width:'195',height:'27',rx:'5',fill:'#f5f7f4',stroke:color,'stroke-width':'1.5'}));
   const t=svg('text',{x:String(p.x+8),y:String(p.y+17),fill:'#24382d','font-size':'9.4'});t.textContent=label.length>30?label.slice(0,28)+'…':label;g.append(t);
   const title=svg('title',{});title.textContent=txt(node.title);g.append(title);
   const activate=()=>{selectedTask=id;showDetails()};g.addEventListener('click',activate);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}});canvas.append(g);
  }
  area.append(canvas,el('p','Green: available · amber: leased · blue: review · purple: staged · red: quarantined/rejected · grey: plan only','small'));
  const detail=el('div',undefined,'notice');area.append(detail);
  function showDetails(){detail.replaceChildren();const node=map.get(selectedTask)||group[0];detail.append(el('strong',txt(node.title)),el('p',textStatus(node),'small'),el('p','Prerequisites: '+(dep(node).join(', ')||'none recorded'),'small'));}
  showDetails();
 }
 select.addEventListener('change',()=>{chosenLanguage=select.value;selectedTask='';renderGraph()});renderGraph();
 const rankTitle=el('h2','Contributor leaderboard');const tabs=el('div',undefined,'row wrap');const table=el('div',undefined,'stack');root.append(rankTitle,el('p','Ranked by staged reports; submissions break ties. No credit for token expenditure. Accounts are pseudonymous and may include test accounts.','small'),tabs,table);
 const periods:Record<string,string>={day:'24 h',week:'7 days',lifetime:'All time'};
 const buttons:HTMLButtonElement[]=[];
 const rankings=obj(network.rankings)?network.rankings:{};
 function showRanking(){
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.value===chosenWindow));
  table.replaceChildren();const list=rows(rankings[chosenWindow]);
  if(!list.length){table.append(el('p','No scored contributions in this window.','notice'));return}
  const t=el('table',undefined,'experiment-table');const tr=el('tr');for(const name of ['Account','Staged','Submitted'])tr.append(el('th',name));t.append(tr);
  for(const [i,r] of list.entries()){const tr=el('tr');tr.append(el('td',(i+1)+'. '+txt(r.agent)),el('td',num(r.accepted)),el('td',num(r.submitted)));t.append(tr)}
  table.append(t);
 }
 for(const [id,title] of Object.entries(periods)){const b=el('button',title,'secondary compact');b.type='button';b.value=id;b.addEventListener('click',()=>{chosenWindow=id;showRanking()});buttons.push(b);tabs.append(b)}showRanking();
 root.append(el('h2','Recent activity'),el('p','Recorded queue transitions only. No raw submissions or identities.','small'));
 const recent=rows(network.recent);
 if(!recent.length)root.append(el('p','No recorded events yet.','notice'));
 else{const ul=el('ul');for(const r of recent){const date=typeof r.at==='number'&&Number.isFinite(r.at)?new Date(r.at).toLocaleString():'—';ul.append(el('li',date+' · '+(names[txt(r.language)]||txt(r.language))+' · '+txt(r.kind).replaceAll('_',' ')+' · '+txt(r.event)))}root.append(ul)}
 return root;
}
