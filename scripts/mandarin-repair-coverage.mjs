import {coreLexemes} from './mandarin-core-depth.mjs';
const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const supplied=e=>e.id.startsWith('r47.lexical-form.')||e.id.startsWith('core.form-recall-v1.')&&e.prompt.includes('Citation pinyin:');
export function repairCoverage(pack){
 const units=new Map(pack.units.map(u=>[u.id,u])),skills=new Map(pack.competencies.map(s=>[s.id,s])),core=new Set(coreLexemes(pack)),rows=new Map();
 for(const e of pack.exercises){
  if(e.partition!=='practice'||e.guidedStage||e.probeFor?.length||e.choices||e.type==='recognize'||supplied(e)||e.competencyIds.length!==1)continue;
  const sid=e.competencyIds[0],skill=skills.get(sid),u=units.get(skill?.unitId);if(!u||!['lexeme','construction'].includes(u.kind))continue;
  const row=rows.get(sid)??{skillId:sid,unitId:u.id,form:u.form,kind:u.kind,core:core.has(u.id),hanzi:new Set(),local:new Set(),scaffold:false};
  const hanzi=e.answers.some(v=>/\p{Script=Han}/u.test(v));if(!hanzi)continue;
  const cue=norm(e.prompt);row.hanzi.add(cue);
  if((e.requiresCompetencies??[]).every(id=>id===sid)&&!e.immersiveCue&&!e.scenario)row.local.add(cue);
  rows.set(sid,row);
 }
 for(const e of pack.exercises){if(e.partition==='practice'&&e.guidedStage&&e.competencyIds.length===1){const row=rows.get(e.competencyIds[0]);if(row)row.scaffold=true;}}
 const all=[...rows.values()].map(({hanzi,local,...r})=>({...r,hanzi:hanzi.size,local:local.size}));
 const summary=rows=>({skills:rows.length,threeCues:rows.filter(r=>r.hanzi>=3).length,threeWithoutAdditionalDependencies:rows.filter(r=>r.local>=3).length,scaffold:rows.filter(r=>r.scaffold).length});
 const coreCovered=new Set(all.filter(r=>r.core).map(r=>r.unitId));
 return {schemaVersion:1,coreInventory:core.size,coreMissingAny: [...core].filter(id=>!coreCovered.has(id)).map(id=>({id,form:units.get(id)?.form})),core:summary(all.filter(r=>r.core)),lexical:summary(all.filter(r=>r.kind==='lexeme')),grammar:summary(all.filter(r=>r.kind==='construction')),gaps:all.filter(r=>r.hanzi<3||r.local<3||!r.scaffold).sort((a,b)=>Number(b.core)-Number(a.core)||a.hanzi-b.hanzi||a.local-b.local||a.skillId.localeCompare(b.skillId)),limitations:'Counts distinct prompts with Hanzi answers, not semantic uniqueness or proof of readiness; local excludes explicit extra dependencies and immersive/scenario cues, but competency prerequisites still apply. Skills without any eligible Hanzi cue excluded from skill counts; coreMissingAny lists absent units.'};
}
