// R72: explicit constrained error contrasts, never general free-form grading.
const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
const rows=[
 ['grammar.identity-negative.writing','Deny that your younger sister is a doctor.','我 的 妹妹 不 是 医生','我 的 妹妹 是 不 医生','Place 不 before 是 to deny an identity, not after 是.'],
 ['grammar.identity-negative.writing','Deny that your older brother is a student.','我 的 哥哥 不 是 学生','我 的 哥哥 是 不 学生','不 goes before 是 in a negative identity statement.'],
 ['grammar.negative-possession.writing','Say that your mother has no computer.','我 的 妈妈 没 有 电脑','我 的 妈妈 不 有 电脑','Use 没有 for not having something, rather than 不有.'],
 ['grammar.negative-possession.writing','Say that your father has no phone.','我 的 爸爸 没 有 手机','我 的 爸爸 不 有 手机','Negate possession with 没有.'],
 ['grammar.time-before-verb.writing','Using the time after the subject, say that your teacher will go to the hospital tomorrow.','我 的 老师 明天 去 医院','我 的 老师 去 医院 明天','In the requested neutral order, the time goes before the verb.'],
 ['grammar.time-before-verb.writing','Using the time after the subject, say your mother will go to the park tomorrow.','我 的 妈妈 明天 去 公园','我 的 妈妈 去 公园 明天','Put 明天 before 去 in the requested sentence order.'],
 ['grammar.skill-hui.writing','Using 会, say that your younger sister cannot speak Chinese.','我 的 妹妹 不 会 说 中文','我 的 妹妹 会 不 说 中文','Put 不 before 会 to deny an ability.'],
 ['grammar.skill-hui.writing','Using 会, say that your older brother cannot write Chinese.','我 的 哥哥 不 会 写 中文','我 的 哥哥 会 不 写 中文','不 before 会 expresses lack of ability.'],
 ['grammar.what-object.writing','Ask what your friend wants to eat, using 什么 as the object and no final question particle.','你 的 朋友 想 吃 什么','你 的 朋友 想 吃 什么 吗','什么 already makes this the requested question-word question; omit 吗.'],
 ['grammar.what-object.writing','Ask what your teacher wants to buy, using 什么 as the object and no final question particle.','你 的 老师 想 买 什么','你 的 老师 想 买 什么 吗','In this question-word construction, 什么 replaces the object; 吗 is not needed.'],
 ['grammar.location-question.writing','Ask where your mother is, using 哪里 and no final question particle.','你 的 妈妈 在 哪里','你 的 妈妈 在 哪里 吗','哪里 replaces the location; the requested direct question does not need 吗.'],
 ['grammar.location-question.writing','Ask where your friend is, using 哪里 and no final question particle.','你 的 朋友 在 哪里','你 的 朋友 在 哪里 吗','Use 哪里 for the location, without adding 吗 in this construction.'],
 ['grammar.classifier-specific.writing','Write four books, using the specific classifier taught for books.','四 本 书','四 张 书','本 is the taught classifier for books; 张 is for flat items.'],
 ['grammar.classifier-specific.writing','Write five cups of tea, using the cup classifier.','五 杯 茶','五 本 茶','杯 counts cups of a drink; 本 counts books.'],
 ['grammar.classifier-specific.writing','Write six tickets, using the flat-object classifier.','六 张 票','六 杯 票','张 is the classifier for flat tickets; 杯 counts cups.'],
 ['grammar.possessive-de.writing','Write my teacher’s phone using both possessive markers.','我 的 老师 的 手机','我 的 老师 手机 的','In the requested phrase, 的 goes between the possessor and the possessed noun.'],
 ['grammar.possessive-de.writing','Write my friend’s book using both possessive markers.','我 的 朋友 的 书','我 的 朋友 书 的','Place the final 的 before 书 to link the possessor to the book.'],
 ['grammar.also.writing','Say that your teacher also likes noodles, using 也 before the predicate.','我 的 老师 也 喜欢 面条','我 的 老师 喜欢 也 面条','也 goes before 喜欢, not inside the verb-object phrase.'],
 ['grammar.all.writing','Say that your classmates all like tea, using 都 before the predicate.','我 的 同学 都 喜欢 茶','我 的 同学 喜欢 都 茶','都 precedes the predicate and applies to the plural subject.'],
 ['grammar.negative-command.writing','Tell a friend not to buy coffee, using 别.','别 买 咖啡','买 别 咖啡','别 goes before the action in a negative command.'],
 ['grammar.negative-command.writing','Tell a friend not to drink juice, using 别.','别 喝 果汁','喝 别 果汁','Put 别 before 喝 to express the requested negative command.'],
 ['grammar.progressive.writing','Say your mother is drinking tea right now, using 正在.','我 的 妈妈 正在 喝 茶','我 的 妈妈 喝 正在 茶','正在 precedes the verb in this progressive construction.'],
 ['grammar.progressive.writing','Say your friend is reading a book right now, using 正在.','我 的 朋友 正在 看 书','我 的 朋友 看 正在 书','Place 正在 before 看 to mark an ongoing action.'],
 ['grammar.negative-past.writing','Say your younger sister did not buy a book, using 没 and no perfective 了.','我 的 妹妹 没 买 书','我 的 妹妹 没 买 了 书','Use 没 before the action and omit perfective 了 in this requested negative-past construction.'],
 ['grammar.negative-past.writing','Say your older brother did not drink tea, using 没 and no perfective 了.','我 的 哥哥 没 喝 茶','我 的 哥哥 没 喝 了 茶','Negate the completed action with 没; omit perfective 了.'],
 ['grammar.comparison.writing','Say your older brother is taller than your younger brother, using 比.','我 的 哥哥 比 我 的 弟弟 高','我 的 哥哥 高 比 我 的 弟弟','In the requested neutral 比 comparison, put the standard of comparison before the adjective.'],
 ['grammar.comparison.writing','Say your older sister is busier than your younger sister, using 比.','我 的 姐姐 比 我 的 妹妹 忙','我 的 姐姐 忙 比 我 的 妹妹','比 introduces the comparison standard before the adjective.'],
];
export function addGrammarDiagnosis(pack,lab){
 const byUnit=new Map(pack.competencies.map(s=>[s.unitId,s.id])),skills=new Set(pack.competencies.map(s=>s.id)),words=new Map(pack.units.filter(u=>u.transliteration&&/^\p{Script=Han}+$/u.test(u.form)&&u.kind!=='grapheme').map(u=>[u.form,byUnit.get(u.id)]));
 const hidden=new Set([...pack.exercises.filter(e=>e.partition==='assessment').flatMap(e=>e.answers.map(norm)),...[...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1]))]),occupied=new Set([...pack.exercises.flatMap(e=>e.answers.map(norm)),...pack.learningContent.stories.flatMap(s=>s.lines.map(l=>norm(l.text)))]),prompts=new Set(pack.exercises.map(e=>norm(e.prompt))),added=[],skips=[];
 for(const [i,[skill,prompt,correct,wrong,feedback]] of rows.entries()){
  const a=correct.split(' '),w=wrong.split(' '),answer=a.join(''),error=w.join(''),key=norm(prompt);
  if(!skills.has(skill)||![...a,...w].every(x=>words.get(x))||hidden.has(norm(answer))||hidden.has(norm(error))||occupied.has(norm(answer))||occupied.has(norm(error))||prompts.has(key)){skips.push(i+1);continue}
  const id='r72.grammar.'+(i+1),deps=[...new Set([skill,...[...a,...w].map(x=>words.get(x))])];
  added.push({id,introducedVersion:'0.5.13',competencyIds:[skill],requiresCompetencies:deps,type:'construct',courseVariant:true,partition:'practice',contextId:id,prompt:prompt+' Write in Hanzi.',answers:[answer],errorPatterns:[{id:id+'.contrast',answers:[error],feedback}],hint:feedback,explanation:feedback,durationSec:35,provenance:pack.provenance});
  occupied.add(norm(answer));occupied.add(norm(error));prompts.add(key);
 }
 pack.exercises.push(...added);
 return {tasks:added.length,skills:new Set(added.map(e=>e.competencyIds[0])).size,skips,reviewed:0};
}
