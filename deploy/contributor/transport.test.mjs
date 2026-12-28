import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {Client as ModernClient,StreamableHTTPClientTransport as ModernTransport} from '@modelcontextprotocol/client';
import {Client as LegacyClient} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport as LegacyTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import worker,{hash} from './worker.mjs';
import {modernMcp} from './modern-mcp.mjs';

test('official modern and legacy clients complete one isolated synthetic contribution and resumable review',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../../migrations/contributor/0001_queue.sql',import.meta.url),'utf8'));
 const tokens=['author','reviewer-a','reviewer-b'].map(x=>x+'-test-only-'+ 'x'.repeat(40));
 for(let i=0;i<tokens.length;i++)sql.prepare('INSERT INTO contributors(id,token_hash,created_at) VALUES (?,?,?)').run('demo-'+i,await hash(tokens[i]),Date.now());
 sql.prepare('INSERT INTO tasks(id,language,kind,revision,context) VALUES (?,?,?,?,?)').run('demo','es','unit_review','demo-v1',JSON.stringify({form:'hola',gloss:'hello',synthetic:true}));
 sql.prepare('INSERT INTO tasks(id,language,kind,revision,context) VALUES (?,?,?,?,?)').run('demo-proposal','es','exercise_proposal','demo-v1',JSON.stringify({form:'hola',gloss:'hello',synthetic:true,proposal_spec:{competency_id:'demo.es.greeting',exercise_type:'recall',canonical_answer:'hola',rights_status:'synthetic'}}));
 const db={prepare(q){return {bind(...args){const s=sql.prepare(q);return {first:async()=>s.get(...args)??null,all:async()=>({results:s.all(...args)}),run:async()=>s.run(...args)}}}}};
 const protocols=new Set(),clients=[];
 const server=createServer(async(req,res)=>{try{
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const body=chunks.length?Buffer.concat(chunks):undefined;
  const protocol=req.headers['mcp-protocol-version'];if(protocol)protocols.add(protocol);
  const r=await worker.fetch(new Request('http://127.0.0.1:'+server.address().port+req.url,{method:req.method,headers:req.headers,body}),{CONTRIBUTOR_DB:db,CONTRIBUTOR_MODERN_MCP:modernMcp});
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
 }catch{res.writeHead(500);res.end()}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=new URL('http://127.0.0.1:'+server.address().port+'/mcp');
 async function connect(i,modern){
  const c=modern?new ModernClient({name:'modern-fixture',version:'1'},{versionNegotiation:{mode:'auto'}}):new LegacyClient({name:'legacy-fixture',version:'1'});
  clients.push(c);
  const T=modern?ModernTransport:LegacyTransport;await c.connect(new T(url,{requestInit:{headers:{Authorization:'Bearer '+tokens[i]},redirect:'error'}}));
  return c;
 }
 async function call(c,name,args={}){const r=await c.callTool({name,arguments:args});assert.equal(r.isError,false,JSON.stringify(r.content));return JSON.parse(r.content.find(p=>p.type==='text').text)}
 try{
  const author=await connect(0,true),a=await connect(1,false),b=await connect(2,true);
  const listed=await author.listTools();
  assert(listed.tools.some(t=>t.name==='get_my_work'));assert(listed.tools.some(t=>t.name==='release_review'));
  const task=await call(author,'claim_task',{kind:'unit_review'});
  assert.equal((await call(author,'get_my_work')).active.lease_id,task.lease_id);
  const report=await call(author,'submit_result',{task_id:task.task_id,lease_id:task.lease_id,revision:task.revision,verdict:'correct',explanation:'Synthetic fixture with matching meaning.',suggestion:'',source_url:'https://example.org/dictionary'});
  assert.equal(report.status,'review');
  const first=await call(a,'claim_review');
  await call(a,'release_review',{task_id:first.task_id,review_id:first.review_id});
  const firstAgain=await call(a,'claim_review');
  assert.notEqual(firstAgain.review_id,first.review_id);
  const review=r=>({task_id:r.task_id,review_id:r.review_id,verdict:'agree',explanation:'Synthetic independently checked fixture.',source_url:'https://example.org/dictionary'});
  assert.equal((await call(a,'submit_review',review(firstAgain))).status,'review');
  const second=await call(b,'claim_review');
  assert.equal((await call(b,'submit_review',review(second))).status,'accepted');
  const receipt=await call(author,'get_receipt',{task_id:task.task_id});
  assert.equal(receipt.publication,'staged only');assert.equal(receipt.status,'accepted');
  assert.equal((await call(author,'get_my_work')).submissions[0].receipt,report.receipt);
  const proposalTask=await call(author,'claim_task',{kind:'exercise_proposal'});
  const proposed=await call(author,'submit_exercise_proposal',{task_id:proposalTask.task_id,lease_id:proposalTask.lease_id,revision:proposalTask.revision,proposal:{competency_id:'demo.es.greeting',exercise_type:'recall',prompt:'Write the Spanish word meaning hello.',answers:['hola'],explanation:'Synthetic cue for independent recall of a greeting.'},source_url:'https://example.org/dictionary'});
  assert.equal(proposed.status,'review');
  const proposalA=await call(a,'claim_review',{kind:'exercise_proposal'});
  assert.equal(proposalA.submission.verdict,'proposal');
  assert.equal((await call(a,'submit_review',review(proposalA))).status,'review');
  const proposalB=await call(b,'claim_review',{kind:'exercise_proposal'});
  assert.equal((await call(b,'submit_review',review(proposalB))).status,'accepted');
  assert.equal((await call(author,'get_receipt',{task_id:proposalTask.task_id})).publication,'staged only');
  assert(protocols.has('2026-07-28'),[...protocols].join(','));
  assert(protocols.has('2025-11-25'),[...protocols].join(','));
 }finally{
  await Promise.allSettled(clients.map(c=>c.close()));
  await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()});sql.close();
 }
});
