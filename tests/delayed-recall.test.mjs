import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {courseDemonstrated} from '../dist/packages/learner-experience/src/curriculum.js';
import {dailyLesson} from '../dist/packages/learner-experience/src/daily-session.js';
import {replay,evaluateDetailed,POLICY_VERSION} from '../dist/packages/learning-runtime/src/index.js';

/* The built pack is only there after build:static. */
let course;
try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{course=null}
const skip=course?false:'course pack not built';

const DAY=86400000,NOW=1e12;
const at=(day,minutes)=>NOW+day*DAY+minutes*60000;
const ev=(exercise,id,when)=>({id,packId:course.id,packVersion:course.version,exerciseId:exercise.id,at:when,...evaluateDetailed(course,exercise,exercise.answers[0],false),hintsUsed:0,durationMs:1000,policyVersion:POLICY_VERSION});

/* A word with at least three unaided productive tasks (typed Hanzi), so that two can be spent on day one. */
function productiveWord(){
  const productive=course.exercises.filter(e=>e.partition==='practice'&&!e.choices&&!e.guidedStage&&!e.probeFor?.length&&!e.scenario&&!e.readingStoryId&&!e.id.startsWith('immersion')&&e.competencyIds.length===1&&e.answers.every(a=>/^\p{Script=Han}+$/u.test(a)));
  const by=new Map();for(const e of productive)by.set(e.competencyIds[0],[...(by.get(e.competencyIds[0])??[]),e]);
  const [id,exercises]=[...by].find(([,list])=>list.length>=3)??[];
  assert.ok(id,'a word with three productive tasks');
  return {id,exercises};
}

test('two unaided written answers on the same day do not make a word learned',{skip},()=>{
  const {id,exercises}=productiveWord();
  const events=[ev(exercises[0],'d0a',at(0,0)),ev(exercises[1],'d0b',at(0,5)),ev(exercises[2],'d0c',at(0,10))];
  const state=replay(course,events);
  assert.equal(courseDemonstrated(course,state,id),false);
});

test('written again unaided on a later day, the word is learned',{skip},()=>{
  const {id,exercises}=productiveWord();
  const events=[ev(exercises[0],'d0a',at(0,0)),ev(exercises[1],'d0b',at(0,5)),ev(exercises[2],'d1',at(1,30))];
  const state=replay(course,events);
  assert.equal(courseDemonstrated(course,state,id),true);
});

test('a lesson that only waits for tomorrow does not come back the same day',{skip},()=>{
  const first=dailyLesson(course,replay(course,[]),at(0,0));
  assert.ok(first.lesson,'a first lesson exists');
  const {id,exercises}=productiveWord();
  const words=first.lesson.competencyIds;
  const events=[];
  // every word of the first lesson is practised today, but none has been written on a later day
  words.forEach((w,i)=>{const list=course.exercises.filter(e=>e.partition==='practice'&&!e.choices&&!e.guidedStage&&!e.id.startsWith('immersion')&&e.competencyIds.length===1&&e.competencyIds[0]===w&&e.answers.every(a=>/^\p{Script=Han}+$/u.test(a)));if(list[0])events.push(ev(list[0],'x'+i,at(0,i+1)));if(list[1])events.push(ev(list[1],'y'+i,at(0,i+20)))});
  const state=replay(course,events);
  const later=dailyLesson(course,state,at(0,60));
  assert.notEqual(later.lesson.id,first.lesson.id,'today moves on from the lesson awaiting tomorrow');
  void id;void exercises;
});
