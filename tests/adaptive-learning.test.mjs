import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {scaffoldFor,FADE_RUN} from '../dist/packages/learner-experience/src/scaffold-ladder.js';
import {lessonScript,lessons} from '../dist/packages/learner-experience/src/lesson-script.js';
import {replay} from '../dist/packages/learning-runtime/src/index.js';

/* The built pack is only there after build:static. */
let course;
try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{course=null}
const skip=course?false:'course pack not built';
const NOW=Date.UTC(2026,11,31);
const solid={correct:true,independent:true};
const missed={correct:false,independent:true};
const assisted={correct:true,independent:false};

test('tiles fade only after a run of right answers typed without help',()=>{
  assert.equal(FADE_RUN,5);
  assert.equal(scaffoldFor([]),'tiles','no answers yet');
  assert.equal(scaffoldFor(Array(4).fill(solid)),'tiles','four is not a run');
  assert.equal(scaffoldFor(Array(5).fill(solid)),'typed','five is');
});

test('one miss or one assisted answer in the run brings the tiles back',()=>{
  assert.equal(scaffoldFor([solid,solid,missed,solid,solid]),'tiles');
  assert.equal(scaffoldFor([assisted,solid,solid,solid,solid]),'tiles');
  assert.equal(scaffoldFor([solid,solid,solid,solid,solid,missed]),'typed','a miss older than the run does not count');
});

test('a single response never moves the scaffold forward',()=>{
  assert.equal(scaffoldFor([solid]),'tiles');
});

test('a brief lesson is shorter and keeps its meetings and checks',{skip},()=>{
  const lesson=lessons(course).find(l=>{const full=lessonScript(course,l.id,replay(course,[]),false,new Set(),NOW);return full&&full.steps.filter(s=>s.kind==='check').length>3});
  assert.ok(lesson,'a lesson with more than three checks exists');
  const full=lessonScript(course,lesson.id,replay(course,[]),false,new Set(),NOW,false,false);
  const brief=lessonScript(course,lesson.id,replay(course,[]),false,new Set(),NOW,false,true);
  assert.ok(brief.steps.length<full.steps.length,`${brief.steps.length} < ${full.steps.length}`);
  assert.equal(brief.steps.filter(s=>s.kind==='check').length,3);
  assert.equal(brief.steps.filter(s=>s.kind==='scene'||s.kind==='context').length,0);
  assert.equal(brief.steps.filter(s=>s.kind==='meet').length,full.steps.filter(s=>s.kind==='meet').length,'the new words are still met');
});
