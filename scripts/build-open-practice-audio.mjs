import {readFile} from 'node:fs/promises';
import {coreLexemes} from './mandarin-core-depth.mjs';
import {usableOpenAudio} from '../dist/packages/learner-experience/src/audio.js';
import {materializeSnapshot,textKey} from './audio-snapshot.mjs';
if(process.env.OL_AUDIO_DISCOVER==='1'){
 // Candidate discovery is explicitly opt-in and not the normal build.
 if(process.env.CF_PAGES_BRANCH==='main')throw Error('Discovery is not a production release mode');
 await import('./discover-open-practice-audio.mjs');
}else{
 const pack=JSON.parse(await readFile('dist/packs/mandarin.json','utf8')),lab=JSON.parse(await readFile('dist/packs/speech-lab.json','utf8'));
 const hidden=new Set([...pack.exercises.filter(x=>x.partition==='assessment').flatMap(x=>x.answers.map(textKey)),...lab.items.filter(x=>x.partition==='assessment').map(x=>textKey(x.text))]);
 const lock=JSON.parse(await readFile('content/mandarin/open-audio-lock.json','utf8'));
 const result=await materializeSnapshot({lock,hidden,usable:usableOpenAudio,cacheRoot:process.env.OL_AUDIO_CACHE});
 const byId=new Map(pack.units.map(u=>[u.id,u])),core=coreLexemes(pack).map(id=>byId.get(id)),forms=new Set(result.assets.map(a=>textKey(a.text)));
 const coverage=core.filter(u=>forms.has(textKey(u.form))).length;
 if(coverage<lock.minimumCore||result.assets.length<lock.minimumAssets)throw Error('Audio snapshot coverage regressed');
 console.log('R41 SNAPSHOT '+JSON.stringify({revision:lock.revision,manifestSha256:result.manifestSha256,assets:result.assets.length,bytes:result.bytes,core:coverage,missing:core.filter(u=>!forms.has(textKey(u.form))).map(u=>u.form),reviewed:0}));
 if(process.env.CF_PAGES_BRANCH==='feat/r41-audio-candidate'||process.env.OL_AUDIO_CANDIDATE==='1'){
  const {discoverTatoeba}=await import('./discover-tatoeba-audio.mjs');await discoverTatoeba({core,lab,assets:result.assets,hidden});
 }
}
