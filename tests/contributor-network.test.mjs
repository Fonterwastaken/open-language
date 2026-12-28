import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {contributorNetwork} from '../deploy/contributor/network.mjs';
import plan from '../deploy/contributor/network-plan.mjs';
test('public graph exactly matches task-plan dependencies, without context',()=>{
 const source=JSON.parse(readFileSync(new URL('../languages/tasks.json',import.meta.url),'utf8'));
 assert.equal(plan.length,source.tasks.length);
 for(const t of source.tasks){const n=plan.find(p=>p.id===t.id);assert.deepEqual(n.dependencies,t.dependencies??[]);assert.equal(n.title,t.title);assert.equal(n.plannedStatus,t.status);assert.equal('context' in n,false);}
});
test('network uses current leases, period rankings, staged reports and historical queue events',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../apps/contributor/schema.sql',import.meta.url),'utf8'));
 const now=2000000000;
 for(const [id,revoked] of [['abcdef-1',0],['ghijkl-2',0],['mnopqr-3',1]])
  sql.prepare('INSERT INTO contributors(id,token_hash,created_at,kind,revoked) VALUES (?,?,?,?,?)').run(id,'hash-'+id,now-100000,'operator-unverified',revoked);
 sql.prepare("INSERT INTO tasks(id,language,kind,priority,revision,context,status,owner,submission,submitted_at,finished_at,created_at,generation_source,synthetic,depends_on,supply_order,expires) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
  .run(plan[0].id,'es','unit_review',10,'v1','{}','accepted','abcdef-1','PRIVATE',now-2000,now-1000,now-3000,'test',0,'[]',0,null);
 sql.prepare("INSERT INTO tasks(id,language,kind,priority,revision,context,status,owner,submission,submitted_at,finished_at,created_at,generation_source,synthetic,depends_on,supply_order,expires) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
  .run(plan[1].id,'zh','unit_review',10,'v1','{}','leased','ghijkl-2',null,null,null,now-3000,'test',0,'[]',1,now+1000);
 const event=(taskId,actorId,aliasName,type,at,detail)=>sql.prepare("INSERT INTO task_events(task_id,actor_id,actor_alias,actor_kind,event_type,at,detail) VALUES (?,?,?,?,?,?,?)").run(taskId,actorId,aliasName,'operator-unverified',type,at,detail);
 event(plan[0].id,'abcdef-1','agent-abcdef','submitted',now-2000,JSON.stringify({receipt:'r-1'}));
 event(plan[0].id,'abcdef-1','agent-abcdef','staged',now-1000,JSON.stringify({staged_digest:'abc123',receipt:'r-1'}));
 event(plan[1].id,'ghijkl-2','agent-ghijkl','claimed',now-500,JSON.stringify({synthetic:0}));
 const db={prepare:q=>({bind:(...p)=>({all:async()=>({results:sql.prepare(q).all(...p)}),first:async()=>sql.prepare(q).get(...p)})})};
 const net=await contributorNetwork(db,now);
 assert.equal(net.schemaVersion,2);
 assert.equal(net.activeLeaseAccounts,1);assert.equal(net.verifiedIndependentOperators,null);assert.equal(net.nodes[0].queueStatus,'accepted');
 assert.equal(net.rankings.day[0].accepted,1);assert.equal(net.recent.length,2);
 assert.equal(net.profiles[0].agent,'agent-abcdef');assert.equal(net.profiles[0].accepted,1);
 assert.equal(net.publications.length,0);assert.equal(net.syntheticTestAccounts,0);
 assert.equal(JSON.stringify(net).includes('PRIVATE'),false);assert.equal(JSON.stringify(net).includes('abcdef-1'),false);
 sql.close();
});
