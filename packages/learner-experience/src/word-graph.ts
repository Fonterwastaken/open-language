/** How taught words link to each other. Semantic and containment links are stored in the
 * course pack (drafted and marked as such); shared characters are worked out from the forms,
 * so a word's neighbours can always be read from what the learner actually sees. */
import type {Pack} from '../../language-ir/src/index.js';

export type WordRelation='synonym'|'antonym'|'hypernym'|'hyponym'|'contains'|'part-of'|'shares-character';
export type WordLink={relation:WordRelation;unitId:string;form:string;gloss:string;char?:string;source:string};

/** Priority: what a word means first, then what it is built from, then what it looks like. */
const ORDER:WordRelation[]=['synonym','antonym','hypernym','hyponym','contains','part-of','shares-character'];
const SHARED_LIMIT=15;
const cache=new WeakMap<Pack,Map<string,WordLink[]>>();

function index(pack:Pack){
 let map=cache.get(pack);if(map)return map;
 map=new Map();cache.set(pack,map);
 const words=pack.units.filter(u=>u.kind==='lexeme'&&/^\p{Script=Han}+$/u.test(u.form));
 const byId=new Map(words.map(u=>[u.id,u]));
 const sharers=new Map<string,typeof words>();
 for(const u of words)for(const c of new Set(Array.from(u.form)))sharers.set(c,[...(sharers.get(c)??[]),u]);
 for(const u of words){
  const links:WordLink[]=[];
  for(const r of u.relations??[]){
   const other=byId.get(r.target);
   if(!other||!ORDER.includes(r.type as WordRelation))continue;
   links.push({relation:r.type as WordRelation,unitId:other.id,form:other.form,gloss:other.gloss,source:String((r as {source?:string}).source??'')});
  }
  for(const c of new Set(Array.from(u.form))){
   const list=sharers.get(c)??[];
   if(list.length<2||list.length>SHARED_LIMIT)continue;
   for(const other of list)if(other!==u&&other.form!==u.form)links.push({relation:'shares-character',unitId:other.id,form:other.form,gloss:other.gloss,char:c,source:'course-data:shared-character'});
  }
  map.set(u.id,links.sort((a,b)=>ORDER.indexOf(a.relation)-ORDER.indexOf(b.relation)));
 }
 return map;
}

/** The links of one word, strongest first, restricted to words the learner has met. */
export function wordLinks(pack:Pack,unitId:string,met:ReadonlySet<string>=new Set(),limit=3):WordLink[]{
 return (index(pack).get(unitId)??[]).filter(l=>met.has(l.unitId)).slice(0,limit);
}

export const RELATION_LABEL:Record<WordRelation,string>={
 synonym:'same meaning',antonym:'opposite',hypernym:'a kind of',hyponym:'includes',contains:'inside it','part-of':'part of',
 'shares-character':'same character',
};
