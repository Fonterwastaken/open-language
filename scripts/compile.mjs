import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {validatePack} from '../dist/packages/language-ir/src/index.js';import {verifyRelease,migrationCovered} from '../packages/content-factory/index.mjs';
await mkdir('dist/packs',{recursive:true});const manifest=[];const approved=process.env.CONTENT_RELEASE?verifyRelease(JSON.parse(await readFile(process.env.CONTENT_RELEASE,'utf8'))):null;let activated=false;
for(const name of (await readdir('language-packs')).filter(n=>n.endsWith('.json')).sort()){
 let pack=validatePack(JSON.parse(await readFile(`language-packs/${name}`,'utf8')));
 if(approved?.pack.id===pack.id){if(!migrationCovered(pack,approved.pack))throw Error('Release incompatible with bundled draft or missing explicit evidence migration');pack=approved.pack;activated=true;}
 const bytes=JSON.stringify(pack);const sha256=createHash('sha256').update(bytes).digest('hex');const path=`packs/${name}`;await writeFile(`dist/${path}`,bytes);manifest.push({id:pack.id,version:pack.version,path,sha256,reviewStatus:pack.provenance.reviewStatus});console.log(`Compiled ${pack.id}: ${pack.competencies.length} competencies / ${pack.exercises.length} exercises`)
}if(approved&&!activated)throw Error('Release does not match an installed pack');await writeFile('dist/packs/manifest.json',JSON.stringify(manifest,null,2));
