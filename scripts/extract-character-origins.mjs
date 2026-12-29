/** Cut the course's characters out of Make Me a Hanzi's dictionary.txt
 * (LGPL-3.0-or-later; derived from Unihan and CJKlib).
 *
 *   node scripts/extract-character-origins.mjs <path to dictionary.txt>
 *
 * Needs a built course (npm run build:static). The output is committed, so
 * building the app needs no download. */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {scenes} from '../dist/packages/learner-experience/src/lesson-content.js';

const source=process.argv[2];
if(!source)throw Error('Pass the path to dictionary.txt');
const raw=await readFile(source,'utf8');
const rows=new Map(raw.trim().split('\n').map(line=>{const r=JSON.parse(line);return [r.character,r]}));
const pack=JSON.parse(await readFile('dist/packs/mandarin.json','utf8'));
const han=text=>Array.from(text??'').filter(c=>/\p{Script=Han}/u.test(c));
const wanted=new Set([...pack.units.flatMap(u=>han(u.form)),...Object.values(scenes).flatMap(s=>s.turns.flatMap(t=>[...t.replies,t.say?.[0]??''].flatMap(han)))]);

/* the pieces of a decomposition such as ⿰讠射; layout signs and unknowns dropped */
const pieces=row=>!row?.decomposition||row.decomposition.includes('？')||row.etymology?.type==='pictographic'?[]:[...new Set(Array.from(row.decomposition).filter(c=>!/[\u2ff0-\u2fff]/u.test(c)&&c!==row.character))];
const short=text=>(text??'').split(/[;,]/u).map(s=>s.trim()).filter(s=>s&&!/radical|Kangxi|variant of/iu.test(s)).slice(0,2).join(', ');
const out={};
function add(char,depth){
 if(out[char])return;
 const row=rows.get(char);if(!row)return;
 const e=row.etymology??{},parts=pieces(row);
 out[char]={p:row.pinyin?.[0]??'',d:short(row.definition),...(parts.length?{parts:parts.map(c=>[c,c===e.phonetic?'sound':c===e.semantic?'meaning':''])}:{}),...(e.type?{t:e.type}:{}),...(e.hint?{h:e.hint}:{})};
 if(depth<2)for(const part of parts)add(part,depth+1);
}
for(const char of [...wanted].sort())add(char,0);
const header={
 source:'Make Me a Hanzi dictionary.txt (https://github.com/skishore/makemeahanzi), derived from Unihan and CJKlib',
 licence:'LGPL-3.0-or-later; see character-origins-licence/',
 sourceSha256:createHash('sha256').update(raw).digest('hex'),
 note:'Extract for the characters this course uses. Explanations are learning aids from the source and are not checked as historical etymology.'};
/* one character to a line, so a later extract reads as a diff */
const lines=Object.entries(out).map(([c,v])=>`${JSON.stringify(c)}:${JSON.stringify(v)}`);
await writeFile('content/mandarin/character-origins.json',`${JSON.stringify(header).slice(0,-1)},"characters":{\n${lines.join(',\n')}\n}}\n`);
console.log(`characters ${lines.length}, course characters without an entry ${[...wanted].filter(c=>!out[c]).length}`);
