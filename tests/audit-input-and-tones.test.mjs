import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classifyStep,toneSignature,toneless,tonePairs} from '../scripts/audit-input-and-tones.mjs';

test('step kinds fall into exposure, recognition or production', () => {
  assert.equal(classifyStep({kind:'meet'}),'exposure');
  assert.equal(classifyStep({kind:'listen'}),'recognition');
  assert.equal(classifyStep({kind:'write'}),'production');
  assert.equal(classifyStep({kind:'scene',typed:false}),'recognition');
  assert.equal(classifyStep({kind:'scene',typed:true}),'production');
  assert.equal(classifyStep({kind:'something-new'}),'unclassified');
});

test('tone signature reads diacritics and treats no mark as neutral', () => {
  assert.equal(toneSignature('nǐ hǎo'),'33');
  assert.equal(toneSignature('ma'),'5');
  assert.equal(toneless('nǐ hǎo'),'ni hao');
});

test('lexemes that share syllables but differ in tone are found as contrasts', () => {
  const units=[
    {id:'a',kind:'lexeme',transliteration:'mā'},
    {id:'b',kind:'lexeme',transliteration:'mǎ'},
    {id:'c',kind:'lexeme',transliteration:'nǐ hǎo'},
    {id:'d',kind:'lexeme',transliteration:'nǐ hǎo'}
  ];
  const pairs=tonePairs(units);
  assert.ok(pairs.has('a') && pairs.has('b'));
  assert.ok(!pairs.has('c') && !pairs.has('d'), 'same tones are not a contrast');
});
