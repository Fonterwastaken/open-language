import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lessonScript,lessons,bareSyllables,toneContrasts,useCharacterOrigins} from '../dist/packages/learner-experience/src/lesson-script.js';
import {replay} from '../dist/packages/learning-runtime/src/index.js';

/* The built pack is only there after build:static. */
let course;
try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{course=null}
const skip=course?false:'course pack not built';
useCharacterOrigins(JSON.parse(await readFile(new URL('../content/mandarin/character-origins.json',import.meta.url),'utf8')).characters);
const NOW=Date.UTC(2026,11,31);
const word=(form,pinyin)=>({form,pinyin,gloss:'',competencyId:form,characters:[]});

test('syllables are compared without their tones',()=>{
  assert.deepEqual(bareSyllables('nǐ hǎo'),['ni','hao']);
  assert.deepEqual(bareSyllables('mā'),['ma']);
  assert.deepEqual(bareSyllables('ma5'),['ma']);
});

test('a same-syllable word in another tone is the contrast; the word itself is not',()=>{
  const ma=word('马','mǎ');
  const others=[word('妈','mā'),word('麻','má'),word('骂','mà'),word('好','hǎo'),word('马','mǎ')];
  const found=toneContrasts(ma,others).map(w=>w.form);
  assert.deepEqual(found,['妈','麻','骂']);
});

test('tone lessons hear one sound in four tones before they are checked',{skip},()=>{
  const tone=lessons(course).filter(l=>/^tone-/u.test(l.id));
  assert.ok(tone.length>=2,'tone lessons exist');
  for(const lesson of tone){
    const script=lessonScript(course,lesson.id,replay(course,[]),false,new Set(),NOW);
    if(!script)continue;
    const at=script.steps.findIndex(s=>s.kind==='tones');
    assert.ok(at>=0,lesson.id);
    assert.ok(script.steps[at].tone>=0&&script.steps[at].tone<=3,lesson.id);
    assert.ok(script.steps.slice(at+1).some(s=>s.kind==='check'),`${lesson.id}: checks follow the tone step`);
  }
});

test('lessons outside the tone units have no tone step',{skip},()=>{
  for(const lesson of lessons(course).filter(l=>!/^tone-/u.test(l.id))){
    const script=lessonScript(course,lesson.id,replay(course,[]),false,new Set(),NOW);
    if(script)assert.equal(script.steps.filter(s=>s.kind==='tones').length,0,lesson.id);
  }
});

test('listening steps offer a same-syllable, other-tone word whenever the course has one',{skip},()=>{
  let asked=0,withContrast=0;
  for(const lesson of lessons(course)){
    const script=lessonScript(course,lesson.id,replay(course,[]),false,new Set(),NOW);
    if(!script)continue;
    script.steps.forEach(step=>{
      if(step.kind!=='listen')return;
      asked++;
      if(step.options.some(o=>o.form!==step.word.form&&o.pinyin!==step.word.pinyin&&bareSyllables(o.pinyin).some(x=>bareSyllables(step.word.pinyin).includes(x))))withContrast++;
    });
  }
  assert.ok(asked>100,String(asked));
  assert.ok(withContrast>0,'at least some listens now ask a tone contrast');
});
