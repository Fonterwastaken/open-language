import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {connections,explanationAddsInfo,hanCharacters} from '../dist/packages/learner-experience/src/connections.js';

const pack=JSON.parse(readFileSync(new URL('../dist/packs/mandarin.json',import.meta.url),'utf8'));

test('a character links to course words and its parts, met words first',()=>{
  const good=connections(pack,'好');
  assert.equal(good.pinyin,'hǎo');
  assert.ok(good.words.every(w=>w.form.includes('好')&&w.form!=='好'));
  assert.deepEqual(good.parts,['女','子']);
  assert.ok(good.similar.every(c=>!good.parts.includes(c)));
  assert.ok(good.total>=good.words.length&&good.words.length<=6);
  const later=pack.units.find(u=>u.form===good.words.at(-1).form&&u.kind==='lexeme');
  assert.equal(connections(pack,'好',new Set([later.id])).words[0].form,later.form);
});

test('a character without its own entry takes its syllable from a word',()=>{
  assert.match(connections(pack,'谢').pinyin,/^xi/);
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
