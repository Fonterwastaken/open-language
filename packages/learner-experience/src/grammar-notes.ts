/** Short explanations, shown the first time the thing they explain turns up.
 * Drafted and checked by an AI assistant; no native-speaker or teacher review. */
export type GrammarNote={id:string;forms:readonly string[];title:string;text:string;example:readonly [zh:string,pinyin:string,english:string]};

export const grammarNotes:readonly GrammarNote[]=[
 {id:'two-low-tones',forms:['你好'],title:'Two low tones in a row',text:'When a 3rd tone comes right before another 3rd tone, the first one rises. You write nǐ hǎo and say ní hǎo.',example:['很好','hěn hǎo, said hén hǎo','very good']},
 {id:'no-verb-forms',forms:['我','他','她'],title:'Verbs never change',text:'There are no verb endings to learn. The verb stays the same whoever does it.',example:['我吃，他吃。','wǒ chī, tā chī','I eat, he eats.']},
 {id:'shi',forms:['是'],title:'是 links two things',text:'Use 是 to say what someone or something is. It does not go before a description: say 我很好, not 我是好.',example:['我是学生。','wǒ shì xué sheng','I am a student.']},
 {id:'hen',forms:['很'],title:'很 before a description',text:'Chinese descriptions work like verbs. 很 usually just joins them to the subject, without meaning “very” much.',example:['他很忙。','tā hěn máng','He is busy.']},
 {id:'bu',forms:['不'],title:'不 makes it negative',text:'Put 不 before the verb or description. Before a 4th tone it is said bú.',example:['我不喝茶。','wǒ bù hē chá','I don’t drink tea.']},
 {id:'ma',forms:['吗'],title:'吗 turns it into a question',text:'Add 吗 to the end of a statement. Nothing else moves.',example:['你喝茶吗？','nǐ hē chá ma','Do you drink tea?']},
 {id:'ne',forms:['呢'],title:'呢 sends the question back',text:'Instead of repeating a whole question, name the other person and add 呢.',example:['我很好，你呢？','wǒ hěn hǎo, nǐ ne','I’m fine, and you?']},
 {id:'question-words',forms:['什么','哪里','多少','谁'],title:'Question words stay put',text:'The question word sits where the answer will go. No 吗 with it.',example:['你喝什么？','nǐ hē shén me','What are you drinking?']},
 {id:'de',forms:['的'],title:'的 shows what belongs to whom',text:'Owner, then 的, then the thing. With close family 的 is often left out: 我妈妈.',example:['我的书','wǒ de shū','my book']},
 {id:'ye',forms:['也'],title:'也 goes before the verb',text:'“Also” and “too” come right before the verb or description, never at the end.',example:['我也喜欢茶。','wǒ yě xǐ huan chá','I like tea too.']},
 {id:'xiang-yao',forms:['想','要'],title:'想 and 要',text:'想 before a verb is “would like to”. 要 is firmer: “want”, or what you order.',example:['我想喝水。','wǒ xiǎng hē shuǐ','I’d like to drink some water.']},
 {id:'zai',forms:['在'],title:'在 for places',text:'在 plus a place says where. When something happens there, the place comes before the verb.',example:['我在家学习。','wǒ zài jiā xué xí','I study at home.']},
 {id:'measure-words',forms:['个','本','杯'],title:'Numbers need a measure word',text:'Put a small counting word between the number and the noun. 本 is for books, 杯 for cups, 个 for most other things.',example:['一本书','yì běn shū','one book']},
 {id:'liang',forms:['两'],title:'两 or 二',text:'Use 两 when counting things, and 二 in numbers such as 十二.',example:['两本书','liǎng běn shū','two books']},
 {id:'you',forms:['有','没有'],title:'没有, never 不有',text:'有 means “have” or “there is”. Its negative is 没有.',example:['我没有狗。','wǒ méi yǒu gǒu','I don’t have a dog.']},
 {id:'le',forms:['了'],title:'了 marks a change',text:'了 says something has happened or is now different. It is not a past tense.',example:['下雨了。','xià yǔ le','It has started to rain.']},
 {id:'tai-le',forms:['太'],title:'太…了 for “too”',text:'太 before a description, 了 after it: more than you want.',example:['太贵了！','tài guì le','Too expensive!']},
 {id:'hui',forms:['会'],title:'会 for learned skills',text:'会 before a verb means you know how. It can also say something will happen.',example:['我会说中文。','wǒ huì shuō zhōng wén','I can speak Chinese.']},
 {id:'dou',forms:['都'],title:'都 sums up what came before',text:'“All” or “both” goes before the verb, after the people or things it covers.',example:['我们都喜欢。','wǒ men dōu xǐ huan','We all like it.']},
 {id:'ba',forms:['吧'],title:'吧 softens',text:'At the end of a sentence 吧 makes a suggestion rather than an order.',example:['走吧！','zǒu ba','Let’s go!']},
 {id:'qing',forms:['请','请问'],title:'请 to be polite',text:'请 before a verb asks kindly. 请问 opens a question to someone you don’t know.',example:['请问，地铁站在哪里？','qǐng wèn, dì tiě zhàn zài nǎ lǐ','Excuse me, where is the subway station?']},
];

const byForm=new Map(grammarNotes.flatMap(n=>n.forms.map(f=>[f,n] as const)));
export const noteFor=(form:string)=>byForm.get(form);
/** The first of these words that has something to explain and was not explained elsewhere. */
export function pickNote(forms:readonly string[],seen:Readonly<Record<string,string>>,here:string){
 for(const form of forms){const note=byForm.get(form);if(note&&(!seen[note.id]||seen[note.id]===here))return note}
 return undefined;
}
