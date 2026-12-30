import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {nextRepair} from '../dist/packages/learner-experience/src/repair-loop.js';
import {replay,rankCandidates,evaluateDetailed,POLICY_VERSION} from '../dist/packages/learning-runtime/src/index.js';

/* The built pack is only there after build:static. */
let course;
try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{course=null}
const skip=course?false:'course pack not built';

const DAY=86400000,NOW=1e12;
const at=(day,minutes)=>NOW+day*DAY+minutes*60000;
const ev=(exercise,id,when,answer=exercise.answers[0])=>({id,packId:course.id,packVersion:course.version,exerciseId:exercise.id,at:when,...evaluateDetailed(course,exercise,answer,false),hintsUsed:0,durationMs:1000,policyVersion:POLICY_VERSION});

/* Two typed Hanzi tasks for one word, so that a miss on one has a different-wording retry. */
function typedWord(){
  const typed=course.exercises.filter(e=>e.partition==='practice'&&!e.choices&&!e.guidedStage&&!e.probeFor?.length&&!e.scenario&&!e.readingStoryId&&!e.id.startsWith('immersion')&&e.type!=='recognize'&&e.competencyIds.length===1&&e.answers.every(a=>/^\p{Script=Han}+$/u.test(a)));
  const by=new Map();for(const e of typed)by.set(e.competencyIds[0],[...(by.get(e.competencyIds[0])??[]),e]);
  const [id,exercises]=[...by].find(([,list])=>list.length>=2)??[];
  assert.ok(id,'a word with two typed tasks');
  return {id,exercises};
}

test('after a miss, the same word is not asked again straight away',{skip},()=>{
  const {id,exercises}=typedWord();
  const [missed]=exercises;
  const events=[ev(missed,'miss',at(0,0),'wrong')];
  const state=replay(course,events);
  const candidates=rankCandidates(course,state,at(0,1),[missed.id]);
  const choice=nextRepair(course,state,candidates,[missed.id],events);
  assert.ok(!choice||choice.skillId!==id||choice.kind!=='retry','the next item is not a same-word retry');
});
