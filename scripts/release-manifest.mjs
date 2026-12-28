import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function releaseManifest(root){
 async function walk(dir){let out=[];for(const d of await readdir(dir,{withFileTypes:true})){const p=dir+'/'+d.name;if(d.isSymbolicLink())throw Error('Unexpected symlink in release');if(d.isDirectory())out.push(...await walk(p));else if(d.isFile()&&d.name!=='release-manifest.json')out.push(p)}return out}
 const files=[];for(const f of (await walk(root)).sort()){const b=await readFile(f);files.push({path:f.slice(root.length+1),bytes:b.length,sha256:sha(b)})}
 const version=JSON.parse(await readFile(root+'/deployment.json','utf8')).version;const manifest={schemaVersion:1,version,files};await writeFile(root+'/release-manifest.json',JSON.stringify(manifest,null,2)+'\n');return manifest;
}
