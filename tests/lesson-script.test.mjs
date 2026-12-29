import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lessonScript,lessonTaken,lessons} from '../dist/packages/learner-experience/src/lesson-script.js';
import {scenes} from '../dist/packages/learner-experience/src/lesson-content.js';
import {replay} from '../dist/packages/learning-runtime/src/index.js';

/* The built pack is only there after build:static. */
let course;
try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{course=null}
const skip=course?false:'course pack not built';

test('every scene offers three different replies',()=>{
  for(const scene of Object.values(scenes))for(const turn of scene.turns)assert.equal(new Set(turn.replies).size,3,turn.what);
});

test('the first lesson introduces the language, then works each word in different ways',{skip},()=>{
  const script=lessonScript(course,'first-greeting',replay(course,[]),true);
  const kinds=script.steps.map(s=>s.kind);
  assert.deepEqual(kinds.slice(0,4),['sounds','ear','writing','meet']);
  assert.equal(kinds.at(-1),'story');
  for(const kind of ['say','trace','listen','match','read','scene','write'])assert.ok(kinds.includes(kind),kind);
  const asked=script.steps.filter(s=>s.word).map(s=>s.kind+':'+s.word.form);
  assert.equal(new Set(asked).size,asked.length,'no word is asked the same way twice');
  for(const word of script.words){
    const mine=script.steps.filter(s=>s.word===word);
    assert.equal(mine[0].kind,'meet',word.form);
    assert.ok(word.characters.length,word.form);
  }
});

test('a lesson counts as gone through once each word has been answered',{skip},()=>{
  const state=replay(course,[]),lesson=lessons(course)[0];
  assert.equal(lessonTaken(state,lesson.competencyIds),false);
  const tried=Object.fromEntries(lesson.competencyIds.map(id=>[id,{...state[id],attempts:1}]));
  assert.equal(lessonTaken(tried,lesson.competencyIds),true);
});

test('every lesson that can be staged meets each word before asking for it',{skip},()=>{
  const state=replay(course,[]);let staged=0;
  for(const lesson of lessons(course)){
    const script=lessonScript(course,lesson.id,state,false);if(!script)continue;staged++;
    const met=new Set();
    for(const step of script.steps){
      if(step.kind==='meet')met.add(step.word.form);
      else if(step.word&&!step.review)assert.ok(met.has(step.word.form),`${lesson.id}: ${step.kind} ${step.word.form}`);
    }
    for(const step of script.steps)if(step.tiles&&step.word)for(const c of step.word.form)assert.ok(step.tiles.includes(c),`${lesson.id}: no tile ${c}`);
  }
  assert.ok(staged>10,String(staged));
});

test('a later lesson opens with old words, one of them written from its meaning',{skip},()=>{
  const state=replay(course,[]),[first,second]=['first-greeting','polite-replies'].map(id=>lessons(course).find(l=>l.id===id));
  const after={...state};for(const id of first.competencyIds)after[id]={...state[id],attempts:1};
  const opening=lessonScript(course,second.id,after,false).steps.filter(s=>s.review);
  assert.deepEqual(opening.map(s=>s.kind),['read','write','read']);
});
