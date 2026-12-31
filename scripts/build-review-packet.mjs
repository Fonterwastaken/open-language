#!/usr/bin/env node
/* Builds the packet a native speaker or teacher reviews before any AI draft is released.
 * It writes work/review/native-review.md (not committed). Every item in it is an AI draft or
 * a dictionary aid, not a reviewed fact: the packet records the review, it does not make one. */
import {mkdir,readFile,writeFile} from 'node:fs/promises';

const root=new URL('../',import.meta.url);
const pack=JSON.parse(await readFile(new URL('dist/packs/mandarin.json',root),'utf8'));
const {pathTexts}=await import((new URL('dist/packages/learner-experience/src/path-reading.js',root)).href);
const origins=JSON.parse(await readFile(new URL('content/mandarin/character-origins.json',root),'utf8')).characters;
const {bareSyllables}=await import((new URL('dist/packages/learner-experience/src/lesson-script.js',root)).href);

const box='[ ]';
const out=[];
out.push('# Native review packet: Open Language, Mandarin','',
 'Status: not reviewed. Every item below is an AI draft or a dictionary aid. A reviewer marks each box; nothing here is approved until a named reviewer signs the packet.','',
 'Reviewer: ____________________  Date: ____________','',
 'For each item mark: natural and correct, or write the correction. Tone marks and characters are checked by ear and by eye.','');

out.push('## 1. Reading texts (AI drafts)','');
for(const t of pathTexts){
 out.push(`### ${t.id}: ${t.title} (${t.translation})`,'');
 out.push(`Names: ${t.names.join(', ')}. Words this text brings in: ${t.extra.map(([w])=>w).join(', ')||'none'}.`,'');
 for(const [zh,py,en] of t.lines)out.push(`- ${box} ${zh}  \n  ${py}  \n  *${en}*`);
 out.push('',`Question: ${t.questions.map(([q,choices,answer])=>`${q} Options: ${choices.join(' / ')}. Right: ${choices[answer]}.`).join(' ')}`,'');
}

out.push('## 2. Origin hints (dictionary aids, not checked history)','');
out.push('Source: Make Me a Hanzi, LGPL-3.0. Check each hint against a standard dictionary before it is shown as a teaching aid.','');
const sample=Object.entries(origins).filter(([,o])=>o.t&&o.h).slice(0,40);
for(const [char,o] of sample)out.push(`- ${box} **${char}** (${o.p}, ${o.d.split(',')[0]}): ${o.t}. ${o.h}`);
out.push('');

out.push('## 3. Same-syllable tone pairs (for audio checks)','');
out.push('Each pair shares a syllable and differs only in tone. The recordings or synthesized audio must make the difference clear.','');
const words=pack.units.filter(u=>['lexeme','function','morpheme'].includes(u.kind)&&u.transliteration&&/^\p{Script=Han}+$/u.test(u.form));
const bySyllable=new Map();
for(const u of words)for(const syl of new Set(bareSyllables(u.transliteration)))bySyllable.set(syl,[...(bySyllable.get(syl)??[]),u]);
const pairs=[];
for(const [syl,list] of [...bySyllable.entries()].sort(([a],[b])=>a.localeCompare(b))){
 const seen=new Set();
 for(const a of list)for(const b of list){
  if(a===b||a.transliteration===b.transliteration||seen.has(`${a.form}|${b.form}`))continue;
  seen.add(`${a.form}|${b.form}`);seen.add(`${b.form}|${a.form}`);
  pairs.push(`- ${box} ${a.form} ${a.transliteration} (${a.gloss}) / ${b.form} ${b.transliteration} (${b.gloss}) · shared: ${syl}`);
  if(pairs.length>=40)break;
 }
 if(pairs.length>=40)break;
}
out.push(...pairs.slice(0,40),'');

out.push('## 4. Held drafts (not in the released pack)','');
out.push('Held by `RELEASE_UNREVIEWED_COMPOSITION` and `RELEASE_UNREVIEWED_COMBINATIONS` in `scripts/mandarin-r49-*.mjs`. Release them only after review and only by flipping those constants.','');
out.push(`- ${box} composition drafts (r49.compose.*): 40`,`- ${box} combination drafts (r49b.compose.*): 54`,'');

out.push('## 5. Reviewer checklist','');
out.push(`- ${box} Every reading sounds like a real speaker and is not a list of words.`,
 `- ${box} Each reading's story makes sense in one pass.`,
 `- ${box} Tone pairs in section 3 are distinct when heard.`,
 `- ${box} Origin hints in section 2 match a dictionary.`,
 `- ${box} Nothing is released from section 4 without a signed review.`,'');

await mkdir(new URL('work/review/',root),{recursive:true});
await writeFile(new URL('work/review/native-review.md',root),out.join('\n')+'\n');
console.log(`review packet: ${pathTexts.length} texts, ${sample.length} origin hints, ${pairs.length} tone pairs`);
