import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarizeReport} from '../scripts/exercise-report.mjs';

const report={schemaVersion:1,version:'0.21.0',packId:'cmn-Hans.en',kind:'translation',exerciseId:'r49.compose.first-people.1',note:'it\'s not good',revision:'f3303cf93d46b45f19aff5037d9dc3cadb0506e2',screen:'learn',exerciseType:'construct'};

test('a report without a released exercise says it is held, not missing', () => {
  const s=summarizeReport(report,{exercises:[]});
  assert.equal(s.ok,true);
  assert.equal(s.inReleasedPack,false);
  assert.equal(s.family,'r49.compose');
  assert.match(s.hint,/Held items/);
});

test('a released exercise is shown with its prompt, answers and review status', () => {
  const pack={exercises:[{id:report.exerciseId,prompt:'p',answers:['我是学生，她是老师'],provenance:{reviewStatus:'draft'}}]};
  const s=summarizeReport(report,pack);
  assert.equal(s.inReleasedPack,true);
  assert.equal(s.reviewStatus,'draft');
  assert.deepEqual(s.answers,['我是学生，她是老师']);
  assert.equal(s.hint,null);
});

test('a malformed report is rejected with the missing fields', () => {
  const s=summarizeReport({schemaVersion:2,exerciseId:'',note:'x'},null);
  assert.equal(s.ok,false);
  assert.ok(s.problems.includes('revision'));
  assert.ok(s.problems.includes('exerciseId'));
  assert.ok(s.problems.includes('schemaVersion must be 1'));
});
