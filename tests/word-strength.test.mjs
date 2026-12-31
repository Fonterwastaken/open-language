import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {strengthOf,strengthView,STRENGTH_LEVELS} from '../dist/packages/learner-experience/src/word-strength.js';

/* The built pack is only there after build:static. */
let course;
try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{course=null}
const skip=course?false:'course pack not built';

const NOW=Date.UTC(2026,11,31);
const DAY=86400000;

test('the five levels are named once each, in order',()=>{
  assert.deepEqual(STRENGTH_LEVELS.map(l=>l.level),[0,1,2,3,4]);
});

test('a word with no attempt is not met; one attempt is met, never learned',{skip},()=>{
  const id=course.competencies[0].id;
  assert.equal(strengthOf(course,{},id,NOW),0);
  /* one attempt, however good, has no later day behind it: it cannot be learned */
  const once={[id]:{attempts:1,lastAt:NOW,knowledge:{}}};
  assert.equal(strengthOf(course,once,id,NOW),1);
});

test('the course view counts every competency once, chapter by chapter',{skip},()=>{
  const view=strengthView(course,{},NOW);
  const ids=new Set(course.learningContent.curriculum.flatMap(m=>m.lessons.flatMap(l=>l.competencyIds)));
  assert.equal(view.total,ids.size);
  assert.equal(view.chapters.length,course.learningContent.curriculum.length);
  assert.equal(view.learned,0);
  assert.equal(view.counts[0],view.total);
});

test('an empty record shows nothing learned and no durable word',{skip},()=>{
  const view=strengthView(course,{},NOW);
  assert.equal(view.learned,0);
  assert.equal(view.durable,0);
});
