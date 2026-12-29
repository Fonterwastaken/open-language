/** The reading path: short texts that open as the learner meets their words.
 * Written by an AI and checked by the same AI against the course vocabulary.
 * No native speaker has reviewed them: draft teaching content. */
import type {Pack} from '../../language-ir/src/index.js';
import {tokenize,type Token} from './environment.js';

export type PathText={
 id:string;title:string;translation:string;
 /** Characters' names, shown with the text and never counted as words. */
 names:readonly string[];
 lines:readonly (readonly [string,string,string])[];
 question:readonly [string,readonly [string,string,string],number];
};

export const pathTexts:readonly PathText[]=[
 {id:'path-01',title:'你好，再见',translation:'Hello and goodbye',names:[],lines:[
  ['你好！','nǐ hǎo','Hello!'],['你好！谢谢！','nǐ hǎo, xiè xie','Hello! Thank you!'],['再见！','zài jiàn','Goodbye!']],
  question:['How does the talk end?',['With a goodbye','With a thank you','With a hello'],0]},
 {id:'path-02',title:'对不起',translation:'Sorry',names:[],lines:[
  ['对不起！','duì bu qǐ','Sorry!'],['没关系，朋友。','méi guān xi, péng you','It’s all right, friend.'],['谢谢你。','xiè xie nǐ','Thank you.'],['不客气。再见！','bú kè qi. zài jiàn','You’re welcome. Goodbye!']],
  question:['Is the friend upset?',['No, it is all right','Yes, very','They leave without answering'],0]},
 {id:'path-03',title:'老师和学生',translation:'Teacher and student',names:['小明','小红'],lines:[
  ['你好！我叫小红。我是学生。','nǐ hǎo! wǒ jiào xiǎo hóng. wǒ shì xué sheng','Hello! My name is Xiaohong. I am a student.'],['你好！我叫小明。','nǐ hǎo! wǒ jiào xiǎo míng','Hello! My name is Xiaoming.'],['我不是学生，我是老师。','wǒ bú shì xué sheng, wǒ shì lǎo shī','I am not a student. I am a teacher.'],['老师，你好！','lǎo shī, nǐ hǎo','Hello, teacher!']],
  question:['Who is the teacher?',['Xiaoming','Xiaohong','Neither of them'],0]},
 {id:'path-04',title:'我的家人',translation:'My family',names:['小红'],lines:[
  ['你好，我叫小红。','nǐ hǎo, wǒ jiào xiǎo hóng','Hello, my name is Xiaohong.'],['他是我爸爸，他是老师。','tā shì wǒ bà ba, tā shì lǎo shī','He is my dad. He is a teacher.'],['她是我妈妈，她是医生。','tā shì wǒ mā ma, tā shì yī shēng','She is my mum. She is a doctor.'],['他是我弟弟，他是学生。','tā shì wǒ dì di, tā shì xué sheng','He is my younger brother. He is a student.']],
  question:['What does the mother do?',['She is a doctor','She is a teacher','She is a student'],0]},
 {id:'path-05',title:'你想吃什么？',translation:'What would you like to eat?',names:[],lines:[
  ['你想吃什么？','nǐ xiǎng chī shén me','What would you like to eat?'],['我想吃面条，不想吃米饭。','wǒ xiǎng chī miàn tiáo, bù xiǎng chī mǐ fàn','I want noodles, not rice.'],['你想喝茶吗？','nǐ xiǎng hē chá ma','Would you like tea?'],['不想，我想喝咖啡。','bù xiǎng, wǒ xiǎng hē kā fēi','No, I want coffee.']],
  question:['What does the second speaker want?',['Noodles and coffee','Rice and tea','Noodles and tea'],0]},
 {id:'path-06',title:'很好吃',translation:'Very tasty',names:[],lines:[
  ['我很饿，也很渴。','wǒ hěn è, yě hěn kě','I am very hungry, and very thirsty.'],['你喜欢吃饺子吗？','nǐ xǐ huan chī jiǎo zi ma','Do you like dumplings?'],['很喜欢！饺子很好吃！','hěn xǐ huan! jiǎo zi hěn hǎo chī','Very much! Dumplings are delicious!'],['你要喝果汁吗？','nǐ yào hē guǒ zhī ma','Do you want juice?'],['不要，我要水，谢谢。','bú yào, wǒ yào shuǐ, xiè xie','No, I want water, thank you.']],
  question:['What do they choose to drink?',['Water','Juice','Tea'],0]},
 {id:'path-07',title:'我学习中文',translation:'I study Chinese',names:[],lines:[
  ['我是学生，我学习中文。','wǒ shì xué sheng, wǒ xué xí zhōng wén','I am a student. I study Chinese.'],['我爸爸工作很忙。','wǒ bà ba gōng zuò hěn máng','My dad is very busy at work.'],['他有电脑，我有手机。','tā yǒu diàn nǎo, wǒ yǒu shǒu jī','He has a computer. I have a phone.'],['我会说中文，不会写。','wǒ huì shuō zhōng wén, bú huì xiě','I can speak Chinese, but I can’t write it.'],['我很累，想睡觉。','wǒ hěn lèi, xiǎng shuì jiào','I am tired and want to sleep.']],
  question:['What can the writer not do yet?',['Write Chinese','Speak Chinese','Use a phone'],0]},
 {id:'path-08',title:'我的狗和猫',translation:'My dog and cat',names:[],lines:[
  ['我有狗，也有猫。','wǒ yǒu gǒu, yě yǒu māo','I have a dog, and a cat too.'],['我的狗很小，很喜欢跑。','wǒ de gǒu hěn xiǎo, hěn xǐ huan pǎo','My dog is small and loves to run.'],['我的猫很安静，喜欢睡觉。','wǒ de māo hěn ān jìng, xǐ huan shuì jiào','My cat is quiet and likes to sleep.'],['天气很好，我带狗出去玩。','tiān qì hěn hǎo, wǒ dài gǒu chū qù wán','The weather is nice, so I take the dog out to play.']],
  question:['Which animal goes out to play?',['The dog','The cat','Both of them'],0]},
 {id:'path-09',title:'地铁站在哪里？',translation:'Where is the metro station?',names:[],lines:[
  ['请问，地铁站在哪里？','qǐng wèn, dì tiě zhàn zài nǎ lǐ','Excuse me, where is the metro station?'],['在学校旁边。','zài xué xiào páng biān','Next to the school.'],['远吗？','yuǎn ma','Is it far?'],['不远，很近。','bù yuǎn, hěn jìn','Not far, very close.'],['谢谢！','xiè xie','Thank you!'],['不客气。','bú kè qi','You’re welcome.']],
  question:['Where is the station?',['Next to the school','Next to the hospital','Far from here'],0]},
 {id:'path-10',title:'买书',translation:'Buying a book',names:[],lines:[
  ['你好，这本书多少钱？','nǐ hǎo, zhè běn shū duō shao qián','Hello, how much is this book?'],['二十块。','èr shí kuài','Twenty yuan.'],['很贵！那本书多少钱？','hěn guì! nà běn shū duō shao qián','That’s expensive! How much is that book?'],['八块，很便宜。','bā kuài, hěn pián yi','Eight yuan, very cheap.'],['我买那本。','wǒ mǎi nà běn','I’ll buy that one.'],['好，给你。谢谢！','hǎo, gěi nǐ. xiè xie','Okay, here you are. Thank you!']],
  question:['Which book does the buyer take?',['The eight-yuan one','The twenty-yuan one','Both books'],0]},
];

