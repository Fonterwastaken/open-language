import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function makeServiceWorker(root='dist'){
 async function walk(dir){const out=[];for(const f of await readdir(dir,{withFileTypes:true})){const p=`${dir}/${f.name}`;if(f.isDirectory()){if(!['studio','pilot','api'].includes(f.name))out.push(...await walk(p));}else if(!['sw.js','_headers','_redirects','_routes.json','404.html','release-manifest.json'].includes(f.name))out.push(p)}return out}
 const files=(await walk(root)).sort(),hash=createHash('sha256').update('integrity-v4\0'),digests={};for(const f of files){const name='./'+f.slice(root.length+1),b=await readFile(f);digests[name]=sha(b);hash.update(name+'\0'+digests[name]+'\0')}
 const cache='open-language-'+hash.digest('hex').slice(0,16);const core=Object.keys(digests).filter(p=>!p.startsWith('./practice-audio/')&&!p.startsWith('./open-audio/')&&!p.startsWith('./character-data/'));
 await writeFile(root+'/sw.js',`const CACHE=${JSON.stringify(cache)};const ASSETS=${JSON.stringify(['./',...Object.keys(digests)])};
const CORE=${JSON.stringify(core)};const DIGESTS=${JSON.stringify(digests)};const BASE=new URL('./',self.location.href);const allowed=new Map(Object.entries(DIGESTS).map(([p,h])=>[new URL(p,BASE).href,h]));
function keyFor(url,mode){if(mode==='navigate'){const path=url.pathname.slice(BASE.pathname.length);const aliases={'':'index.html','index':'index.html','index.html':'index.html','learn':'learn.html','learn.html':'learn.html','landing':'landing/index.html','landing/':'landing/index.html','landing/index':'landing/index.html','landing/index.html':'landing/index.html','privacy':'privacy.html','privacy/':'privacy.html','privacy.html':'privacy.html'};if(Object.hasOwn(aliases,path))return new URL(aliases[path],BASE).href}return url.href}
async function verified(key){const r=await fetch(key,{cache:'no-store',credentials:'same-origin',redirect:'follow'});if(!r.ok||r.status!==200||new URL(r.url||key).origin!==BASE.origin)throw Error('Asset unavailable');const bytes=await r.arrayBuffer();const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');if(actual!==allowed.get(key))throw Error('Asset integrity mismatch');const headers=new Headers(r.headers);headers.delete('content-encoding');headers.delete('content-length');return new Response(bytes,{status:200,headers})}
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);try{const keys=CORE.map(p=>new URL(p,BASE).href);for(let i=0;i<keys.length;i+=6){const settled=await Promise.allSettled(keys.slice(i,i+6).map(async key=>c.put(key,await verified(key))));const failed=settled.find(x=>x.status==='rejected');if(failed)throw failed.reason}}catch(err){await caches.delete(CACHE);throw err}})()));
// Never automatically replace the worker underneath a running session.
self.addEventListener('message',e=>{if(e.data?.type==='CACHE_STATUS'){e.waitUntil((async()=>{try{const c=await caches.open(CACHE);const keys=await c.keys();const set=new Set(keys.map(k=>k.url));e.ports[0]?.postMessage({type:'CACHE_STATUS',cache:CACHE,ready:CORE.every(p=>set.has(new URL(p,BASE).href)),mediaReady:[...allowed.keys()].every(k=>set.has(k))})}catch{e.ports[0]?.postMessage({type:'CACHE_STATUS',ready:false})}})());return}if(e.data?.type==='DOWNLOAD_MEDIA'){const port=e.ports[0];if(!port)return;e.waitUntil((async()=>{const keys=[...allowed.keys()].filter(k=>!CORE.includes('./'+new URL(k).pathname.slice(BASE.pathname.length)));const c=await caches.open(CACHE);let done=0,failed=0;const report=()=>port.postMessage({type:'MEDIA_PROGRESS',done,total:keys.length,failed});report();for(let i=0;i<keys.length;i+=6){await Promise.all(keys.slice(i,i+6).map(async key=>{try{if(!await c.match(key))await c.put(key,await verified(key));done++}catch{failed++}}));report();if(failed>=12)break}port.postMessage({type:'MEDIA_DONE',done,total:keys.length,failed})})().catch(()=>port.postMessage({type:'MEDIA_ERROR'})));return}if(e.data?.type!=='ACTIVATE_UPDATE')return;e.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});if(windows.length>1){e.source?.postMessage({type:'UPDATE_BLOCKED'});return}await self.skipWaiting()})())});
// Keep unchanged, integrity-checked optional media across release updates.
// Changed or corrupted media must never be treated as available in the new release.
async function retainMedia(oldNames){
 if(!oldNames.length)return;
 const current=await caches.open(CACHE),coreKeys=new Set(CORE.map(p=>new URL(p,BASE).href));
 for(const name of oldNames){
  const previous=await caches.open(name),keys=await previous.keys();
  for(const request of keys){
   const key=request.url;if(!allowed.has(key)||coreKeys.has(key))continue;
   try{
    if(await current.match(key))continue;
    const source=await previous.match(key);if(!source||source.status!==200)continue;
    const bytes=await source.arrayBuffer();
    const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
    if(actual!==allowed.get(key))continue;
    await current.put(key,new Response(bytes,{status:200,headers:source.headers}));
    await previous.delete(key);
   }catch{/* Optional media may be re-downloaded if storage is unavailable. */}
  }
 }
}
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const oldNames=(await caches.keys()).filter(k=>k.startsWith('open-language-')&&k!==CACHE);
 try{await retainMedia(oldNames)}catch{/* A failed optional transfer must not block core activation. */}
 await Promise.all(oldNames.map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{const url=new URL(e.request.url);if(e.request.method!=='GET'||url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname)||/\\/(api|studio|pilot|contribute)(\\/|$)/.test(url.pathname)||url.pathname==='/'||url.pathname==='/index.html'||url.pathname.startsWith('/landing/'))return;
 const key=keyFor(url,e.request.mode);if(!allowed.has(key))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);const cached=await c.match(key);const r=cached??await verified(key);if(!cached)try{await c.put(key,r.clone())}catch{/* Quota or cache denial must not prevent verified online playback. */}const isAudio=/\\.(wav|mp3)$/i.test(key);const range=isAudio?e.request.headers?.get('Range'):null;if(!range||!isAudio)return r;const b=await r.arrayBuffer(),m=/^bytes=(\\d*)-(\\d*)$/.exec(range);if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.byteLength}});const start=m[1]?Number(m[1]):Math.max(0,b.byteLength-Number(m[2]));const end=m[1]&&m[2]?Math.min(Number(m[2]),b.byteLength-1):b.byteLength-1;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||!Number.isSafeInteger(Number(m[2]||0))||start>=b.byteLength||end<start||!m[1]&&Number(m[2])<=0)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.byteLength}});return new Response(b.slice(start,end+1),{status:206,headers:{'Content-Type':key.endsWith('.mp3')?'audio/mpeg':'audio/wav','Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+b.byteLength,'Content-Length':String(end-start+1)}})})().catch(()=>Response.error()));
});
`);return {cache,files:files.length};
}
