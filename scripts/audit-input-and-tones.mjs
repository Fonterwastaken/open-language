// Read-only audit of two things the learning research asks about:
//   1. how much of each lesson is exposure and recognition versus production;
//   2. whether tone is trained with contrasts, and how the speech lab is staffed.
// Usage: node scripts/audit-input-and-tones.mjs [--pack dist/packs/mandarin.json] [--lab content/mandarin/speech-lab.json]
// It writes JSON to stdout and changes nothing in the course.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

export const KIND_CLASS={
  sounds:'exposure', ear:'exposure', writing:'exposure', meet:'exposure', story:'exposure',
  listen:'recognition', read:'recognition', match:'recognition',
  trace:'production', write:'production', dictation:'production', hand:'production',
  build:'production', gap:'production', check:'production', pattern:'production', context:'production'
};

// A scene step is recognition when the learner picks a reply, production when they type one.
export function classifyStep(step){
  if(step.kind==='scene')return step.typed?'production':'recognition';
  return KIND_CLASS[step.kind]??'unclassified';
}

// Tone numbers from pinyin with diacritics, e.g. "nǐ hǎo" -> "34". Neutral tone is 5.
const MARK={'\u0304':'1','\u0301':'2','\u030c':'3','\u0300':'4'};
export function toneSignature(transliteration){
  return transliteration.split(/\s+/).map(s=>{
    for(const c of s.normalize('NFD'))if(MARK[c])return MARK[c];
    return '5';
  }).join('');
}
export function toneless(transliteration){
  return transliteration.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g,'').normalize('NFC').toLowerCase().split(/\s+/).join(' ');
}

export function tonePairs(units){
  const groups=new Map();
  for(const u of units){
    if(u.kind!=='lexeme'||!u.transliteration)continue;
    const key=toneless(u.transliteration);
    groups.set(key,[...(groups.get(key)??[]),u]);
  }
  const contrastIds=new Set();
  for(const members of groups.values()){
    const sigs=new Set(members.map(m=>toneSignature(m.transliteration)));
    if(sigs.size>1)for(const m of members)contrastIds.add(m.id);
  }
  return contrastIds;
}

export function audit(pack,lab,runLesson){
  const units=pack.units;
  const lessons=pack.learningContent.curriculum.flatMap(m=>m.lessons.map(l=>({...l,module:m.id??m.title})));
  const perLesson=[];
  const totals={exposure:0,recognition:0,production:0,unclassified:0};
  let errors=0,contrastListens=0,listens=0;
  const contrastIds=tonePairs(units);
  const byId=new Map(units.map(u=>[u.id,u]));
  lessons.forEach((lesson,index)=>{
    let script;
    try{script=runLesson(lesson.id,index===0)}catch{errors++;return}
    const counts={exposure:0,recognition:0,production:0,unclassified:0};
    for(const step of script.steps){
      const c=classifyStep(step);
      counts[c]++;totals[c]++;
      if(step.kind==='listen'){
        listens++;
        const target=step.word?.id;
        const sameSyllables=step.options?.some(o=>o.id!==target&&contrastIds.has(o.id)&&contrastIds.has(target)&&toneless(byId.get(o.id)?.transliteration??'')===toneless(byId.get(target)?.transliteration??''));
        if(sameSyllables)contrastListens++;
      }
    }
    const classified=counts.exposure+counts.recognition+counts.production;
    perLesson.push({
      id:lesson.id,index,steps:script.steps.length,
      exposure:counts.exposure,recognition:counts.recognition,production:counts.production,
      inputShare:classified?+((counts.exposure+counts.recognition)/classified).toFixed(2):null
    });
  });
  const classified=totals.exposure+totals.recognition+totals.production;
  const toneLab=lab.tones??[];
  return {
    method:'Step kinds classified as exposure, recognition or production. Scene steps depend on typed. Learner state is empty, so review items are not counted. Minutes are not measured.',
    lessons:{total:lessons.length,errors,audited:perLesson.length},
    steps:{...totals,classified,inputShare:classified?+((totals.exposure+totals.recognition)/classified).toFixed(2):null},
    perLessonSummary:{
      lessonsWithNoProduction:perLesson.filter(l=>l.production===0).length,
      medianInputShare:median(perLesson.map(l=>l.inputShare).filter(x=>x!==null))
    },
    storyLines:pack.learningContent.stories.reduce((a,s)=>a+s.lines.length,0),
    stories:pack.learningContent.stories.length,
    tones:{
      toneUnits:units.filter(u=>u.kind==='prosody'&&u.id.startsWith('tone.')).length,
      contrastLexemes:contrastIds.size,
      listenStepsWithSyllableContrast:contrastListens,
      listenSteps:listens,
      speechLabToneRows:toneLab.length,
      speechLabTonePartitions:countBy(toneLab,r=>r[4]),
      speechLabPracticeSpeakers:lab.practiceSpeakers?.length??0,
      speechLabAssessmentSpeakers:lab.assessmentSpeakers?.length??0
    },
    perLesson
  };
}

function median(xs){if(!xs.length)return null;const s=[...xs].sort((a,b)=>a-b);const m=Math.floor(s.length/2);return s.length%2?s[m]:+((s[m-1]+s[m])/2).toFixed(2)}
function countBy(xs,f){return xs.reduce((a,x)=>(a[f(x)]=(a[f(x)]||0)+1,a),{})}

async function main(argv){
  const arg=(name,fallback)=>{const i=argv.indexOf(name);return i>0?argv[i+1]:fallback};
  const pack=JSON.parse(readFileSync(resolve(arg('--pack','dist/packs/mandarin.json')),'utf8'));
  const lab=JSON.parse(readFileSync(resolve(arg('--lab','content/mandarin/speech-lab.json')),'utf8'));
  const {lessonScript}=await import(new URL('../dist/packages/learner-experience/src/lesson-script.js',import.meta.url));
  const {replay}=await import(new URL('../dist/packages/learning-runtime/src/index.js',import.meta.url));
  const state=replay(pack,[]);
  const result=audit(pack,lab,(id,first)=>lessonScript(pack,id,state,first));
  console.log(JSON.stringify(result,null,2));
}

if(process.argv[1]?.endsWith('audit-input-and-tones.mjs'))main(process.argv.slice(2));