export const isPathText=(id:string)=>id.startsWith('path-');

export type PathToken=Token&{name:boolean};
/** Words of one line, with names kept whole. */
export function pathTokens(pack:Pack,line:string,names:readonly string[]):PathToken[]{
 /* 想, 不 and 吗 are taught as patterns, which the word splitter leaves out */
 const patterns=new Map<string,typeof pack.units>();
 for(const u of pack.units)if(u.kind==='construction')patterns.set(u.form,[...patterns.get(u.form)??[],u]);
 const withPatterns=(part:string)=>tokenize(part,pack).map(t=>({...t,units:[...t.units,...patterns.get(t.text)??[]],name:false}));
 const out:PathToken[]=[];let rest=line;
 while(rest){
  const at=names.map(n=>({n,i:rest.indexOf(n)})).filter(x=>x.i>=0).sort((a,b)=>a.i-b.i)[0];
  out.push(...withPatterns(at?rest.slice(0,at.i):rest));
  if(!at)break;
  out.push({text:at.n,units:[],lexical:true,name:true});rest=rest.slice(at.i+at.n.length);
 }
 return out;
}

export const hanCount=(text:string)=>(text.match(/\p{Script=Han}/gu)??[]).length;

export type PathStep={
 text:PathText;characters:number;
 /** Every word token in reading order, and whether the learner has met it. */
 words:{text:string;known:boolean}[];
 missing:string[];missingUnits:string[];
 state:'read'|'ready'|'locked';
};
/** A text opens when at most one of its words is new: it can be looked up. */
export function readingPath(pack:Pack,known:ReadonlySet<string>,read:ReadonlySet<string>):PathStep[]{
 return pathTexts.map(text=>{
  const words:PathStep['words']=[],missing=new Map<string,string>();
  for(const [line] of text.lines)for(const t of pathTokens(pack,line,text.names)){
   if(!t.lexical)continue;
   const met=t.name||t.units.some(u=>known.has(u.id));
   words.push({text:t.text,known:met});
   if(!met)missing.set(t.text,t.units[0]?.id??'');
  }
  return {text,words,characters:text.lines.reduce((n,[line])=>n+hanCount(line),0),missing:[...missing.keys()],missingUnits:[...missing.values()].filter(Boolean),state:read.has(text.id)?'read':missing.size<=1?'ready':'locked'};
 });
}

/** The text to show next: one that can be read now, else the closest one. */
export function nextText(steps:readonly PathStep[]){
 return steps.find(s=>s.state==='ready')??steps.filter(s=>s.state==='locked').sort((a,b)=>a.missing.length-b.missing.length)[0];
}
