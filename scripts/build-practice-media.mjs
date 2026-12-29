import {readFile,writeFile,mkdir,rm,cp} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {speakingTasks} from '../dist/packages/learner-experience/src/speaking.js';
import {repairPhrases,repairResponse} from '../dist/packages/learner-experience/src/conversation-repair.js';
import {foundationDialogues} from '../dist/packages/learner-experience/src/r47-foundations.js';
import {r47Dialogues} from '../dist/packages/learner-experience/src/r47-dialogues.js';
import {dialogues} from '../dist/packages/learner-experience/src/dialogue.js';
import {domainPassages} from '../dist/packages/learner-experience/src/domain-reading.js';
import {immersivePassages} from '../dist/packages/learner-experience/src/immersive-reading.js';
import {pathTexts} from '../dist/packages/learner-experience/src/path-reading.js';
import {lessonAudio} from '../dist/packages/learner-experience/src/lesson-content.js';
import {inspectWav} from '../packages/content-factory/audio.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const normalize=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const pack=JSON.parse(await readFile('dist/packs/mandarin.json','utf8')),lab=JSON.parse(await readFile('dist/packs/speech-lab.json','utf8')),queue=JSON.parse(await readFile('content/mandarin/recording-queue.json','utf8'));
const hidden=new Set([...lab.items.filter(i=>i.partition==='assessment').map(i=>normalize(i.text)),...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(normalize))]);
const allowed=new Map();
for(const [kind,forms] of Object.entries(repairPhrases)){for(const f of forms)if(hidden.has(normalize(f)))throw Error('Protected R47 clarification: '+kind);if(hidden.has(normalize(repairResponse[kind].hanzi)))throw Error('Protected R47 clarification response: '+kind)}
for(const d of [...r47Dialogues,...foundationDialogues])for(const t of d.turns){if(hidden.has(normalize(t.partner)))throw Error('Protected R47 partner: '+d.id+'/'+t.id);for(const r of t.replies)for(const form of r.forms)if(hidden.has(normalize(form)))throw Error('Protected R47 reply: '+d.id+'/'+t.id+'/'+r.id)}
for(const t of speakingTasks){if(hidden.has(normalize(t.reference)))throw Error('Protected speaking reference: '+t.id);allowed.set(t.reference.normalize('NFC'),t.reference)}
for(const t of queue.targets){if(!hidden.has(normalize(t.text))&&/\p{Script=Han}/u.test(t.text))allowed.set(t.text.normalize('NFC'),t.text)}
for(const u of pack.units){if(u.kind==='grapheme'&&u.transliteration&&!hidden.has(normalize(u.form)))allowed.set(u.form,u.form)}
// Dialogue partners need audio even when they are not in the written exercise queue.
for(const d of dialogues)for(const t of d.turns)if(!hidden.has(normalize(t.partner)))allowed.set(t.partner.normalize('NFC'),t.partner);
for(const passage of [...immersivePassages,...domainPassages,...pathTexts])for(const [text] of passage.lines)if(!hidden.has(normalize(text)))allowed.set(text.normalize('NFC'),text);
for(const text of lessonAudio)if(!hidden.has(normalize(text)))allowed.set(text.normalize('NFC'),text);
const source='content/mandarin/practice-media';
const existingManifest=JSON.parse(await readFile(source+'/manifest.json','utf8'));
const stale=existingManifest.assets.length!==allowed.size||existingManifest.assets.some(e=>!allowed.has(e.text));
// Pages and Workers Builds expose different CI markers; both need the same media gate.
const hosted=process.env.CF_PAGES==='1'||process.env.WORKERS_CI==='1';
const extend=process.argv.includes('--extend')||(hosted&&stale);
const generate=process.argv.includes('--generate')||extend;
const verify=(bytes,text)=>{const inspected=inspectWav(bytes);let peak=0;for(let i=44;i+1<bytes.length;i+=2)peak=Math.max(peak,Math.abs(bytes.readInt16LE(i)));if(peak<100)throw Error('Silent speech: '+text);return inspected};
if(generate){
 const prior=extend?JSON.parse(await readFile(source+'/manifest.json','utf8')).assets:[];
 const byText=new Map(prior.map(e=>[e.text,e]));
 if(!extend)await rm(source,{recursive:true,force:true});await mkdir(source+'/practice-audio',{recursive:true});
 let version,synthesize;
 try {
  version=execFileSync('espeak-ng',['--version'],{encoding:'utf8'}).split('\n')[0].trim();
  synthesize=async(text,path)=>execFileSync('espeak-ng',['-v','cmn','-s','150','-a','100','-w',path,'--',text],{stdio:['ignore','ignore','pipe']});
 } catch(e) {
  if(!hosted)throw e;
  // Build-only fallback, not shipped to the browser. Pin the synthesis package.
  execFileSync('npm',['install','--no-save','--package-lock=false','--ignore-scripts','@spelling-creator/spellophone@0.2.1'],{stdio:'inherit'});
  const {createEspeak,encodeWav,VERSION}=await import('@spelling-creator/spellophone');
  const espeak=await createEspeak();
  espeak.setVoice('cmn');
  version='eSpeak NG '+espeak.version+' / Spellophone '+VERSION;
  synthesize=async(text,path)=>{const {samples,sampleRate}=espeak.synthesize(text,{voice:'cmn',rate:150});await writeFile(path,encodeWav(samples,sampleRate));};
 }
 const entries=[];
 for(const text of allowed.values()){
  const id='cmn-'+hash(text).slice(0,20),path='practice-audio/'+id+'.wav';
  const previous=byText.get(text);
  if(previous?.id===id&&previous.path===path&&previous.kind==='synthetic-preview'){
   try{const bytes=await readFile(source+'/'+path),info=verify(bytes,text);if(hash(bytes)===previous.sha256&&info.durationSec===previous.durationSec){entries.push(previous);continue}}catch{/* regenerate invalid or absent media */}
  }
  await synthesize(text,source+'/'+path);
  const bytes=await readFile(source+'/'+path),info=verify(bytes,text);
  entries.push({id,text,path,sha256:hash(bytes),durationSec:info.durationSec,kind:'synthetic-preview',engine:version});
 }
 await writeFile(source+'/manifest.json',JSON.stringify({schemaVersion:1,assets:entries},null,2)+'\n');
}
const manifest=JSON.parse(await readFile(source+'/manifest.json','utf8'));
const entries=manifest.assets.filter(x=>allowed.has(x.text.normalize('NFC')));
if(manifest.schemaVersion!==1||!Array.isArray(manifest.assets)||entries.length<400||!entries.some(x=>x.text==='你好'))throw Error('Mandarin practice media missing or stale; run the explicit media generation workflow');
await rm('dist/practice-audio',{recursive:true,force:true});await mkdir('dist/practice-audio',{recursive:true});
const seen=new Set();for(const e of entries){if(!allowed.has(e.text.normalize('NFC'))||seen.has(e.text)||e.id!=='cmn-'+hash(e.text).slice(0,20)||e.path!=='practice-audio/'+e.id+'.wav'||e.kind!=='synthetic-preview'||hidden.has(normalize(e.text)))throw Error('Unexpected practice media '+e.id);seen.add(e.text);const bytes=await readFile(source+'/'+e.path);const info=verify(bytes,e.text);if(hash(bytes)!==e.sha256||info.durationSec!==e.durationSec)throw Error('Media integrity mismatch '+e.id);await writeFile('dist/'+e.path,bytes)}
await writeFile('dist/practice-audio-manifest.json',JSON.stringify({schemaVersion:1,assets:entries}));
const characters=[...new Set(pack.units.flatMap(u=>u.form.match(/[\p{Script=Han}]/gu)??[]))].sort();
await mkdir('dist/character-data',{recursive:true});
const root='node_modules/hanzi-writer-data';const available=[];
for(const char of characters){try{const bytes=await readFile(root+'/'+char+'.json');const data=JSON.parse(bytes);if(!Array.isArray(data.medians)||!data.medians.length||data.medians.length!==data.strokes.length)throw Error('Invalid character data '+char);const key=char.codePointAt(0).toString(16);await writeFile('dist/character-data/'+key+'.json',bytes);available.push(char)}catch(e){if(e.code!=='ENOENT')throw e}}
await cp(root+'/ARPHICPL.TXT','dist/character-data/ARPHICPL.TXT');await writeFile('dist/character-data/credits.json',JSON.stringify({source:'hanzi-writer-data 2.0.1 / Make Me a Hanzi / Arphic Technology',license:'Arphic Public License',url:'https://github.com/chanind/hanzi-writer-data',characters:available}));
/* what each character is made of; LGPL, shipped with its licence texts */
await cp('content/mandarin/character-origins.json','dist/character-data/origins.json');
await cp('content/mandarin/character-origins-licence','dist/character-data/origins-licence',{recursive:true});
console.log('Practice media:',entries.length,'synthetic preview files;',available.length,'characters with stroke data. No held-out audio generated.');
