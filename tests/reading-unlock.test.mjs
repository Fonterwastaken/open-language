import test from 'node:test';
import assert from 'node:assert/strict';
import {unlockBanner} from '../dist/apps/web/reading-path.js';

const step=(state,id='path-x')=>({state,missing:[],words:[],characters:0,text:{id,title:'再见',translation:'Goodbye',story:false,lines:[],extra:[],names:[],questions:[]}});

test('no banner while nothing is ready',()=>{
  assert.equal(unlockBanner([]),'');
  assert.equal(unlockBanner([step('locked'),step('read','path-y')]),'');
});

test('a ready, unread text is offered once, with its title and a way in',()=>{
  const html=unlockBanner([step('locked'),step('ready','path-z')]);
  assert.match(html,/New reading unlocked/);
  assert.match(html,/data-read="path-z"/);
  assert.match(html,/再见/);
});
