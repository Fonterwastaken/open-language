import { readFileSync, writeFileSync } from 'node:fs';
const files={
 '/':['apps/public-preview/index.html','text/html'],
 '/preview.css':['apps/public-preview/preview.css','text/css'],
 '/demo.js':['apps/public-preview/demo.js','application/javascript'],
 '/pack.json':['examples/mandarin-demo.json','application/json']
};
for(const name of ['index','memory','diagnostics','transfer','pinyin','knowledge']){const p='dist/packages/learning-runtime/src/'+name+'.js';files['/'+p]=[p,'application/javascript']}
const ir='dist/packages/language-ir/src/index.js';files['/'+ir]=[ir,'application/javascript'];
const assets=Object.fromEntries(Object.entries(files).map(([url,[path,fmt]])=>[url,[fmt+'; charset=utf-8',readFileSync(path,'utf8')]]));
const headers={'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const health={ok:true,mode:'public developer preview',revision:process.argv[3]||'local',syntheticPack:true,noLearnerData:true,hostedEnrollment:false};
const code='const assets='+JSON.stringify(assets)+';\nconst headers='+JSON.stringify(headers)+';\nconst health='+JSON.stringify(health)+';\n'+`export default {fetch(request){const path=new URL(request.url).pathname;const head=request.method==='HEAD';const reply=(body,status=200,extra={})=>new Response(head?null:body,{status,headers:{...headers,...extra}});if(request.method!=='GET'&&!head)return reply('Method not allowed',405,{Allow:'GET, HEAD'});if(path==='/health')return reply(JSON.stringify(health),200,{'Content-Type':'application/json; charset=utf-8'});if(!Object.hasOwn(assets,path))return reply('Not found',404,{'Content-Type':'text/plain; charset=utf-8'});return reply(assets[path][1],200,{'Content-Type':assets[path][0]})}};`;
writeFileSync(process.argv[2]||'/tmp/open-language-public-preview.mjs',code);
