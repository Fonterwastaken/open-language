import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathTexts,pathTokens,readingPath,nextText} from '../dist/packages/learner-experience/src/path-reading.js';

const unit=(id,form)=>({id,kind:'lexeme',form,gloss:id});
const pack={targetLanguage:'zh-Hans',script:'Hans',normalization:{caseFold:false},units:[unit('hello','你好'),unit('thanks','谢谢'),unit('bye','再见')]};

test('a text opens when at most one word is new',()=>{
  const state=known=>readingPath(pack,new Set(known),new Set())[0];
  assert.equal(state([]).state,'locked');
  assert.deepEqual(state([]).missing,['你好','谢谢','再见']);
  assert.equal(state(['hello','thanks']).state,'ready');
  assert.equal(readingPath(pack,new Set(),new Set(['path-01']))[0].state,'read');
  assert.equal(nextText(readingPath(pack,new Set(['hello','thanks']),new Set())).text.id,'path-01');
});

test('names are kept whole and never counted as new words',()=>{
  const tokens=pathTokens(pack,'你好，小明！',['小明']);
  assert.deepEqual(tokens.filter(t=>t.lexical).map(t=>[t.text,t.name]),[['你好',false],['小明',true]]);
});

test('every text has matching lines, one question and a unique id',()=>{
  assert.equal(new Set(pathTexts.map(t=>t.id)).size,pathTexts.length);
  for(const t of pathTexts){
    const [,choices,answer]=t.question;
    assert.equal(new Set(choices).size,3,t.id);assert.ok(answer>=0&&answer<3,t.id);
    for(const [zh,pinyin,english] of t.lines){
      assert.ok(zh&&pinyin&&english,t.id);
      const han=(zh.match(/\p{Script=Han}/gu)??[]).length,syllables=pinyin.replace(/[^\p{L}\s]/gu,'').trim().split(/\s+/u).length;
      assert.equal(syllables,han,`${t.id}: ${zh}`);
    }
  }
});

/* The course places each text: with everything taught up to its lesson, at
 * most one word may be new. The built pack is only there after build:static. */
test('each text fits the course vocabulary at its stage',async t=>{
  let course;
  try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{return t.skip('course pack not built')}
  const lessons=course.learningContent.curriculum.flatMap(m=>m.lessons),unitOf=new Map(course.competencies.map(c=>[c.id,c.unitId]));
  const stages=[1,13,18,20,26,32,44,64,71,87];
  pathTexts.forEach((text,i)=>{
    const known=new Set(lessons.slice(0,stages[i]).flatMap(l=>l.competencyIds.map(c=>unitOf.get(c))));
    const missing=readingPath(course,known,new Set())[i].missing;
    assert.ok(missing.length<=1,`${text.id} after lesson ${stages[i]}: ${missing.join(' ')}`);
  });
});
