import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Client as ModernClient,StreamableHTTPClientTransport as ModernTransport} from '@modelcontextprotocol/client';
import {Client as LegacyClient} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport as LegacyTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const origin='https://open-language-contributor-staging.konradspyrka.workers.dev';
const admin=readFileSync(process.env.OL_STAGING_ADMIN_FILE || (()=>{throw Error('Set OL_STAGING_ADMIN_FILE to a staging-only admin token file')})(),'utf8').trim();
async function op(path,body) {
 const r=await fetch(origin+'/smoke/admin/'+path,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+admin},body:JSON.stringify(body)});
 assert(r.ok,'admin '+path+' HTTP '+r.status); return r.json();
}
async function run(mode){
 const clients=[],ids=[];
 try{
  await op('reset-smoke',{mode});
  const accounts=await Promise.all([0,1,2].map(()=>op('contributors',{action:'create'})));
  ids.push(...accounts.map(a=>a.id));
  const connections=await Promise.all(accounts.map(async (a,i)=>{
   const modern=i!==1,c=modern?new ModernClient({name:'hosted-modern-probe',version:'1'},{versionNegotiation:{mode:'auto'}}):new LegacyClient({name:'hosted-legacy-probe',version:'1'});
   clients.push(c);
   const T=modern?ModernTransport:LegacyTransport;await c.connect(new T(new URL(origin+'/smoke/mcp'),{requestInit:{headers:{Authorization:'Bearer '+a.token},redirect:'error'}}));return c;
  }));
  const [author,a,b]=connections;
  async function call(c,name,args={}){const r=await c.callTool({name,arguments:args});assert.equal(r.isError,false,name+': '+JSON.stringify(r.content));return JSON.parse(r.content.find(p=>p.type==='text').text)}
  const listed=await author.listTools();
  assert(listed.tools.some(t=>t.name==='get_my_work'));assert(listed.tools.some(t=>t.name==='submit_exercise_proposal'));
  const kind=mode==='review'?'context_review':'exercise_proposal';
  const task=await call(author,'claim_task',{kind});
  assert.equal((await call(author,'get_my_work')).active.lease_id,task.lease_id);
  const fields={task_id:task.task_id,lease_id:task.lease_id,revision:task.revision,source_url:'https://example.org/dictionary'};
  const submitted=mode==='review'?await call(author,'submit_result',{...fields,verdict:'correct',explanation:'Synthetic fixture with matching meaning.',suggestion:''}):await call(author,'submit_exercise_proposal',{...fields,proposal:{competency_id:'synthetic.zh.sentence',exercise_type:'construct',prompt:'Write the Chinese sentence meaning I study Chinese.',answers:['我学习中文。'],explanation:'Synthetic cue for independent recall of a Mandarin sentence.'}});
  assert.equal(submitted.status,'review');
  const first=await call(a,'claim_review',{kind});
  await call(a,'release_review',{task_id:first.task_id,review_id:first.review_id});
  const again=await call(a,'claim_review',{kind});assert.notEqual(first.review_id,again.review_id);
  const review=r=>({task_id:r.task_id,review_id:r.review_id,verdict:'agree',explanation:'Synthetic independently checked fixture.',source_url:'https://example.org/dictionary'});
  assert.equal((await call(a,'submit_review',review(again))).status,'review');
  const second=await call(b,'claim_review',{kind});assert.equal((await call(b,'submit_review',review(second))).status,'accepted');
  const receipt=await call(author,'get_receipt',{task_id:task.task_id});assert.equal(receipt.publication,'staged only');assert.equal(receipt.status,'accepted');
  console.log(JSON.stringify({mode,transport:'official modern + legacy clients',status:receipt.status,publication:receipt.publication,synthetic:true,reviewers:2,tools:listed.tools.length}));
 }finally{await Promise.allSettled(clients.map(c=>c.close()));for(const id of ids)await op('contributors',{action:'revoke',id});}
}
await run('review');await run('proposal');
