import test from 'node:test';
import assert from 'node:assert/strict';
import {toneSyllables} from '../dist/packages/learner-experience/src/tones.js';

const read=(p,n)=>toneSyllables(p,n)?.map(s=>s.text+s.tone);

test('one syllable per character, with the tone from its mark',()=>{
 assert.deepEqual(read('nǐ hǎo',2),['nǐ3','hǎo3']);
 assert.deepEqual(read('péngyou',2),['péng2','you0']);
 assert.deepEqual(read('Zhōngguó',2),['Zhōng1','guó2']);
 assert.deepEqual(read('lǜsè',2),['lǜ4','sè4']);
});

test('the character count settles an ambiguous split',()=>{
 assert.deepEqual(read('xiān',1),['xiān1']);
 assert.deepEqual(read("xī'ān",2),['xī1','ān1']);
});

test('text that does not fit is left to the caller',()=>{
 assert.equal(toneSyllables('nǐ hǎo',3),undefined);
 assert.equal(toneSyllables('A shì B',1),undefined);
 assert.equal(toneSyllables('',1),undefined);
});
