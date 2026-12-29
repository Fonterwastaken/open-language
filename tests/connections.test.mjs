import test from 'node:test';
import assert from 'node:assert/strict';
import {connections,explanationAddsInfo,hanCharacters,knownLink,lookalike} from '../dist/packages/learner-experience/src/connections.js';

// An inline course: CI compiles the sources but does not build the full pack.
const unit=(id,form,transliteration,gloss,kind='lexeme',linguisticFeatures)=>({id,form,transliteration,gloss,kind,linguisticFeatures});
const pack={targetLanguage:'zh-Hans',units:[
  unit('g','好','hǎo','good','grapheme',{components:['女','子']}),
  unit('hello','你好','nǐ hǎo','hello'),
  unit('tasty','好吃','hǎo chī','delicious'),
  unit('thanks','谢谢','xiè xie','thank you'),
  unit('mum','妈','mā','mum'),
  unit('woman','女','nǚ','woman'),
]};

test('a character links to course words and its parts, met words first',()=>{
  const good=connections(pack,'好');
  assert.equal(good.pinyin,'hǎo');
  assert.deepEqual(good.words.map(w=>w.form),['你好','好吃']);
  assert.deepEqual(good.parts,['女','子']);
  assert.ok(good.similar.every(c=>!good.parts.includes(c)));
  assert.equal(good.total,2);
  assert.equal(connections(pack,'好',new Set(['tasty'])).words[0].form,'好吃');
  assert.equal(connections(pack,'好',new Set(),1).words.length,1);
});

test('a character without its own entry takes its syllable from a word',()=>{
  assert.equal(connections(pack,'谢').pinyin,'xiè');
});

test('only Han characters can be opened',()=>{
  assert.deepEqual(hanCharacters('你好！ hi 你'),['你','好']);
});

test('explanations that repeat the screen are dropped; rules are kept',()=>{
  assert.equal(explanationAddsInfo('你好 means hello.',['你好','nǐ hǎo','hello']),false);
  assert.equal(explanationAddsInfo('你 · nǐ · you',['你','nǐ','you']),false);
  assert.equal(explanationAddsInfo('Written mā uses tone 1.',['mā','mā','Tone 1: High level']),false);
  assert.equal(explanationAddsInfo('Compare the authored forms with your own.',[]),false);
  assert.equal(explanationAddsInfo('想 before a verb expresses a wish.',['想','xiǎng','want / intend']),true);
});

test('a new word points back to a character already met',()=>{
  assert.deepEqual(knownLink(pack,'好吃',new Set(['hello'])),{char:'好',form:'你好'});
  assert.equal(knownLink(pack,'好吃',new Set()),undefined);
  assert.equal(knownLink(pack,'你好',new Set(['hello'])),undefined);
});

test('only answers that differ in one related character are shown as look-alikes',()=>{
  const family={targetLanguage:'zh-Hans',units:[
    unit('ma','妈','mā','mum','grapheme',{components:['女','马']}),
    unit('she','她','tā','she','grapheme',{components:['女','也']}),
    unit('tea','茶','chá','tea','grapheme',{components:['艹']}),
  ]};
  assert.deepEqual(lookalike(family,'妈','她').shared,['女']);
  assert.equal(lookalike(family,'茶','她'),undefined);
  assert.equal(lookalike(family,'ta','她'),undefined);
  assert.equal(lookalike(family,'妈妈','她'),undefined);
});
