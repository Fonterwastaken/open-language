// Links between taught words. Containment comes from the course data (a word contains another
// word). Shared characters are derived at runtime from the forms, so they are not stored here. Semantic links come from
// content/mandarin/word-relations.tsv, a draft table: each row carries its source and status.
import {readFile} from 'node:fs/promises';

const han=s=>Array.from(s).filter(c=>/\p{Script=Han}/u.test(c));
/** Lexemes only: a grammar pattern or a character is not a word a learner says or writes. */
export async function addWordGraph(pack,{relationsPath='content/mandarin/word-relations.tsv',maxSharers=15}={}){
 const words=pack.units.filter(u=>u.kind==='lexeme'&&/^\p{Script=Han}+$/u.test(u.form));
 const byForm=new Map(words.map(u=>[u.form,u]));
 const add=(u,rel)=>{u.relations=[...(u.relations??[]).filter(r=>!(r.type===rel.type&&r.target===rel.target&&r.source===rel.source)),rel]};
 const counts={contains:0,semantic:0,skipped:[]};

 // 1. containment: 火车站 contains 火车 and 车站
 for(const u of words){
  for(const v of words){
   if(v===u||v.form.length<2||v.form.length>=u.form.length||!u.form.includes(v.form))continue;
   add(u,{type:'contains',target:v.id,source:'course-data:substring'});
   add(v,{type:'part-of',target:u.id,source:'course-data:substring'});
   counts.contains++;
  }
 }

 // Shared characters are not stored: they follow from the forms and are computed at runtime.
 // 3. semantic rows, drafted and marked as such
 const source=`draft-table:${relationsPath}`;
 const rows=(await readFile(relationsPath,'utf8')).split('\n').filter(l=>l&&!l.startsWith('#'));
 for(const row of rows){
  const [f1,rel,f2,note]=row.split('|');
  const a=byForm.get(f1),b=byForm.get(f2);
  if(!a||!b||!['synonym','antonym','hypernym'].includes(rel)){counts.skipped.push(row);continue}
  const rec={source,status:'draft',evidence:'none',note};
  if(rel==='hypernym'){add(a,{type:'hypernym',target:b.id,...rec});add(b,{type:'hyponym',target:a.id,...rec})}
  else{add(a,{type:rel,target:b.id,...rec});add(b,{type:rel,target:a.id,...rec})}
  counts.semantic++;
 }
 const linked=words.filter(u=>u.relations?.some(r=>!['written-with'].includes(r.type))).length;
 console.log('WORD GRAPH '+JSON.stringify({contains:counts.contains,semantic:counts.semantic,linkedWords:linked,of:words.length,skippedRows:counts.skipped.length}));
 return {...counts,linked,total:words.length};
}
