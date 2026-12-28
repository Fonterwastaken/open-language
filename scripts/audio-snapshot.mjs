import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile,rm,rename} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
export const textKey=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
export const assetId=/^(commons-[a-z]+|audiocmn-[a-f0-9]{20}|lingualibre-[a-f0-9]{20}|aishell3-SSB\d{8}|tatoeba-\d+)$/;
export function validateBytes(a,bytes){
 const wav=a.path.endsWith('.wav');
 if(bytes.length<512||bytes.length>(wav?1000000:1000000)||!(wav?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WAVE':bytes.toString('ascii',0,3)==='ID3'||bytes[0]===255&&(bytes[1]&224)===224))throw Error('Invalid audio container '+a.id);
 if(sha256(bytes)!==a.sha256)throw Error('Audio digest mismatch '+a.id);
 return bytes;
}
export function validateSnapshot(raw,hidden,usable){
 if(raw.schemaVersion!==1||!Array.isArray(raw.assets)||!raw.assets.length||raw.assets.length>10000||usable(raw).length!==raw.assets.length)throw Error('Invalid source manifest');
 const seen=new Set(),paths=new Set();
 for(const a of raw.assets){if(!assetId.test(a.id)||a.path!=='open-audio/'+a.id+(a.id.startsWith('lingualibre-')?'.wav':'.mp3')||seen.has(a.id)||paths.has(a.path)||hidden.has(textKey(a.text))||!/^[a-f0-9]{64}$/.test(a.sha256))throw Error('Unsafe or duplicate audio '+a.id);seen.add(a.id);paths.add(a.path)}
 return raw.assets;
}
export async function boundedAudioBody(response,limit){
 if(!Number.isSafeInteger(limit)||limit<=0)throw Error('Invalid byte limit');
 const length=response.headers.get('content-length');if(length!==null&&(!/^\d+$/.test(length)||Number(length)>limit))throw Error('Resource too large');
 if(!response.body)throw Error('Missing resource body');
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit)throw Error('Resource too large');chunks.push(Buffer.from(value))}return Buffer.concat(chunks,total)}finally{await reader.cancel().catch(()=>{})}
}
async function download(url,limit,attempts=3){
 for(let attempt=0;attempt<attempts;attempt++){try{
 const r=await fetch(url,{signal:AbortSignal.timeout(15000),redirect:'error',headers:{'User-Agent':'OpenLanguage/0.21 educational release snapshot'}});
 if(!r.ok||Number(r.headers.get('content-length'))>limit)throw Error('HTTP '+r.status);
 return await boundedAudioBody(r,limit);
 }catch(e){if(attempt===attempts-1)throw e;await new Promise(r=>setTimeout(r,250*(attempt+1)))}}
}
export async function materializeSnapshot({lock,hidden,usable,root='dist',cacheRoot,allowBootstrap=false}){
 if(!/^https:\/\/[a-f0-9]{8}\.open-language\.pages\.dev$/.test(lock.origin)||! /^[a-f0-9]{40}$/.test(lock.revision)||(!/^[a-f0-9]{64}$/.test(lock.manifestSha256??'')&&!allowBootstrap))throw Error('Invalid or unsealed audio snapshot lock');
 const local=cacheRoot?resolve(cacheRoot):null;
 async function get(path,max,check){
 if(local){try{const bytes=await readFile(resolve(local,path));check(bytes);return bytes}catch{}}
 const bytes=await download(lock.origin+'/'+path,max);check(bytes);
 if(local){const file=resolve(local,path);await mkdir(dirname(file),{recursive:true});await writeFile(file,bytes)}return bytes;
 }
 const meta=await get('deployment.json',100000,b=>{if(JSON.parse(b).revision!==lock.revision)throw Error('Wrong snapshot deployment revision')});
 const manifest=await get('open-audio-manifest.json',8000000,b=>{if(lock.manifestSha256&&sha256(b)!==lock.manifestSha256)throw Error('Snapshot manifest digest mismatch')});
 const assets=validateSnapshot(JSON.parse(manifest),hidden,usable);
 const staging=resolve(root,'open-audio.staging');await rm(staging,{recursive:true,force:true});await mkdir(staging,{recursive:true});
 let cursor=0,total=0;
 const results=await Promise.allSettled(Array.from({length:10},async()=>{while(cursor<assets.length){
 const a=assets[cursor++];const bytes=await get(a.path,1000000,b=>validateBytes(a,b));await writeFile(resolve(staging,a.path.slice('open-audio/'.length)),bytes);total+=bytes.length;
 }}));
 if(results.some(r=>r.status==='rejected')){await rm(staging,{recursive:true,force:true});throw Error('Audio snapshot incomplete: '+results.find(r=>r.status==='rejected').reason.message)}
 await rm(resolve(root,'open-audio'),{recursive:true,force:true});await rename(staging,resolve(root,'open-audio'));
 await writeFile(resolve(root,'open-audio-manifest.json'),manifest);
 return {assets,manifestSha256:sha256(manifest),bytes:total};
}
