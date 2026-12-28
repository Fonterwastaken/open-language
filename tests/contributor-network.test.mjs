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
 sql.exec("CREATE TABLE contributors(id TEXT,revoked INTEGER); CREATE TABLE tasks(id TEXT,owner TEXT,status TEXT,language TEXT,kind TEXT,submission TEXT,submitted_at INTEGER,finished_at INTEGER,expires INTEGER,review1_owner TEXT,review1 TEXT,review1_expires INTEGER,review2_owner TEXT,review2 TEXT,review2_expires INTEGER);");
 const now=2000000000;
 sql.exec("INSERT INTO contributors VALUES ('abcdef-1',0),('ghijkl-2',0),('mnopqr-3',1)");
 sql.prepare("INSERT INTO tasks(id,owner,status,language,kind,submission,submitted_at,finished_at) VALUES (?,?,?,?,?,?,?,?)").run(plan[0].id,'abcdef-1','accepted','es','unit_review','PRIVATE',now-2000,now-1000);
 sql.prepare("INSERT INTO tasks(id,owner,status,language,kind,expires) VALUES (?,?,?,?,?,?)").run(plan[1].id,'ghijkl-2','leased','zh','unit_review',now+1000);
 const db={prepare:q=>({bind:(...p)=>({all:async()=>({results:sql.prepare(q).all(...p)}),first:async()=>sql.prepare(q).get(...p)})})};
 const net=await contributorNetwork(db,now);
 assert.equal(net.activeLeaseAccounts,1);assert.equal(net.verifiedIndependentOperators,null);assert.equal(net.nodes[0].queueStatus,'accepted');
 assert.equal(net.rankings.day[0].accepted,1);assert.equal(net.recent.length,2);assert.equal(JSON.stringify(net).includes('PRIVATE'),false);assert.equal(JSON.stringify(net).includes('abcdef-1'),false);
 sql.close();
});
