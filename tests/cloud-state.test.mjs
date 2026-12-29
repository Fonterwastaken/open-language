// Two devices, one account: settings, word checks and explanations follow you.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {cloudHandler} from '../apps/server/learner-cloud.mjs';
import {readBackup} from '../dist/packages/learner-experience/src/backup.js';
import {readDeviceState,mergeDeviceState} from '../dist/packages/learner-experience/src/device-state.js';
import {vocabularyUnits} from '../dist/packages/learner-experience/src/vocabulary.js';

// Only the word list matters here, so the test needs no built course.
const pack={units:[{id:'word-a',kind:'lexeme'},{id:'word-b',kind:'lexeme'}]};
const NOW=Date.UTC(2026,11,29,12),ORIGIN='https://learn.test';

function d1(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON');
 const dir=new URL('../migrations/learner-cloud/',import.meta.url);
 for(const f of readdirSync(dir).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL(f,dir),'utf8'));
 const stmt=(q,args=[])=>({bind:(...a)=>stmt(q,a),first:async()=>sqlite.prepare(q).get(...args)??null,all:async()=>({results:sqlite.prepare(q).all(...args)}),run:async()=>sqlite.prepare(q).run(...args)});
 return {prepare:q=>stmt(q),batch:async list=>{for(const s of list)await s.run()}};
}
const handler=cloudHandler({db:d1(),pack,readBackup,deviceState:{read:readDeviceState,merge:mergeDeviceState},clock:()=>NOW});
function device(){
 let cookie='';
 return async(path,data)=>{
  const r=await handler(new Request(ORIGIN+'/api/learner/'+path,{method:data===undefined?'GET':'POST',headers:{...(data===undefined?{}:{'Content-Type':'application/json',Origin:ORIGIN}),...(cookie?{Cookie:cookie}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})}));
  cookie=r.headers.get('Set-Cookie')?.split(';')[0]??cookie;
  return {status:r.status,body:await r.json()};
 };
}

test('the newest settings and everything learned reach the other device',async()=>{
 const phone=device(),laptop=device(),[a,b]=vocabularyUnits(pack);
 assert.equal((await phone('health')).body.stateSync,true);
 const made=await phone('register',{consent:true});
 const accountId=made.body.accountId;
 await phone('state-sync',{accountId,state:{prefs:{at:NOW-5000,value:{minutes:20,practice:'challenge'}},checks:[{unitId:a.id,at:NOW-9000,ok:true}],intro:true,grammar:{shi:'lesson-1'}}});
 assert.equal((await laptop('login',{recoveryKey:made.body.recoveryKey})).status,200);
 // A new device sends its untouched defaults with no date, so the account wins.
 const first=(await laptop('state-sync',{accountId,state:{prefs:{at:0,value:{minutes:10}},checks:[{unitId:b.id,at:NOW-100,ok:false}],intro:false,grammar:{}}})).body.state;
 assert.equal(first.prefs.value.minutes,20);
 assert.equal(first.prefs.value.practice,'challenge');
 assert.deepEqual(first.checks.map(c=>c.unitId),[a.id,b.id]);
 assert.equal(first.intro,true);
 assert.deepEqual(first.grammar,{shi:'lesson-1'});
 // A later change on the laptop reaches the phone.
 await laptop('state-sync',{accountId,state:{...first,prefs:{at:NOW-10,value:{...first.prefs.value,minutes:5}}}});
 const back=(await phone('state-sync',{accountId,state:{checks:[],intro:true,grammar:{}}})).body.state;
 assert.equal(back.prefs.value.minutes,5);
 assert.equal(back.checks.length,2);
});

test('settings sync refuses strangers, other accounts and junk',async()=>{
 const one=device(),nobody=device();
 const {accountId}=(await one('register',{consent:true})).body;
 assert.equal((await nobody('state-sync',{accountId,state:{}})).status,401);
 assert.equal((await one('state-sync',{accountId:'someone-else',state:{}})).status,409);
 const state=(await one('state-sync',{accountId,state:{password:'x',checks:[{unitId:'nope',at:1,ok:true}],prefs:{at:NOW+9e9,value:{}},size:{estimate:-1}}})).body.state;
 assert.deepEqual(state,{checks:[],intro:false,grammar:{}});
});
