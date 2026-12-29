/** A task as a person would ask it: one short question, with the situation or
 * meaning underneath. Course prompts keep their authored wording in the pack;
 * only what is on screen is shortened. */
export type PromptCard={ask:string;note:string};

const FORMAT=/\s*(?:Write in Hanzi using [^\n]+\.|Write in Hanzi\.|Type Hanzi or tone-marked pinyin\.|Use Hanzi, not pinyin\.|Use Hanzi or citation pinyin\.|\(type Hanzi or pinyin\)\.?|Type just that character\.)\s*$/u;
const trim=(s:string)=>s.trim().replace(/[.:]$/u,'');
const sentence=(s:string)=>{const t=s.trim();return !t||/[.?!。？！]$/u.test(t)?t:t+'.'};
const isQuestion=(s:string)=>/[?？]$/u.test(s.trim());
/** “How do you say …?” for a statement, “How do you ask …?” for a question. */
const say=(english:string,note='')=>{const x=english.trim().replace(/[.]$/u,'');return {ask:isQuestion(x)?`How do you ask “${x}”`:`How do you say “${x}”?`,note:sentence(note)}};

const WORD_CLASS:Record<string,string>={noun:'A noun',verb:'A verb',adjective:'An adjective',measure:'A measure word',pronoun:'A pronoun',numeral:'A number'};

/** `sentenceTask` marks a build-a-sentence task, whose bare prompt is the English to say. */
export function promptCard(prompt:string,sentenceTask=false):PromptCard{
 const written=prompt.trim();let m:RegExpMatchArray|null;
 if(written==='Choose the citation pinyin for this written word.')return {ask:'How is it pronounced?',note:''};
 if(written==='Choose the taught meaning or label of this character.')return {ask:'What does this character mean?',note:''};
 if(written==='Which version uses the target pattern correctly?')return {ask:'Which sentence is correct?',note:''};
 if(written==='Identify the tone marker in this written syllable (5 = neutral).')return {ask:'Which tone is this? (5 = neutral)',note:''};
 /* a sentence with a gap: the Chinese is the question, its meaning the help */
 if((m=written.match(/^(.*_{2,}.*)\nSentence meaning: (.+)\nTarget word: (.+?)\.?(?: Write in Hanzi\.)?$/u)))return {ask:m[1],note:`${sentence(m[2])} Missing: “${m[3]}”.`};
 if((m=written.match(/^(.*_{2,}.*)\nTarget meaning: (.+?)\.?$/u)))return {ask:m[1],note:`Missing: “${m[2]}”.`};
 if((m=written.match(/^Complete(?: the phrase)?: (.+?) \((.+)\)\.?$/u)))return {ask:m[1],note:sentence(m[2])};
 const usingPattern=/Write in Hanzi using [^\n]+\.$/u.test(written);
 const text=written.replace(FORMAT,'').replace(FORMAT,'').trim();
 if((m=text.match(/^(?:([\s\S]+)\n)?Recall the taught (?:Mandarin|Chinese) word or expression for: (.+?)\.?$/u)))return say(m[2],m[1]);
 if((m=text.match(/^Choose the underlying citation notation for (.+?)\.?$/u)))return {ask:`How is “${m[1]}” written?`,note:'With the tones each syllable has on its own.'};
 if((m=text.match(/^Which sentence expresses this meaning\? (.+)$/u)))return {ask:'Which sentence means this?',note:sentence(m[1])};
 if((m=text.match(/^Recall the vocabulary target \((.+?)\): (.+?)\.?$/u)))return say(m[2],WORD_CLASS[m[1]]??'');
 if((m=text.match(/^Write the Chinese characters for: (.+?)\. Citation pinyin: (.+?)\.?$/u)))return {ask:`Write “${m[1]}” in characters`,note:m[2]};
 if((m=text.match(/^Write (.+?), using the specific classifier taught for (.+?)\.?$/u)))return say(m[1],`Use the measure word for ${m[2]}`);
 if((m=text.match(/^Write the taught Chinese characters from this reading and meaning: (.+?) — (.+?)\.?$/u)))return {ask:`Write “${m[2]}” in characters`,note:m[1]};
 if((m=text.match(/^(?:Recall the (?:target )?Mandarin (?:word|target)|Write the Mandarin word for|Recall the target word for this cue): (.+?)\.?$/u))){
  let cue=m[1],note='';
  const hint=cue.match(/^(.*?)\s*\(use the word (beginning|ending) (?:with|in) (.+?)\)$/u);
  if(hint){cue=hint[1];note=`Use the word that ${hint[2]==='beginning'?'starts':'ends'} with ${hint[3]}`}
  /* a description is not something you can "say" back word for word */
  return /this cue/u.test(text)||/^[A-Z][a-z]+-| pronoun| written /u.test(cue)?{ask:`Which word means “${cue}”?`,note:sentence(note)}:say(cue,note);
 }
 if((m=text.match(/^Type the (?:Mandarin word for|verb) “(.+?)”(?:\s*\((.+?)\))?\.?$/u)))return say(m[1],m[2]?m[2][0].toUpperCase()+m[2].slice(1):'');
 if((m=text.match(/^(?:Type|Write) “(.+?)”(?: in Mandarin)?\.?$/u)))return say(m[1]);
 if((m=text.match(/^Ask “(.+?)”\.?$/u)))return say(m[1]);
 if((m=text.match(/^([\s\S]+?)[.:]\s*(?:[Ww]rite:?\s*)?“(.+?)”\.?$/u)))return say(m[2],trim(m[1].replace(/[.:]?\s*[Ww]rite$/u,'')).replace(/ in writing$/u,''));
 if(usingPattern){
  const use=text.match(/^(.*?)\s*\(use (.+?)\)([.?]?)$/u);
  return use?say(use[1]+use[3],`Use ${use[2]}`):say(text);
 }
 if(sentenceTask&&/[a-z]/iu.test(text)&&!/^(?:Ask|Which|Say|Tell|Choose|Put|Describe|Write)\b/u.test(text))return say(text);
 return {ask:text,note:''};
}
