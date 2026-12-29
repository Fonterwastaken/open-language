import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathTexts,pathTokens,readingPath,nextText} from '../dist/packages/learner-experience/src/path-reading.js';

const unit=(id,form)=>({id,kind:'lexeme',form,gloss:id});
const pack={targetLanguage:'zh-Hans',script:'Hans',normalization:{caseFold:false},units:[unit('hello','你好'),unit('thanks','谢谢'),unit('bye','再见')]};

test('a text opens when at most one word is new',()=>{
  const state=known=>readingPath(pack,new Set(known),new Set())[0];
  assert.equal(state([]).state,'locked');
  assert.deepEqual(state([]).missing,['你好','再见','谢谢']);
  assert.equal(state(['hello','thanks']).state,'ready');
  assert.equal(readingPath(pack,new Set(),new Set(['path-01']))[0].state,'read');
  assert.equal(nextText(readingPath(pack,new Set(['hello','thanks']),new Set())).text.id,'path-01');
});

test('names are kept whole and never counted as new words',()=>{
  const tokens=pathTokens(pack,'你好，小明！',['小明']);
  assert.deepEqual(tokens.filter(t=>t.lexical).map(t=>[t.text,t.name]),[['你好',false],['小明',true]]);
});

test('every text has matching lines, questions and a unique id',()=>{
  assert.equal(new Set(pathTexts.map(t=>t.id)).size,pathTexts.length);
  const stages=pathTexts.map(t=>t.stage);
  assert.deepEqual(stages,[...stages].sort((a,b)=>a-b));
  for(const t of pathTexts){
    assert.ok(t.questions.length>=(t.story?2:1),t.id);
    for(const [,choices,answer] of t.questions){assert.equal(new Set(choices).size,3,t.id);assert.ok(answer>=0&&answer<3,t.id)}
    const text=t.lines.map(l=>l[0]).join('');
    for(const [form,pinyin,gloss] of t.extra){assert.ok(text.includes(form),`${t.id}: ${form} is never used`);assert.ok(gloss,t.id);assert.equal(pinyin.split(' ').length,Array.from(form).length,`${t.id}: ${form} ${pinyin}`)}
    for(const [zh,pinyin,english] of t.lines){
      assert.ok(zh&&pinyin&&english,t.id);
      const han=(zh.match(/\p{Script=Han}/gu)??[]).length,syllables=pinyin.replace(/[^\p{L}\s]/gu,' ').trim().split(/\s+/u).length;
      assert.equal(syllables,han,`${t.id}: ${zh}`);
    }
  }
});

/* The course places each text: with everything taught up to its stage, at most
 * one word outside the text's own list may be new. The built pack is only there
 * after build:static. */
test('each text fits the course vocabulary at its stage',async t=>{
  let course;
  try{course=JSON.parse(await readFile(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'))}catch{return t.skip('course pack not built')}
  const lessons=course.learningContent.curriculum.flatMap(m=>m.lessons),unitOf=new Map(course.competencies.map(c=>[c.id,c.unitId]));
  const problems=[];
  pathTexts.forEach((text,i)=>{
    const known=new Set(lessons.slice(0,text.stage).flatMap(l=>l.competencyIds.map(c=>unitOf.get(c))));
    const missing=readingPath(course,known,new Set())[i].missing;
    if(missing.length>1)problems.push(`${text.id} after lesson ${text.stage}: ${missing.join(' ')}`);
    const tokens=text.lines.flatMap(([line])=>pathTokens(course,line,text.names,text.extra)).filter(x=>x.lexical&&!x.name);
    const share=tokens.filter(x=>x.extra).length/tokens.length;
    if(share>.4)problems.push(`${text.id}: ${Math.round(share*100)}% new words`);
  });
  assert.deepEqual(problems,[]);
});
