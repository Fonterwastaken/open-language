import test from 'node:test';
import assert from 'node:assert/strict';
import {DAY_MS,meaningVariants,matchesMeaning,readChecks,wordStates,understoodCount,dueWords,dueAtWord,sizeSample,estimateSize,mergeChecks} from '../dist/packages/learner-experience/src/vocabulary.js';

const unit=(id,form,gloss,kind='lexeme')=>({id,form,gloss,kind});
const pack={units:[unit('i','我','I / me'),unit('drink','喝','to drink'),unit('youp','你们','you (plural)'),unit('he','他','he'),unit('long','长','long'),unit('grow','长','to grow'),unit('pattern','A 是 B','A is B','construction')],competencies:[],learningContent:{curriculum:[]}};

test('each sense of a gloss counts, with or without its note',()=>{
 assert.deepEqual(meaningVariants('I / me'),['i','me']);
 assert.ok(meaningVariants('you (plural)').includes('you'));
 assert.ok(meaningVariants('you (plural)').includes('you plural'));
 assert.ok(matchesMeaning(pack,pack.units[1],'  To Drink '));
 assert.ok(matchesMeaning(pack,pack.units[1],'drink'));
 assert.ok(!matchesMeaning(pack,pack.units[1],'eat'));
 assert.ok(!matchesMeaning(pack,pack.units[1],''));
});

test('a written form with two senses accepts either',()=>{
 assert.ok(matchesMeaning(pack,pack.units[4],'grow'));
});

test('a missed word leaves the count and comes back soon',()=>{
 const checks=[{unitId:'i',at:0,ok:true},{unitId:'he',at:0,ok:true},{unitId:'i',at:2*DAY_MS,ok:false}];
 const states=wordStates(checks);
 assert.equal(understoodCount(states),1);
 assert.equal(dueAtWord(states.get('i')),2*DAY_MS+600_000);
});

test('repeating within a day does not lengthen the interval',()=>{
 assert.equal(wordStates([{unitId:'i',at:0,ok:true},{unitId:'i',at:1000,ok:true}]).get('i').streak,1);
 assert.equal(wordStates([{unitId:'i',at:0,ok:true},{unitId:'i',at:DAY_MS,ok:true}]).get('i').streak,2);
});

test('due words are missed first, then overdue, then never checked',()=>{
 const states=wordStates([{unitId:'i',at:0,ok:true},{unitId:'he',at:0,ok:false}]);
 const due=dueWords(pack.units.slice(0,4),states,10*DAY_MS).map(u=>u.id);
 assert.deepEqual(due,['he','i','drink','youp']);
});

test('stored checks are validated before use',()=>{
 const raw=[{unitId:'i',at:5,ok:true},{unitId:'pattern',at:5,ok:true},{unitId:'gone',at:5,ok:true},{unitId:'he',at:-1,ok:true},{unitId:'he',at:5,ok:'yes'},null];
 assert.deepEqual(readChecks(raw,pack,100),[{unitId:'i',at:5,ok:true}]);
 assert.deepEqual(readChecks({},pack),[]);
});

test('a restored backup adds answers once and keeps a correction',()=>{
 const here=[{unitId:'i',at:5,ok:true,self:true}],backup=[{unitId:'i',at:5,ok:false},{unitId:'he',at:2,ok:true}];
 assert.deepEqual(mergeChecks(here,backup),[{unitId:'he',at:2,ok:true},{unitId:'i',at:5,ok:true,self:true}]);
});

test('the size estimate scales each band by its share of right answers',()=>{
 const sample=sizeSample(pack,()=>0,2,2);
 assert.equal(sample.reduce((n,b)=>n+b.size,0),6);
 const all=new Set(sample.flatMap(b=>b.units.map(u=>u.id)));
 assert.equal(estimateSize(sample,all,1).correct,4);
 assert.equal(estimateSize(sample,new Set(),1).estimate,0);
});
