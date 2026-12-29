import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dailyLesson,nextFoundation,foundationSkills,warmUp} from '../dist/packages/learner-experience/src/daily-session.js';
import {replay} from '../dist/packages/learning-runtime/src/index.js';

/* The built pack is only there after build:static. */
let course;
try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{course=null}
const skip=course?false:'course pack not built';

test('a new learner starts with words, and sound basics wait to ride along',{skip},()=>{
  const state=replay(course,[]);
  assert.equal(dailyLesson(course,state).lesson.id,'first-greeting');
  const basics=nextFoundation(course,state).lesson;
  assert.notEqual(basics.id,'first-greeting');
  assert.ok(basics.competencyIds.every(id=>foundationSkills(course).has(id)));
});

test('a lesson of characters alone is not what a session is built around',{skip},()=>{
  const unit=new Map(course.competencies.map(c=>[c.id,c.unitId])),kind=new Map(course.units.map(u=>[u.id,u.kind]));
  const basics=foundationSkills(course);
  const lessons=course.learningContent.curriculum.flatMap(m=>m.lessons).filter(l=>l.competencyIds.every(c=>kind.get(unit.get(c))==='grapheme'));
  assert.ok(lessons.length>0);
  assert.ok(lessons.flatMap(l=>l.competencyIds).some(c=>basics.has(c)));
});

test('nothing is warmed up before anything was learned',{skip},()=>{
  assert.equal(warmUp(course,replay(course,[]),[],[],Date.now()),undefined);
});

test('each explanation is offered once, where it first turns up',async()=>{
  const {grammarNotes,pickNote}=await import('../dist/packages/learner-experience/src/grammar-notes.js');
  const forms=grammarNotes.flatMap(n=>n.forms);
  assert.equal(new Set(forms).size,forms.length);
  assert.equal(pickNote(['你','吗'],{},'a').id,'ma');
  assert.equal(pickNote(['吗'],{ma:'a'},'a').id,'ma');
  assert.equal(pickNote(['吗'],{ma:'a'},'b'),undefined);
});
