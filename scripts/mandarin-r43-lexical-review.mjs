// R43 targeted editorial draft: clarify overlapping meanings without claiming
// that the listed near-synonyms are mutually exclusive in natural speech.
const edits=[
 ['认识','to know / be acquainted with a person','Be acquainted with someone; also used when meeting someone for the first time.','personal acquaintance, not knowledge of a fact'],
 ['知道','to know (information or a fact)','Know a piece of information or be aware of a fact.','knowledge of a fact, not personal acquaintance'],
 ['懂','to understand / comprehend','Understand what something means; a single-character verb.','comprehension, rather than simply knowing a fact'],
 ['会','can / know how to (learned skill)','Know how to perform a learned skill, e.g. speak a language.','learned ability; other modal uses exist'],
 ['能','can / be able to (capacity or circumstances)','Be able to do something given your capacity or circumstances.','capacity or practical possibility; overlaps with other modals'],
 ['可以','may / can (permission or acceptability)','Be permitted to do something, or find something acceptable; a two-character expression.','permission or acceptability; overlaps with other modals'],
 ['学','to learn / study (single-character verb)','Learn or study something, using a single-character verb.','single-character form'],
 ['学习','to learn / study (two-character verb)','Engage in learning or studying, using a two-character verb.','two-character form'],
 ['早上','morning / early part of the day','Morning around the start of the day; the expression ends with 上.','early-day expression, not a rigid clock-time boundary'],
 ['上午','morning / before noon','The period before noon; the expression ends with 午.','before-noon expression, can overlap with early morning'],
 ['饭店','restaurant (also hotel in some names/contexts)','A place to eat; the expression begins with the character for cooked rice / meal.','may also refer to a hotel depending on context'],
 ['看','to look at / watch / read','Look at or watch something; also used for reading books and news.','reading can use 看 or 读 depending on context'],
 ['读','to read / study','Read a text, aloud or silently; also used for studying.','reading overlaps with 看; do not treat them as universal opposites'],
 ['他们','they (male or mixed group)','Third-person plural written pronoun for a male or mixed group.','same pronunciation as 她们; spelling distinguishes the reference'],
 ['谁','who','Ask about a person; both shéi and shuí are established readings.','citation pronunciation has two accepted variants']
];
export function reviseR43LexicalCues(pack){
 const changed=[],by=new Map(pack.units.map(u=>[u.form,u])),skills=new Map(pack.competencies.map(s=>[s.id,s.unitId]));
 for(const [form,gloss,cue,note] of edits){
  const u=by.get(form);if(!u||u.kind!=='lexeme')throw Error('Missing R43 lexical target '+form);
  const old=u.gloss;u.gloss=gloss;
  // Do not change assessment prompts, answers, context sentences, recognition
  // options or grading labels for existing independent assessments.
  for(const e of pack.exercises){
   if(e.partition==='assessment'||e.guidedStage||e.choices||e.scenario||e.immersiveCue||!e.answers.includes(form)||e.competencyIds.length!==1||skills.get(e.competencyIds[0])!==u.id||!/^lex\..+\.[12]$/.test(e.id))continue;
   if(e.id.endsWith('.1'))e.prompt='Recall the Mandarin target: '+gloss+'. '+(e.answers.length===1?'Use Hanzi.':'Use Hanzi or citation pinyin.');
   else e.prompt='Recall the Mandarin target: '+cue+' '+(e.answers.length===1?'Use Hanzi.':'Use Hanzi or citation pinyin.');
   e.explanation=form+' · '+u.transliteration+' · '+gloss+'. Note: '+note+'.';
   // Only isolated 谁 recall accepts the second established citation reading.
   if(form==='谁'&&e.answers.length>1){for(const a of ['shéi','shei2','shuí','shui2'])if(!e.answers.includes(a))e.answers.push(a);}
   changed.push(e.id);
  }
  // Existing recognition choices still contain the original gloss: keep
  // unit gloss stable when changing it would desynchronise those tasks.
  u.gloss=old;
 }
 return {targets:edits.length,changed};
}
