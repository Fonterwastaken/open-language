// Conservative, authored error transformations. Only exact known patterns are
// diagnosed; unmatched production still abstains. Existing correct answers,
// held-out prompts, IDs and audio targets remain unchanged.
const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const rules={
 'grammar.time-before-verb.writing':{id:'time-position',feedback:'For the requested neutral word order, put the time before the action: subject + time + verb, or time + subject + verb.',wrong:s=>s.replace(/^(我|你|他|她)(今天|明天|昨天|现在)(.+)$/u,'$1$3$2')},
 'grammar.classifier-general.writing':{id:'classifier-required',feedback:'Use a classifier between the number and the noun: number + 个 + person. 两 is the usual form for two here.',wrong:s=>s.replace(/^([一两三四五六七八九十])个/u,'$1')},
 'grammar.classifier-specific.writing':{id:'classifier-required',feedback:'Put the classifier between the number and noun. 本 counts books, 杯 cups, 张 flat objects such as tickets.',wrong:s=>s.replace(/^([一两三四五六七八九十])[本杯张]/u,'$1')},
 'grammar.possessive-de.writing':{id:'possessive-marker',feedback:'For the requested possession pattern, put 的 between the possessor and this object.',wrong:s=>s.replace(/^(我|你|他|她)的/u,'$1')},
 'grammar.also.writing':{id:'also-position',feedback:'In this neutral sentence, put 也 before the predicate, not at the end.',wrong:s=>s.replace(/^(我|你|他|她)也(.+)$/u,'$1$2也')},
 'grammar.all.writing':{id:'all-position',feedback:'Put 都 after the plural subject and before the predicate.',wrong:s=>s.replace(/^(我们|你们|他们)都(.+)$/u,'$1$2都')},
 'grammar.negative-past.writing':{id:'past-negation',feedback:'Use 没 or 没有 to deny a completed event, rather than 不 in this past-event context.',wrong:s=>s.replace(/^(我|你|他|她)没(?:有)?/u,'$1不')},
 'grammar.comparison.writing':{id:'comparison-order',feedback:'For this simple comparison, 比 introduces the standard, followed by the adjective; do not insert 很 before the adjective.',wrong:s=>s.replace(/^(我|你|他|她)比(我|你|他|她)(.+)$/u,'$1比$2很$3')},
 'grammar.together.writing':{id:'together-position',feedback:'In this neutral clause, put 一起 before the activity.',wrong:s=>s.replace(/^(我们|你们|他们)一起(.+)$/u,'$1$2一起')},
 'grammar.negative-command.writing':{id:'command-position',feedback:'Place 别 before the action when telling someone not to do it.',wrong:s=>s.replace(/^别(.+)$/u,'$1别')},
};
export function addAcquisitionCoaching(pack){
 const hidden=new Set(pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)));
 const probes=new Set(pack.exercises.flatMap(e=>e.probeFor??[]));
 const added=[];
 for(const e of pack.exercises){
  if(e.partition!=='practice'||e.guidedStage||e.scenario||e.type!=='construct'||e.probeFor?.length)continue;
  const skill=e.competencyIds.length===1?e.competencyIds[0]:'';
  const rule=rules[skill],answer=e.answers[0];
  if(!rule||!answer||hidden.has(norm(answer)))continue;
  const wrong=rule.wrong(answer);
  if(wrong===answer||hidden.has(norm(wrong))||e.answers.some(a=>norm(a)===norm(wrong))||e.errorPatterns?.some(p=>p.answers.some(a=>norm(a)===norm(wrong))))continue;
  const id='coaching.'+skill+'.'+rule.id;
  e.errorPatterns=[...(e.errorPatterns??[]),{id,answers:[wrong],feedback:rule.feedback}];
  if(probes.has(id))continue;
  probes.add(id);
  const choices=e.id.length%2?[answer,wrong]:[wrong,answer];
  added.push({id:id+'.probe',introducedVersion:'0.4.4',competencyIds:[skill],type:'recognize',prompt:'Which sentence follows the requested pattern? '+e.prompt.replace(/\s*Write in Hanzi using .+\.$/u,''),answers:[answer],choices,hint:rule.feedback,explanation:rule.feedback,probeFor:[id],requiresCompetencies:e.requiresCompetencies??[],durationSec:15,partition:'practice',contextId:id+'.probe',provenance:pack.provenance});
 }
 // Preserve legacy error metadata byte-for-byte; the UI already falls back to the authored explanation.
 pack.exercises.push(...added);
 return added;
}
