// Read-only triage for an exercise report exported from the app.
// Usage: node scripts/exercise-report.mjs <report.json> [--pack dist/packs/mandarin.json]
// It validates the report shape and says what the exercise is in the built pack.
// It never edits content: fixes go through the generator scripts and review.
import {readFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';

const required=['schemaVersion','exerciseId','note','revision'];

export function summarizeReport(report,pack){
  const problems=required.filter(k=>report[k]===undefined||report[k]==='');
  if(report.schemaVersion!==1)problems.push('schemaVersion must be 1');
  if(problems.length)return {ok:false,problems};
  const exercise=pack?.exercises?.find(e=>e.id===report.exerciseId);
  const family=report.exerciseId.split('.').slice(0,2).join('.');
  return {
    ok:true,
    exerciseId:report.exerciseId,
    family,
    revision:report.revision,
    note:report.note,
    inReleasedPack:!!exercise,
    reviewStatus:exercise?.provenance?.reviewStatus??null,
    prompt:exercise?.prompt??null,
    answers:exercise?.answers??null,
    hint:
      exercise ? null : 'Not in the released pack. Held items are generated but not released; check the generator for family '+family+'.'
  };
}

function main(argv){
  const file=argv[0];
  if(!file){console.error('Usage: node scripts/exercise-report.mjs <report.json> [--pack path]');process.exit(2);}
  const packIndex=argv.indexOf('--pack');
  const packPath=resolve(packIndex>0?argv[packIndex+1]:'dist/packs/mandarin.json');
  const report=JSON.parse(readFileSync(resolve(file),'utf8'));
  const pack=existsSync(packPath)?JSON.parse(readFileSync(packPath,'utf8')):null;
  console.log(JSON.stringify(summarizeReport(report,pack),null,2));
}

if(import.meta.url===`file://${process.argv[1]}`||process.argv[1]?.endsWith('exercise-report.mjs'))main(process.argv.slice(2));
