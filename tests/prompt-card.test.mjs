import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {promptCard} from '../dist/packages/learner-experience/src/prompt-card.js';

test('a task is one short question with its situation underneath',()=>{
  assert.deepEqual(promptCard('You greet a person you have just met with an ordinary hello.\nRecall the taught Mandarin word or expression for: hello. Write in Hanzi.'),
    {ask:'How do you say “hello”?',note:'You greet a person you have just met with an ordinary hello.'});
  assert.deepEqual(promptCard('Complete: 喝___ (drink water).'),{ask:'喝___',note:'drink water.'});
  assert.deepEqual(promptCard('我___喝水。\nTarget meaning: to want'),{ask:'我___喝水。',note:'Missing: “to want”.'});
  assert.deepEqual(promptCard('A friend is choosing a drink. Write: “You want to drink tea.”'),{ask:'How do you say “You want to drink tea”?',note:'A friend is choosing a drink.'});
  assert.deepEqual(promptCard('I am at home. Write in Hanzi using A X B.',true),{ask:'How do you say “I am at home”?',note:''});
  assert.deepEqual(promptCard('Ask where the doctor is.',true),{ask:'Ask where the doctor is.',note:''});
});

/* The built pack is only there after build:static. */
test('no course task still reads like an instruction to a machine',async t=>{
  let course;
  try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{return t.skip('course pack not built')}
  const awkward=course.exercises.map(e=>promptCard(e.prompt,e.type==='construct')).filter(c=>/Recall the|Write in Hanzi|Type Hanzi|taught|vocabulary target|Target word/u.test(c.ask+' '+c.note));
  assert.deepEqual(awkward.slice(0,5),[]);
});
