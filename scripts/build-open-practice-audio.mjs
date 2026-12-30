import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {coreLexemes} from './mandarin-core-depth.mjs';
import {usableOpenAudio} from '../dist/packages/learner-experience/src/audio.js';
import {materializeSnapshot,textKey,sha256,validateBytes} from './audio-snapshot.mjs';
if(process.env.OL_AUDIO_DISCOVER==='1'){
 // Candidate discovery is explicitly opt-in and not the normal build.
 if(process.env.CF_PAGES_BRANCH==='main')throw Error('Discovery is not a production release mode');
 await import('./discover-open-practice-audio.mjs');
}else{
 const pack=JSON.parse(await readFile('dist/packs/mandarin.json','utf8')),lab=JSON.parse(await readFile('dist/packs/speech-lab.json','utf8'));
 const hidden=new Set([...pack.exercises.filter(x=>x.partition==='assessment').flatMap(x=>x.answers.map(textKey)),...lab.items.filter(x=>x.partition==='assessment').map(x=>textKey(x.text))]);
 const lock=JSON.parse(await readFile('content/mandarin/open-audio-lock.json','utf8'));
 const result=await materializeSnapshot({lock,hidden,usable:usableOpenAudio,cacheRoot:process.env.OL_AUDIO_CACHE});
 /* Candidate recordings committed with this source: checked here and merged into the served manifest. */
 const candDir='content/mandarin/open-audio-candidate';
 const candRaw=JSON.parse(await readFile(candDir+'/open-audio-manifest.json','utf8'));
 const extra=usableOpenAudio(candRaw);
 if(extra.length!==candRaw.assets.length)throw Error('Candidate audio fails the licence gate');
 for(const a of extra){
  const bytes=await readFile(candDir+'/'+a.path);
  validateBytes(a,bytes);
  if(hidden.has(textKey(a.text)))throw Error('Candidate audio is an assessment answer '+a.id);
  /* a lock sealed to a snapshot that already holds this recording: the same bytes, nothing to add */
  const present=result.assets.find(x=>x.id===a.id);
  if(present){if(present.sha256!==a.sha256)throw Error('Candidate audio differs from the sealed snapshot '+a.id);continue}
  await mkdir('dist/open-audio',{recursive:true});
  await copyFile(candDir+'/'+a.path,'dist/'+a.path);
 }
 const added=extra.filter(a=>!result.assets.some(x=>x.id===a.id));
 const assets=[...result.assets,...added];
 const remote=JSON.parse(await readFile('dist/open-audio-manifest.json','utf8')).assets;
 const merged=JSON.stringify({schemaVersion:1,assets:[...remote,...added]});
 await writeFile('dist/open-audio-manifest.json',merged);
 const servedSha=createHash('sha256').update(merged).digest('hex');
 const byId=new Map(pack.units.map(u=>[u.id,u])),core=coreLexemes(pack).map(id=>byId.get(id)),forms=new Set(assets.map(a=>textKey(a.text)));
 const coverage=core.filter(u=>forms.has(textKey(u.form))).length;
 if(coverage<lock.minimumCore||assets.length<lock.minimumAssets)throw Error('Audio snapshot coverage regressed');
 console.log('R41 SNAPSHOT '+JSON.stringify({revision:lock.revision,manifestSha256:servedSha,assets:assets.length,candidate:extra.length,added:added.length,bytes:result.bytes,core:coverage,missing:core.filter(u=>!forms.has(textKey(u.form))).map(u=>u.form),reviewed:0}));
 if(process.env.CF_PAGES_BRANCH==='feat/r41-audio-candidate'||process.env.OL_AUDIO_CANDIDATE==='1'){
  const {discoverTatoeba}=await import('./discover-tatoeba-audio.mjs');await discoverTatoeba({core,lab,assets,hidden});
 }
}
