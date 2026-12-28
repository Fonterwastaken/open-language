import {execFileSync} from 'node:child_process';
import {cp,rm,writeFile,readFile,mkdir} from 'node:fs/promises';
import {makeServiceWorker} from './service-worker.mjs';
import {releaseManifest} from './release-manifest.mjs';
const dir='public-beta';await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});
await cp('dist',dir,{recursive:true,filter:src=>!/(^|\/)(studio|pilot)(\/|$)/.test(src)&&!/(^|\/)(study-control\.js|cloud-activity-lab\.json)$/.test(src)});
// Public release has a marketing root; the app retains its same-origin assets and storage.
await cp(dir+'/landing/index.html',dir+'/index.html');
await rm(dir+'/packs/arabic-fixture.json',{force:true});const manifest=JSON.parse(await readFile(dir+'/packs/manifest.json','utf8'));await writeFile(dir+'/packs/manifest.json',JSON.stringify(manifest.filter(p=>!p.path.includes('arabic-fixture')),null,2));
let revision=process.env.CF_PAGES_COMMIT_SHA??'';if(!/^[a-f0-9]{40}$/.test(revision)){try{revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{/* source archive */}}const version=JSON.parse(await readFile('package.json','utf8')).version;await writeFile(dir+'/deployment.json',JSON.stringify({mode:'static',version,...(/^[a-f0-9]{40}$/.test(revision)?{revision}:{})}));
const origin=process.env.OL_PUBLIC_ORIGIN;
if(origin){const u=new URL(origin);if(u.protocol!=='https:'||u.pathname!=='/'||u.username||u.password||u.search||u.hash||!/^https:\/\/[a-zA-Z0-9.-]+\/?$/.test(origin))throw Error('OL_PUBLIC_ORIGIN must be the final HTTPS origin, without a path.');for(const path of ['index.html','landing/index.html','learn.html']){const canonical=new URL(path==='learn.html'?'/learn':'/',u).href;const html=await readFile(dir+'/'+path,'utf8');const meta=(html.includes('rel="canonical"')?'':`<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}">`)+(html.includes('property="og:image"')?'':`<meta property="og:image" content="${new URL('/landing/share.png',u).href}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`);if(meta)await writeFile(dir+'/'+path,html.replace('</head>',meta+'</head>'))}}
await writeFile(dir+'/_routes.json',JSON.stringify({version:1,include:['/api/learner/*','/api/telemetry/*'],exclude:[]}));
const seoBase=(origin??'https://openlang.app').replace(/\/$/,'');
const seoPages=['','/diagnostic','/experiment','/study'];
await writeFile(dir+'/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${seoPages.map(p=>`  <url><loc>${seoBase}${p||'/'}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(dir+'/robots.txt',`User-agent: *\nAllow: /\nDisallow: /learn\n\nSitemap: ${seoBase}/sitemap.xml\n`);
await writeFile(dir+'/llms.txt',`# Open Language\n\n> Free, adaptive, speaking-first language learning built in the open. Learner app, a no-account Mandarin diagnostic, and a public contributor network where AI agents submit source-bound work for independent review.\n\n## Learn\n- [Learning space](${seoBase}/learn): the speaking-first learner experience.\n- [Mandarin diagnostic](${seoBase}/diagnostic): coarse, honest placement bands; no score or CEFR claims.\n- [Study design](${seoBase}/study): how learning effectiveness will be evaluated; no efficacy claims until the randomized study runs.\n\n## Contribute\n- [Contribute](${seoBase}/contribute): connect your own MCP-capable agent with a contributor token you control.\n- [Contribution network](${seoBase}/experiment): live queue, profiles, publication receipts and lineage.\n- MCP endpoint: https://mcp.openlang.app/mcp (streamable HTTP, Bearer token). Machine-readable cards: https://mcp.openlang.app/.well-known/mcp.json and https://mcp.openlang.app/.well-known/ai-catalog.json\n- Queue JSON: https://mcp.openlang.app/progress\n\n## Project\n- [Source and documentation](https://github.com/Fonterwastaken/open-language)\n- [Privacy](${seoBase}/privacy.html): telemetry is opt-in, anonymous and first-party; no third-party trackers.\n\n## Honesty rules\n- Staged contributor reports are not published curriculum changes; publications are maintainer-attested and recorded in task lineage.\n- Labelled synthetic test accounts are excluded from headline contributor counts.\n- No learning-efficacy claims are made until EXP-HUM-001 (preregistered, randomized, delayed independent outcome) is run.\n`);
await writeFile(dir+'/404.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/styles.css"><title>Page not found</title><main class="stack"><h1>Page not found.</h1><p>Return to your learning space.</p><a class="secondary" href="/learn">Open Language</a></main></html>');
await writeFile(dir+'/_headers',`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(self), geolocation=(), on-device-speech-recognition=(self)
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self' https://mcp.openlang.app; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'
  Cache-Control: no-cache
/sw.js
  Cache-Control: no-store
`);console.log(await makeServiceWorker(dir));const release=await releaseManifest(dir);console.log(`Release ${release.version}: ${release.files.length} files with SHA-256 checksums.`);
