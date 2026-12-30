// Derives word relations for the taught Mandarin words from the Chinese Open Wordnet (COW) 1.1.
// COW is licensed for any use with its copyright notice kept (content/mandarin/cow-LICENSE.txt).
// Only the relation rows for taught words are written: the XML itself is not committed.
//
//   node scripts/derive-cow-relations.mjs <path/to/cow-1.1.xml> [pack.json] [out.tsv]
//
// Synonyms are lemmas in the same synset; hypernym and antonym follow COW's synset relations.
// Every row names its synset, so a reviewer can look at the sense that gave the link.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const [xmlPath,packPath='language-packs/mandarin.json',outPath='content/mandarin/word-relations-cow.tsv']=process.argv.slice(2);
if(!xmlPath)throw Error('Give the path to cow-1.1.xml');
const xml=readFileSync(xmlPath,'utf8');
const pack=JSON.parse(readFileSync(packPath,'utf8'));
const taught=new Map();
for(const u of pack.units)if(u.kind==='lexeme'&&/^\p{Script=Han}+$/u.test(u.form))taught.set(u.form,true);

// sense id → lemma form, from the lexical entries
const senseForm=new Map();
for(const m of xml.matchAll(/<LexicalEntry id="[^"]+">\s*<Lemma writtenForm="([^"]+)"[^>]*>[\s\S]*?<\/LexicalEntry>/g)){
  const block=m[0];
  for(const s of block.matchAll(/<Sense id="([^"]+)"/g))senseForm.set(s[1],m[1]);
}
// synset → members' forms and its relations
const synsets=new Map();
for(const m of xml.matchAll(/<Synset id="([^"]+)"[^>]*?members="([^"]*)"\s*(\/>|>([\s\S]*?)<\/Synset>)/g)){
  const forms=[...new Set(m[2].split(/\s+/).filter(Boolean).map(id=>senseForm.get(id)).filter(f=>f&&taught.has(f)))];
  const rels=[...(m[4]??'').matchAll(/<SynsetRelation target="([^"]+)" relType="(hypernym|antonym)"/g)].map(r=>({target:r[1],type:r[2]}));
  synsets.set(m[1],{forms,rels});
}
const SMALL_SYNSET=4;
const rows=new Map();
const add=(a,rel,b,syn)=>{if(a===b)return;const key=`${a}|${rel}|${b}`;if(!rows.has(key))rows.set(key,{a,rel,b,syn})};
for(const [id,s] of synsets){
  // 'x' synsets are interjections and other closed items: their groupings are too loose to call the same meaning
  if(!s.forms.length||id.endsWith('-x'))continue;
  // large synsets group loosely related words: only small ones are read as the same meaning
  if(s.forms.length<=SMALL_SYNSET)for(const a of s.forms)for(const b of s.forms)if(a<b){add(a,'synonym',b,id)}
  for(const r of s.rels){
    const t=synsets.get(r.target);if(!t?.forms.length||r.target.endsWith('-x'))continue;
    for(const a of s.forms)for(const b of t.forms){
      if(r.type==='hypernym')add(a,'hypernym',b,id);
      else if(a<b)add(a,'antonym',b,id);else add(b,'antonym',a,id);
    }
  }
}
// A pair that COW both groups as the same meaning and as opposites is kept as a synonym only.
for(const r of [...rows.values()])if(r.rel==='antonym'){const pair=[r.a,r.b].sort();if(rows.has(`${pair[0]}|synonym|${pair[1]}`))rows.delete(`${r.a}|${r.rel}|${r.b}`)}
const header=[
 '# Word relations derived from the Chinese Open Wordnet (COW) 1.1, for taught Mandarin words.',
 '# Chinese Open Wordnet, Francis Bond et al., licence: content/mandarin/cow-LICENSE.txt (keep its notice).',
 '# Derived by scripts/derive-cow-relations.mjs from cow-1.1.xml, sha256 '+createHash('sha256').update(readFileSync(xmlPath)).digest('hex')+'.',
 '# Status: licensed-derived. A dictionary sense relation, not checked for teaching use by a linguist or native speaker.',
 '# form1|relation|form2|cow-synset',
];
const body=[...rows.values()].sort((x,y)=>x.a.localeCompare(y.a,'zh')||x.rel.localeCompare(y.rel)||x.b.localeCompare(y.b,'zh')).map(r=>`${r.a}|${r.rel}|${r.b}|${r.syn}`);
writeFileSync(outPath,[...header,...body].join('\n')+'\n');
const counts={};for(const r of rows.values())counts[r.rel]=(counts[r.rel]??0)+1;
console.log('COW RELATIONS '+JSON.stringify({rows:rows.size,...counts}));
