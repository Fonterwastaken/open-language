// Checks the word graph in the built pack: every link resolves, drafted links say so, and the
// structure is consistent. Prints how many taught words have no link at all.
import {readFile} from 'node:fs/promises';
const pack=JSON.parse(await readFile('language-packs/mandarin.json','utf8'));
const words=pack.units.filter(u=>u.kind==='lexeme'&&/^\p{Script=Han}+$/u.test(u.form));
const ids=new Set(words.map(u=>u.id)),problems=[];
const TYPES=new Set(['synonym','antonym','hypernym','hyponym','contains','part-of']);
const stored=[];
for(const u of words)for(const r of u.relations??[]){
 if(r.type==='written-with')continue;
 if(!TYPES.has(r.type)){problems.push(`${u.form}: unknown relation ${r.type}`);continue}
 if(!ids.has(r.target)){problems.push(`${u.form}: ${r.type} points at a missing word ${r.target}`);continue}
 if(r.target===u.id){problems.push(`${u.form}: links to itself`);continue}
 const drafted=String(r.source).startsWith('draft-table:')&&r.status==='draft'&&r.evidence==='none';
 const licensed=String(r.source).startsWith('cow-1.1:')&&r.status==='licensed-derived'&&r.evidence==='lexical-resource';
 if(['synonym','antonym','hypernym','hyponym'].includes(r.type)&&!drafted&&!licensed)
  problems.push(`${u.form}: ${r.type} has no draft or licensed source`);
 stored.push([u.id,r.type,r.target]);
}
const key=(a,b)=>[a,b].sort().join('|');
const syn=new Set(stored.filter(x=>x[1]==='synonym').map(x=>key(x[0],x[2])));
for(const [a,t,b] of stored)if(t==='antonym'&&syn.has(key(a,b)))problems.push(`${a} and ${b} are both synonyms and antonyms`);
for(const [a,t,b] of stored)if(t==='contains'){const ua=words.find(u=>u.id===a),ub=words.find(u=>u.id===b);if(!ua.form.includes(ub.form))problems.push(`${ua.form} does not contain ${ub.form}`)}
// A word is isolated when it has no stored link and shares no character with another taught word.
const linked=new Set(stored.flatMap(([a,,b])=>[a,b]));
const isolated=words.filter(u=>!linked.has(u.id)&&!words.some(v=>v!==u&&[...u.form].some(c=>v.form.includes(c)))).length;
console.log('WORD GRAPH CHECK '+JSON.stringify({words:words.length,storedLinks:stored.length,isolated,problems:problems.length}));
if(problems.length){console.log(problems.slice(0,30).join('\n'));process.exitCode=1}
