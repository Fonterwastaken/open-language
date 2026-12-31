import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lessonScript,lessonTaken,lessons,dueForReview,REVIEW_MOST,REVIEW_LEAST,useCharacterOrigins} from '../dist/packages/learner-experience/src/lesson-script.js';
import {promptCard} from '../dist/packages/learner-experience/src/prompt-card.js';
import {scenes} from '../dist/packages/learner-experience/src/lesson-content.js';
import {replay,evaluateDetailed,POLICY_VERSION} from '../dist/packages/learning-runtime/src/index.js';

/* The built pack is only there after build:static. */
let course;
try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{course=null}
const skip=course?false:'course pack not built';
/* the app loads the origin data at start; the lessons depend on it, so the test does too */
useCharacterOrigins(JSON.parse(await readFile(new URL('../content/mandarin/character-origins.json',import.meta.url),'utf8')).characters);

test('every scene offers three different replies',()=>{
  for(const scene of Object.values(scenes))for(const turn of scene.turns)assert.equal(new Set(turn.replies).size,3,turn.what);
});

test('the first lesson introduces the language, then works each word in different ways',{skip},()=>{
  const script=lessonScript(course,'first-greeting',replay(course,[]),true);
  const kinds=script.steps.map(s=>s.kind);
  assert.deepEqual(kinds.slice(0,4),['sounds','ear','writing','meet']);
  assert.ok(!kinds.includes('story'),'readings are not part of a lesson');
  for(const kind of ['origin','dictation','listen','scene','write'])assert.ok(kinds.includes(kind),kind);
  /* the pairing step and the second meaning check were dropped: writing from memory covers them */
  assert.ok(!kinds.includes('match'),'no pairing step');
  assert.ok(!kinds.includes('read'),'no meaning check for a word already written in this lesson');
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

const [greeting,polite]=['first-greeting','polite-replies'].map(id=>course?lessons(course).find(l=>l.id===id):undefined);
/** A state where these words were answered once, with a memory last refreshed at `at`. */
const after=(ids,at)=>{
  const state=replay(course,[]);
  return {...state,...Object.fromEntries(ids.map(id=>[id,{...state[id],attempts:1,lastAt:at,knowledge:{recognition:{attempts:1,correct:1,distinct:[],lastExposure:at,delayedDays:0,latestCorrect:true,memory:{halfLifeDays:1,lastReviewAt:at,reviews:1,recallAfterReview:1}}}}]))};
};
const DAY=86400000,NOW=1e12;

test('words that are fading come back in the next lesson, written from meaning',{skip},()=>{
  const state=after(greeting.competencyIds,NOW-3*DAY);
  assert.equal(dueForReview(course,state,[],NOW).length,greeting.competencyIds.length);
  const opening=lessonScript(course,polite.id,state,false,new Set(),NOW).steps.filter(s=>s.review);
  /* words not yet written from memory are asked for in writing, not only recognised */
  assert.deepEqual(opening.map(s=>s.kind),['write','write','write']);
  /* what is shown is what gets recorded: a task that asks from the meaning */
  assert.match(promptCard(opening[1].exercise.prompt).ask,/^How do you say/);
});

test('what a lesson records makes its words due later, not straight away',{skip},()=>{
  const reads=lessonScript(course,greeting.id,replay(course,[]),true).steps.filter(s=>s.kind==='write'&&!s.review);
  const state=replay(course,reads.map((step,i)=>({id:'e'+i,packId:course.id,packVersion:course.version,exerciseId:step.exercise.id,at:NOW+i,...evaluateDetailed(course,step.exercise,step.exercise.answers[0],true),hintsUsed:0,durationMs:1000,policyVersion:POLICY_VERSION})));
  assert.equal(dueForReview(course,state,[],NOW+60000).length,0);
  assert.equal(dueForReview(course,state,[],NOW+3*DAY).length,reads.length);
});

test('with nothing fading there is only a short warm-up, and a long absence is capped',{skip},()=>{
  const fresh=after(greeting.competencyIds,NOW);
  assert.equal(dueForReview(course,fresh,[],NOW).length,0);
  assert.equal(lessonScript(course,polite.id,fresh,false,new Set(),NOW).steps.filter(s=>s.review).length,3);
  const many=lessons(course).slice(0,60).flatMap(l=>l.competencyIds).filter(id=>!polite.competencyIds.includes(id));
  const away=lessonScript(course,polite.id,after(many,NOW-30*DAY),false,new Set(),NOW).steps.filter(s=>s.review);
  /* a lesson that brings new words keeps its review short; the longer cap is for a lesson without new words */
  assert.equal(away.length,lessonScript(course,polite.id,after(many,NOW-30*DAY),false,new Set(),NOW).words.length?REVIEW_LEAST:REVIEW_MOST);
});

test('a grammar lesson whose question is in English still stages from its sentences',{skip},()=>{
  /* "Which item…?" is a question to say, not an instruction: the lesson must not fall back to the old flow */
  const script=lessonScript(course,'expanded-pattern-which',replay(course,[]),false);
  assert.ok(script,'the which-pattern lesson is staged');
  const pattern=script.steps.find(s=>s.kind==='pattern');
  assert.ok(pattern,'it shows the pattern');
  assert.ok(pattern.examples.length>=2,'with at least two sentences');
});

test('no character is drawn: each new word is explained by its origin, never traced',{skip},()=>{
  let explained=0;
  for(const lesson of lessons(course)){
    const script=lessonScript(course,lesson.id,replay(course,[]),false);if(!script)continue;
    for(const step of script.steps){
      assert.ok(step.kind!=='trace'&&step.kind!=='hand',lesson.id+': a drawing step');
      if(step.kind==='origin'){
        explained++;
        assert.ok(step.word.characters.length,lesson.id+': '+step.word.form);
        for(const c of step.word.characters)if(c.look)assert.ok(c.look.hint&&c.look.type,c.char);
      }
    }
  }
  assert.ok(explained>10,String(explained));
});

test('a new word is not heard straight after it is met, and a review stays short beside new words',{skip},()=>{
  for(const lesson of lessons(course)){
    const script=lessonScript(course,lesson.id,replay(course,[]),false);if(!script)continue;
    script.steps.forEach((step,i)=>{
      if(step.kind==='listen')assert.notEqual(script.steps[i-1]?.word?.form,step.word.form,`${lesson.id}: ${step.word.form}`);
    });
    if(script.words.length)assert.ok(script.steps.filter(s=>s.review).length<=REVIEW_LEAST,lesson.id);
  }
});
