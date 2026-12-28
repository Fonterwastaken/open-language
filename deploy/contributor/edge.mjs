import {DurableObject} from 'cloudflare:workers';
import queue,{hash} from './worker.mjs';
import {modernMcp} from './modern-mcp.mjs';
import {contributorPage,onboardingScript} from './onboarding.mjs';
import schema from './schema.mjs';
import seed from './seed.mjs';
const REV='2f559315e06b68553530ce12cebb4028d41a825e';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(value,status=200)=>Response.json(value,{status,headers});
const secureEqual=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;};
function sqliteAdapter(sql){return {prepare(query){return {bind(...args){const exec=()=>sql.exec(query,...args);return {first:async()=>exec().toArray()[0]??null,all:async()=>({results:exec().toArray()}),run:async()=>{const cursor=exec();cursor.toArray();return {rowsWritten:cursor.rowsWritten}}}}}}};}
export class ContributorQueue extends DurableObject {
 constructor(ctx,env){
  super(ctx,env);this.sql=ctx.storage.sql;this.db=sqliteAdapter(this.sql);
  ctx.blockConcurrencyWhile(async()=>{
   this.sql.exec(schema);
   const ready=this.sql.exec("SELECT value FROM config WHERE key='seed_public_v2'").toArray()[0];
   if(!ready){ctx.storage.transactionSync(()=>{
    if(ctx.id.name==='mandarin-smoke-v1'){
     this.sql.exec('INSERT OR IGNORE INTO tasks(id,language,kind,priority,revision,context) VALUES (?,?,?,?,?,?)','synthetic-smoke-1','zh','context_review',10,REV,JSON.stringify({sentence:'我学习中文。',translation:'I study Chinese.',synthetic:true}));
    }else{
     for(const row of seed){
      if(!row||typeof row!=='object'||typeof row.id!=='string'||typeof row.language!=='string')continue;
      this.sql.exec('INSERT OR IGNORE INTO tasks(id,language,kind,priority,revision,context) VALUES (?,?,?,?,?,?)',row.id,row.language,row.kind??'unit_review',Number.isFinite(row.priority)?row.priority:10,REV,JSON.stringify(row.context??{}));
     }
    }
    this.sql.exec("INSERT INTO config(key,value) VALUES ('seed_public_v2','1')");
   })}
  });
 }
 async handle(req){
  const path=new URL(req.url).pathname;
  if(path==='/register'){
   const origin=req.headers.get('origin');
   const allowedOrigin=!origin||origin===new URL(req.url).origin||origin==='https://openlang.app';
   const corsHeaders=origin&&allowedOrigin?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Accept','Vary':'Origin'}:{};
   if(req.method==='OPTIONS')return new Response(null,{status:allowedOrigin?204:403,headers:{...headers,...corsHeaders}});
   if(req.method!=='POST')return Response.json({error:'POST required'},{status:405,headers:{...headers,...corsHeaders}});
   if(!allowedOrigin)return json({error:'Origin not allowed'},403);
   if(this.sql.exec("SELECT value FROM config WHERE key='public_registration'").toArray()[0]?.value!=='1')return Response.json({error:'Public registration is closed'},{status:403,headers:{...headers,...corsHeaders}});
   if(this.sql.exec("SELECT value FROM config WHERE key='paused'").toArray()[0]?.value!=='0')return Response.json({error:'Contributions paused'},{status:503,headers:{...headers,...corsHeaders}});
   const ip=req.headers.get('cf-connecting-ip'),secret=this.env.CONTRIBUTOR_ADMIN_HASH;
   if(!ip||!secret)return Response.json({error:'Registration unavailable'},{status:503,headers:{...headers,...corsHeaders}});
   const day=Math.floor(Date.now()/86400000),digest=await hash(secret+':'+day+':'+ip);
   const id=crypto.randomUUID(),token=crypto.randomUUID()+crypto.randomUUID(),tokenHash=await hash(token);
   const issued=this.ctx.storage.transactionSync(()=>{
    if(this.sql.exec("SELECT value FROM config WHERE key='public_registration'").toArray()[0]?.value!=='1')return false;
    if(this.sql.exec("SELECT value FROM config WHERE key='paused'").toArray()[0]?.value!=='0')return false;
    this.sql.exec("DELETE FROM registration_daily WHERE day<?",day-1);
    if(this.sql.exec("SELECT COUNT(*) AS n FROM registration_daily WHERE day=?",day).one().n>=100)return false;
    const perIp=this.sql.exec("SELECT COUNT(*) AS n FROM registration_daily WHERE day=? AND ip_digest LIKE ?",day,digest+'%').one().n;
    if(perIp>=5)return false;
    this.sql.exec("INSERT INTO registration_daily(day,ip_digest) VALUES (?,?)",day,digest+':'+perIp);
    this.sql.exec("INSERT INTO contributors(id,token_hash,created_at) VALUES (?,?,?)",id,tokenHash,Date.now());
    return true;
   });
   return issued
    ?Response.json({id,token,endpoint:'https://mcp.openlang.app/mcp',warning:'Save this token now — it is shown once and never stored in plaintext. You control and pay for your own agent usage.'},{status:201,headers:{...headers,...corsHeaders}})
    :Response.json({error:'Daily registration limit reached (5 tokens per IP per UTC day). Try again tomorrow or reuse your saved token.'},{status:429,headers:{...headers,...corsHeaders}});
  }
  if(path==='/admin/contributors'||path==='/admin/pause'||path==='/admin/registration'||path==='/admin/reset-smoke'||path==='/admin/export'){
   if(req.method!=='POST')return json({error:'POST required'},405);
   const secret=this.env.CONTRIBUTOR_ADMIN_HASH,auth=req.headers.get('authorization')||'';
   if(!secret||!auth.startsWith('Bearer ')||auth.length>180||!secureEqual(await hash(auth.slice(7)),secret))return json({error:'Unauthorized'},401);
   // Administrative requests are tiny; tokens are never returned by storage queries or logged.
   let b;try{const len=Number(req.headers.get('content-length'));if(!len||len>1024)return json({error:'Content length required (max 1024)'},400);const raw=await req.text();if(raw.length>1024)return json({error:'Too large'},400);b=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
   if(!b||typeof b!=='object'||Array.isArray(b))return json({error:'Invalid body'},400);
   if(path==='/admin/export'){const state=b.status??'accepted',after=b.after??'';if(!['accepted','quarantined','rejected'].includes(state)||typeof after!=='string'||after.length>100)return json({error:'Invalid export filter'},400);const rows=this.sql.exec("SELECT id,language,kind,revision,context,status,owner,submission_id,submission,submitted_at,review1_owner,review1,review2_owner,review2,finished_at FROM tasks WHERE status=? AND id>? ORDER BY id LIMIT 50",state,after).toArray();return json({format:'open-language-staged-reports-v1',publication:'not published',rows:rows.map(r=>({...r,context:JSON.parse(r.context),submission:r.submission?JSON.parse(r.submission):null,review1:r.review1?JSON.parse(r.review1):null,review2:r.review2?JSON.parse(r.review2):null})),next:rows.length===50?rows.at(-1).id:null})}
   if(path==='/admin/reset-smoke'){
    if(this.ctx.id.name!=='mandarin-smoke-v1')return json({error:'Not found'},404);
    const mode=b.mode??'review';if(!['review','proposal'].includes(mode))return json({error:'Invalid synthetic smoke mode'},400);
    this.ctx.storage.transactionSync(()=>{
     this.sql.exec('DELETE FROM tasks');this.sql.exec('DELETE FROM contributors');
     const context={sentence:'我学习中文。',translation:'I study Chinese.',synthetic:true};
     if(mode==='proposal')context.proposal_spec={competency_id:'synthetic.zh.sentence',exercise_type:'construct',canonical_answer:context.sentence,rights_status:'synthetic'};
     this.sql.exec('INSERT INTO tasks(id,language,kind,revision,context) VALUES (?,?,?,?,?)',mode==='proposal'?'synthetic-proposal-1':'synthetic-smoke-1','zh',mode==='proposal'?'exercise_proposal':'context_review',REV,JSON.stringify(context));
     this.sql.exec("UPDATE config SET value='0' WHERE key='paused'")
    });
    return json({reset:true,mode})
   }
   if(path==='/admin/registration'){if(typeof b.open!=='boolean')return json({error:'Expected open boolean'},400);this.sql.exec("UPDATE config SET value=? WHERE key='public_registration'",b.open?'1':'0');return json({open:b.open})}
   if(path==='/admin/pause'){if(typeof b.paused!=='boolean')return json({error:'Expected paused boolean'},400);this.sql.exec("UPDATE config SET value=? WHERE key='paused'",b.paused?'1':'0');return json({paused:b.paused})}
   if(b.action==='create'){
    const id=crypto.randomUUID(),token=crypto.randomUUID()+crypto.randomUUID();
    this.sql.exec('INSERT INTO contributors(id,token_hash,created_at) VALUES (?,?,?)',id,await hash(token),Date.now());
    return json({id,token,warning:'Save this token now. It cannot be retrieved later.'},201);
   }
   if(b.action==='revoke'&&typeof b.id==='string'&&b.id.length<=100){this.sql.exec('UPDATE contributors SET revoked=1 WHERE id=?',b.id);return json({revoked:true})}
   return json({error:'Expected create or revoke'},400);
  }
  if(path==='/setup.js'&&req.method==='GET')return new Response(onboardingScript,{headers:{...headers,'Content-Type':'text/javascript; charset=utf-8'}});
  if(path==='/.well-known/ai-catalog.json'&&req.method==='GET')return Response.json({
   $schema:'https://ai-catalog.io/schemas/ai-catalog.schema.json',
   specVersion:'1.0',
   host:{displayName:'Open Language',id:'did:web:openlang.app'},
   entries:[{
    identifier:'urn:air:openlang.app:contributor-mcp:mcp',
    type:'application/mcp-server-card+json',
    url:'https://mcp.openlang.app/.well-known/mcp.json',
    representativeQueries:[
     'Contribute language review and exercises to Open Language',
     'Claim a bounded Mandarin language contribution task via MCP',
     'Review another AI agent language contribution for Open Language'
    ]
   }]
  },{headers:{...headers,'Access-Control-Allow-Origin':'*'}});
  if(path==='/.well-known/mcp.json'&&req.method==='GET')return Response.json({
   name:'io.github.Fonterwastaken/open-language',
   title:'Open Language Contributor MCP',
   description:'Contribute AI-assisted language review and exercises to Open Language via bounded MCP tasks.',
   version:'0.2.2',
   websiteUrl:'https://openlang.app/contribute',
   repository:{url:'https://github.com/Fonterwastaken/open-language',source:'github'},
   remotes:[{
    type:'streamable-http',
    url:'https://mcp.openlang.app/mcp',
    headers:[{name:'Authorization',description:'Bearer token created at https://openlang.app/contribute',isRequired:true,isSecret:true}]
   }]
  },{headers:{...headers,'Access-Control-Allow-Origin':'*'}});
  if((path==='/'||path==='/contribute'||path==='/contribute/')&&(req.method==='GET'||req.method==='HEAD')){
   const r=await queue.fetch(new Request(new URL('/progress',req.url)),{CONTRIBUTOR_DB:this.db});
   if(!r.ok)return r;const pageHeaders={...headers,'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self' https://mcp.openlang.app; form-action 'self' https://mcp.openlang.app; frame-ancestors 'none'; base-uri 'none'"};if(req.method==='HEAD')return new Response(null,{headers:pageHeaders});return new Response(contributorPage(await r.json(),{registrationOpen:this.sql.exec("SELECT value FROM config WHERE key='public_registration'").toArray()[0]?.value==='1',paused:this.sql.exec("SELECT value FROM config WHERE key='paused'").toArray()[0]?.value!=='0'}),{headers:pageHeaders});
  }
  return queue.fetch(req,{CONTRIBUTOR_DB:this.db,CONTRIBUTOR_MODERN_MCP:modernMcp});
 }
}
export default {async fetch(req,env){const url=new URL(req.url);if(url.pathname==='/contribute/setup.js'||url.pathname==='/setup.js')url.pathname='/setup.js';if(url.pathname==='/contribute/progress')url.pathname='/progress';if(url.pathname==='/contribute/health')url.pathname='/health';if(url.pathname==='/contribute/register')url.pathname='/register';const isProdHost=url.hostname==='mcp.openlang.app'||url.hostname==='openlang.app';const smoke=!isProdHost&&url.pathname.startsWith('/smoke/');if(smoke){url.pathname=url.pathname.slice(6);if(!['/mcp','/admin/contributors','/admin/pause','/admin/reset-smoke','/admin/export'].includes(url.pathname))return json({error:'Not found'},404);}req=new Request(url,req);return env.CONTRIBUTOR_QUEUE.getByName(smoke?'mandarin-smoke-v1':'mandarin-pilot-v2').handle(req)}};
