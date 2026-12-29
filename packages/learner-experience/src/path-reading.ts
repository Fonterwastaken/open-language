/** The reading path: short texts that open as the learner meets their words.
 * Written by an AI and checked by the same AI against the course vocabulary.
 * No native speaker has reviewed them: draft teaching content. */
import type {Pack} from '../../language-ir/src/index.js';
import {tokenize,type Token} from './environment.js';

export type PathText={
 id:string;title:string;translation:string;
 /** How many course lessons it assumes; the test holds each text to that. */
 stage:number;
 /** A longer story, with more new words than a short text. */
 story?:boolean;
 /** Characters' names, shown with the text and never counted as words. */
 names:readonly string[];
 /** Words the text brings in itself: word, pinyin, meaning. */
 extra:readonly (readonly [string,string,string])[];
 lines:readonly (readonly [string,string,string])[];
 /** The right answer is written first. */
 questions:readonly (readonly [string,readonly [string,string,string],number])[];
};

export const pathTexts:readonly PathText[]=[
 {id:'path-01',title:'再见！再见！',translation:'The long goodbye',stage:1,names:['小明','小红'],
  extra:[],
  lines:[
  ['小明：你好！','xiǎo míng: nǐ hǎo','Xiaoming: Hello!'],
  ['小红：你好！再见！','xiǎo hóng: nǐ hǎo! zài jiàn','Xiaohong: Hi! Bye!'],
  ['小明：再见？你好！','xiǎo míng: zài jiàn? nǐ hǎo','Xiaoming: Bye? Hello!'],
  ['小红：谢谢。再见！','xiǎo hóng: xiè xie. zài jiàn','Xiaohong: Thanks. Bye!'],
  ['小明：……再见。','xiǎo míng: zài jiàn','Xiaoming: …Bye.']],
  questions:[['Who wants to keep talking?',['Xiaoming','Xiaohong','Both of them'],0]]},
 {id:'path-02',title:'对不起，我的狗',translation:'Sorry about my dog',stage:13,names:['小明','小红','豆豆'],
  extra:[['的','de','’s (my, your)'],['狗','gǒu','dog'],['包子','bāo zi','steamed bun'],['呢','ne','where is…?']],
  lines:[
  ['小红：对不起！我的狗……','xiǎo hóng: duì bu qǐ! wǒ de gǒu','Xiaohong: Sorry! My dog…'],
  ['小明：没关系。你好，豆豆！','xiǎo míng: méi guān xi. nǐ hǎo, dòu dou','Xiaoming: It’s fine. Hi, Doudou!'],
  ['小明：豆豆？我的包子呢？','xiǎo míng: dòu dou? wǒ de bāo zi ne','Xiaoming: Doudou? Where is my bun?'],
  ['小红：对不起！对不起！','xiǎo hóng: duì bu qǐ! duì bu qǐ','Xiaohong: Sorry! Sorry!'],
  ['小明：……没关系，朋友。','xiǎo míng: méi guān xi, péng you','Xiaoming: …It’s all right, friend.']],
  questions:[['What did the dog do?',['It ate Xiaoming’s bun','It ran away','It bit Xiaohong'],0]]},
 {id:'path-03',title:'你是学生吗？',translation:'Are you a student?',stage:18,names:['小明','小红'],
  extra:[['什么','shén me','what'],['吗','ma','(makes a question)'],['不','bù','no, not']],
  lines:[
  ['小红：早上好！欢迎！','xiǎo hóng: zǎo shang hǎo! huān yíng','Xiaohong: Good morning! Welcome!'],
  ['小明：早上好！你叫什么名字？','xiǎo míng: zǎo shang hǎo! nǐ jiào shén me míng zi','Xiaoming: Morning! What’s your name?'],
  ['小红：我叫小红。','xiǎo hóng: wǒ jiào xiǎo hóng','Xiaohong: I’m Xiaohong.'],
  ['小明：小红，你是学生吗？','xiǎo míng: xiǎo hóng, nǐ shì xué sheng ma','Xiaoming: Xiaohong, are you a student?'],
  ['小红：不，我是老师。','xiǎo hóng: bù, wǒ shì lǎo shī','Xiaohong: No, I’m the teacher.'],
  ['小明：……对不起，老师！','xiǎo míng: duì bu qǐ, lǎo shī','Xiaoming: …Sorry, teacher!'],
  ['小红：没关系，同学。','xiǎo hóng: méi guān xi, tóng xué','Xiaohong: That’s all right.']],
  questions:[['Who is Xiaohong?',['The teacher','A new student','A doctor'],0]]},
 {id:'path-04',title:'我的弟弟',translation:'My little brother',stage:20,names:['小明','小红','豆豆'],
  extra:[['吗','ma','(makes a question)'],['呢','ne','and…?'],['谁','shéi','who'],['狗','gǒu','dog'],['也','yě','also']],
  lines:[
  ['小明：他是我爸爸，她是我妈妈。','xiǎo míng: tā shì wǒ bà ba, tā shì wǒ mā ma','Xiaoming: This is my dad and this is my mum.'],
  ['小红：他是你哥哥吗？','xiǎo hóng: tā shì nǐ gē ge ma','Xiaohong: Is he your big brother?'],
  ['小明：是，他是医生。','xiǎo míng: shì, tā shì yī shēng','Xiaoming: Yes, he’s a doctor.'],
  ['小红：她呢？她是你姐姐吗？','xiǎo hóng: tā ne? tā shì nǐ jiě jie ma','Xiaohong: And her? Is she your big sister?'],
  ['小明：她是我妹妹。','xiǎo míng: tā shì wǒ mèi mei','Xiaoming: She’s my little sister.'],
  ['小红：他是谁？','xiǎo hóng: tā shì shéi','Xiaohong: And who is that?'],
  ['小明：他是我弟弟，豆豆。','xiǎo míng: tā shì wǒ dì di, dòu dou','Xiaoming: That’s my little brother, Doudou.'],
  ['小红：豆豆是狗！','xiǎo hóng: dòu dou shì gǒu','Xiaohong: Doudou is a dog!'],
  ['小明：他也是我家人。','xiǎo míng: tā yě shì wǒ jiā rén','Xiaoming: He’s family too.']],
  questions:[['Who is Doudou?',['A dog Xiaoming calls his brother','Xiaoming’s big brother','A classmate'],0]]},
 {id:'path-05',title:'我请客！',translation:'My treat!',stage:26,names:['小明','小红'],
  extra:[['没有','méi yǒu','don’t have'],['钱','qián','money'],['请客','qǐng kè','to treat someone'],['一个','yí gè','one']],
  lines:[
  ['小红：你想吃什么？','xiǎo hóng: nǐ xiǎng chī shén me','Xiaohong: What would you like to eat?'],
  ['小明：我想喝水。','xiǎo míng: wǒ xiǎng hē shuǐ','Xiaoming: I’ll just have water.'],
  ['小红：喝水？不想吃吗？','xiǎo hóng: hē shuǐ? bù xiǎng chī ma','Xiaohong: Water? Don’t you want to eat?'],
  ['小明：我没有钱……','xiǎo míng: wǒ méi yǒu qián','Xiaoming: I have no money…'],
  ['小红：我请客！','xiǎo hóng: wǒ qǐng kè','Xiaohong: My treat!'],
  ['小明：我想吃面条、米饭！想喝茶、喝咖啡！','xiǎo míng: wǒ xiǎng chī miàn tiáo, mǐ fàn! xiǎng hē chá, hē kā fēi','Xiaoming: I want noodles and rice! And tea and coffee!'],
  ['小红：你是一个人吗？','xiǎo hóng: nǐ shì yí gè rén ma','Xiaohong: Are you really just one person?']],
  questions:[['Why does Xiaoming ask only for water at first?',['He has no money','He is not hungry','He does not like noodles'],0]]},
 {id:'path-06',title:'很辣的饺子',translation:'Very spicy dumplings',stage:32,names:['小明','小红'],
  extra:[['这','zhè','this'],['做','zuò','to make'],['的','de','(links words)'],['只有','zhǐ yǒu','there is only'],['呢','ne','how about…?'],['好','hǎo','good']],
  lines:[
  ['小明：我很饿！','xiǎo míng: wǒ hěn è','Xiaoming: I’m so hungry!'],
  ['小红：这是我妈妈做的饺子。','xiǎo hóng: zhè shì wǒ mā ma zuò de jiǎo zi','Xiaohong: These are my mum’s dumplings.'],
  ['小明：好吃！……辣！很辣！','xiǎo míng: hǎo chī! là! hěn là','Xiaoming: Delicious! …Spicy! Very spicy!'],
  ['小红：你要水吗？','xiǎo hóng: nǐ yào shuǐ ma','Xiaohong: Do you want water?'],
  ['小明：要！要！冷水！','xiǎo míng: yào! yào! lěng shuǐ','Xiaoming: Yes! Yes! Cold water!'],
  ['小红：对不起，只有热茶。','xiǎo hóng: duì bu qǐ, zhǐ yǒu rè chá','Xiaohong: Sorry, there is only hot tea.'],
  ['小明：热茶？！不要！','xiǎo míng: rè chá? bú yào','Xiaoming: Hot tea?! No!'],
  ['小红：果汁呢？很甜。','xiǎo hóng: guǒ zhī ne? hěn tián','Xiaohong: How about juice? It’s sweet.'],
  ['小明：谢谢，你是好朋友。','xiǎo míng: xiè xie, nǐ shì hǎo péng you','Xiaoming: Thanks, you’re a good friend.']],
  questions:[['What saves him in the end?',['Juice','Hot tea','Cold water'],0]]},
 {id:'path-07',title:'起床！',translation:'Wake up!',stage:44,names:['小明','小红'],
  extra:[['今天','jīn tiān','today'],['课','kè','class'],['和','hé','and'],['了','le','(something has changed)'],['也','yě','either, also']],
  lines:[
  ['小红：小明，起床！','xiǎo hóng: xiǎo míng, qǐ chuáng','Xiaohong: Xiaoming, get up!'],
  ['小明：我很累，我想睡觉。','xiǎo míng: wǒ hěn lèi, wǒ xiǎng shuì jiào','Xiaoming: I’m tired. I want to sleep.'],
  ['小红：今天有中文课！','xiǎo hóng: jīn tiān yǒu zhōng wén kè','Xiaohong: There’s Chinese class today!'],
  ['小明：我会说中文：你好，谢谢，再见。','xiǎo míng: wǒ huì shuō zhōng wén: nǐ hǎo, xiè xie, zài jiàn','Xiaoming: I can already speak Chinese: hello, thanks, bye.'],
  ['小红：老师有早餐：包子和鸡蛋。','xiǎo hóng: lǎo shī yǒu zǎo cān: bāo zi hé jī dàn','Xiaohong: The teacher has breakfast: buns and eggs.'],
  ['小明：……我起床了！','xiǎo míng: wǒ qǐ chuáng le','Xiaoming: …I’m up!'],
  ['小红：没有包子，也没有鸡蛋。','xiǎo hóng: méi yǒu bāo zi, yě méi yǒu jī dàn','Xiaohong: There are no buns. And no eggs.'],
  ['小明：小红！！','xiǎo míng: xiǎo hóng','Xiaoming: Xiaohong!!']],
  questions:[['What gets him out of bed?',['The promise of breakfast','His love of class','His dog'],0],['Was there really breakfast?',['No, she made it up','Yes, buns and eggs','Only eggs'],0]]},
 {id:'path-s1',title:'豆豆不见了',translation:'Doudou is missing',stage:44,story:true,names:['小明','小红','豆豆'],
  extra:[['不见了','bú jiàn le','has disappeared'],['都','dōu','all'],['看','kàn','to look'],['桌子','zhuō zi','table'],['下面','xià miàn','under'],['猫','māo','cat'],['呢','ne','where is…?'],['了','le','(it happened)'],['在','zài','at, with'],['房间','fáng jiān','room'],['原来','yuán lái','so that’s why']],
  lines:[
  ['小明：小红！豆豆不见了！','xiǎo míng: xiǎo hóng! dòu dou bú jiàn le','Xiaoming: Xiaohong! Doudou is gone!'],
  ['小红：豆豆？你的狗？','xiǎo hóng: dòu dou? nǐ de gǒu','Xiaohong: Doudou? Your dog?'],
  ['小明：是！我很忙，他很饿。','xiǎo míng: shì! wǒ hěn máng, tā hěn è','Xiaoming: Yes! I was busy and he was hungry.'],
  ['小红：他喜欢吃什么？','xiǎo hóng: tā xǐ huan chī shén me','Xiaohong: What does he like to eat?'],
  ['小明：肉、鱼、鸡蛋、面包……他都喜欢。','xiǎo míng: ròu, yú, jī dàn, miàn bāo… tā dōu xǐ huan','Xiaoming: Meat, fish, eggs, bread… he likes it all.'],
  ['小红：看！桌子下面！','xiǎo hóng: kàn! zhuō zi xià miàn','Xiaohong: Look! Under the table!'],
  ['小明：是猫，不是豆豆。','xiǎo míng: shì māo, bú shì dòu dou','Xiaoming: That’s a cat, not Doudou.'],
  ['小红：我的鱼呢？！','xiǎo hóng: wǒ de yú ne','Xiaohong: Where is my fish?!'],
  ['小明：猫吃了你的鱼。','xiǎo míng: māo chī le nǐ de yú','Xiaoming: The cat ate your fish.'],
  ['小红：你妹妹有面包。她的房间呢？','xiǎo hóng: nǐ mèi mei yǒu miàn bāo. tā de fáng jiān ne','Xiaohong: Your sister has bread. What about her room?'],
  ['小明：豆豆！你在妹妹的房间！','xiǎo míng: dòu dou! nǐ zài mèi mei de fáng jiān','Xiaoming: Doudou! You’re in her room!'],
  ['妹妹：他是我的朋友。他要睡觉。','mèi mei: tā shì wǒ de péng you. tā yào shuì jiào','Sister: He is my friend. He wants to sleep.'],
  ['小明：原来他不饿……','xiǎo míng: yuán lái tā bú è','Xiaoming: So he isn’t hungry after all…']],
  questions:[['Where is Doudou?',['In the sister’s room','Under the table','Out in the street'],0],['Who ate the fish?',['The cat','Doudou','Xiaoming'],0]]},
 {id:'path-08',title:'猫和狗',translation:'The cat and the dog',stage:64,names:['豆豆','老王'],
  extra:[['外面','wài miàn','outside'],['下雨','xià yǔ','to rain'],['门','mén','door'],['了','le','(it happened)'],['看了看','kàn le kàn','had a look at'],['又','yòu','again']],
  lines:[
  ['我的狗叫豆豆，我的猫叫老王。','wǒ de gǒu jiào dòu dou, wǒ de māo jiào lǎo wáng','My dog is called Doudou and my cat is called Old Wang.'],
  ['豆豆很喜欢跑，老王很喜欢睡觉。','dòu dou hěn xǐ huan pǎo, lǎo wáng hěn xǐ huan shuì jiào','Doudou loves running. Old Wang loves sleeping.'],
  ['豆豆想出去玩。','dòu dou xiǎng chū qù wán','Doudou wants to go out and play.'],
  ['老王不想出去：外面下雨！','lǎo wáng bù xiǎng chū qù: wài miàn xià yǔ','Old Wang won’t go: it’s raining outside!'],
  ['豆豆不懂。他开门，跑出去……','dòu dou bù dǒng. tā kāi mén, pǎo chū qù','Doudou doesn’t get it. He opens the door and runs out…'],
  ['豆豆回来了，很不舒服。','dòu dou huí lái le, hěn bù shū fu','Doudou comes back feeling awful.'],
  ['老王看了看他，又睡觉了。','lǎo wáng kàn le kàn tā, yòu shuì jiào le','Old Wang takes one look and goes back to sleep.']],
  questions:[['Why did the cat stay in?',['It was raining','It was hungry','The door was closed'],0]]},
 {id:'path-s2',title:'旧书里的照片',translation:'The photo in the old book',stage:64,story:true,names:['小明','小红','豆豆'],
  extra:[['看','kàn','to look'],['这本','zhè běn','this (book)'],['里','lǐ','inside'],['谁','shéi','who'],['后面','hòu miàn','back'],['写着','xiě zhe','written there'],['也','yě','also'],['我们','wǒ men','we'],['书店','shū diàn','bookshop'],['老板','lǎo bǎn','shop owner'],['奶奶','nǎi nai','old lady, grandma'],['这','zhè','this'],['一个','yí gè','one, a'],['和','hé','and'],['明天','míng tiān','tomorrow'],['以前','yǐ qián','long ago']],
  lines:[
  ['小红：看！这本旧书里有照片。','xiǎo hóng: kàn! zhè běn jiù shū lǐ yǒu zhào piàn','Xiaohong: Look! There’s a photo in this old book.'],
  ['小明：她很漂亮。她是谁？','xiǎo míng: tā hěn piào liang. tā shì shéi','Xiaoming: She’s pretty. Who is she?'],
  ['小红：我不知道。照片后面有字。','xiǎo hóng: wǒ bù zhī dào. zhào piàn hòu miàn yǒu zì','Xiaohong: I don’t know. There is writing on the back.'],
  ['照片后面写着：豆豆，我爱你。','zhào piàn hòu miàn xiě zhe: dòu dou, wǒ ài nǐ','On the back it says: Doudou, I love you.'],
  ['小明：豆豆？！我的狗也叫豆豆！','xiǎo míng: dòu dou? wǒ de gǒu yě jiào dòu dou','Xiaoming: Doudou?! My dog is called Doudou too!'],
  ['小红：我们去书店问老板！','xiǎo hóng: wǒ men qù shū diàn wèn lǎo bǎn','Xiaohong: Let’s go and ask at the bookshop!'],
  ['老板：这是一个奶奶的书。她在医院。','lǎo bǎn: zhè shì yí gè nǎi nai de shū. tā zài yī yuàn','Owner: That book belonged to an old lady. She is in hospital.'],
  ['小明和小红去医院找她。','xiǎo míng hé xiǎo hóng qù yī yuàn zhǎo tā','Xiaoming and Xiaohong go to the hospital to find her.'],
  ['奶奶：这是我！豆豆是我以前的狗。','nǎi nai: zhè shì wǒ! dòu dou shì wǒ yǐ qián de gǒu','Grandma: That’s me! Doudou was my dog long ago.'],
  ['奶奶很高兴：你能带你的豆豆来吗？','nǎi nai hěn gāo xìng: nǐ néng dài nǐ de dòu dou lái ma','She is delighted: can you bring your Doudou?'],
  ['小明：能！明天来！','xiǎo míng: néng! míng tiān lái','Xiaoming: I can! Tomorrow!']],
  questions:[['Who was the Doudou on the photo?',['The old lady’s dog','Xiaoming’s dog','The bookshop’s cat'],0],['What does the old lady ask for?',['A visit from Xiaoming’s dog','Her book back','A new photo'],0]]},
 {id:'path-09',title:'地铁站在哪里？',translation:'Where is the metro?',stage:71,names:['小红','王大爷'],
  extra:[['公园','gōng yuán','park'],['也','yě','also'],['这条','zhè tiáo','this (road)'],['里','lǐ','inside'],['每天','měi tiān','every day'],['呢','ne','where is…?'],['啊','a','ah'],['对','duì','right']],
  lines:[
  ['小红：请问，地铁站在哪里？','xiǎo hóng: qǐng wèn, dì tiě zhàn zài nǎ lǐ','Xiaohong: Excuse me, where is the metro station?'],
  ['王大爷：很近！你走这条路。','wáng dà ye: hěn jìn! nǐ zǒu zhè tiáo lù','Old Mr Wang: Very close! Take this road.'],
  ['王大爷：左边是商店，右边是公园。','wáng dà ye: zuǒ biān shì shāng diàn, yòu biān shì gōng yuán','Wang: Shops on the left, a park on the right.'],
  ['王大爷：公园里很漂亮，我每天去。','wáng dà ye: gōng yuán lǐ hěn piào liang, wǒ měi tiān qù','Wang: The park is lovely. I go every day.'],
  ['王大爷：我的狗也很喜欢公园……','wáng dà ye: wǒ de gǒu yě hěn xǐ huan gōng yuán','Wang: My dog likes the park too…'],
  ['小红：地铁站呢？','xiǎo hóng: dì tiě zhàn ne','Xiaohong: And the station?'],
  ['王大爷：啊，对！地铁站在这里，在你后面。','wáng dà ye: a, duì! dì tiě zhàn zài zhè lǐ, zài nǐ hòu miàn','Wang: Ah, yes! It’s right here, behind you.']],
  questions:[['Where was the station all along?',['Right behind her','Across the park','On the left'],0]]},
 {id:'path-10',title:'太贵了！',translation:'Too expensive!',stage:87,names:['小红'],
  extra:[['老板','lǎo bǎn','shop owner'],['看过','kàn guò','have read'],['了','le','(a change of mind)'],['等等','děng deng','wait!'],['太','tài','too']],
  lines:[
  ['小红：老板，这本书多少钱？','xiǎo hóng: lǎo bǎn, zhè běn shū duō shao qián','Xiaohong: How much is this book?'],
  ['老板：二十块。','lǎo bǎn: èr shí kuài','Owner: Twenty yuan.'],
  ['小红：太贵了！十块，好吗？','xiǎo hóng: tài guì le! shí kuài, hǎo ma','Xiaohong: Too expensive! How about ten?'],
  ['老板：十九块。','lǎo bǎn: shí jiǔ kuài','Owner: Nineteen.'],
  ['小红：十一块！','xiǎo hóng: shí yī kuài','Xiaohong: Eleven!'],
  ['老板：十八块。这本书很有意思！','lǎo bǎn: shí bā kuài. zhè běn shū hěn yǒu yì si','Owner: Eighteen. It’s a very good read!'],
  ['小红：你看过吗？','xiǎo hóng: nǐ kàn guò ma','Xiaohong: Have you read it?'],
  ['老板：没看过。','lǎo bǎn: méi kàn guò','Owner: No.'],
  ['小红：那我不买了，再见！','xiǎo hóng: nà wǒ bù mǎi le, zài jiàn','Xiaohong: Then I won’t buy it. Bye!'],
  ['老板：等等！八块！','lǎo bǎn: děng deng! bā kuài','Owner: Wait! Eight!']],
  questions:[['What price does the owner end on?',['Eight yuan','Ten yuan','Eighteen yuan'],0]]},
 {id:'path-s3',title:'护照呢？',translation:'Where is the passport?',stage:87,story:true,names:['小明','小红','豆豆'],
  extra:[['我们','wǒ men','we'],['两点','liǎng diǎn','two o’clock'],['呢','ne','where is…?'],['里','lǐ','in'],['上','shàng','on, in'],['师傅','shī fu','driver'],['那辆','nà liàng','that (car)'],['看','kàn','to look at'],['嘴','zuǐ','mouth'],['了','le','(it happened)']],
  lines:[
  ['小红：我们的飞机两点开。护照呢？','xiǎo hóng: wǒ men de fēi jī liǎng diǎn kāi. hù zhào ne','Xiaohong: Our plane leaves at two. Where’s the passport?'],
  ['小明：在我的行李里。','xiǎo míng: zài wǒ de xíng li lǐ','Xiaoming: In my luggage.'],
  ['小红：行李呢？','xiǎo hóng: xíng li ne','Xiaohong: And your luggage?'],
  ['小明：……在出租车上。','xiǎo míng: zài chū zū chē shàng','Xiaoming: …In the taxi.'],
  ['小红：什么？！快找！','xiǎo hóng: shén me? kuài zhǎo','Xiaohong: What?! Find it, quick!'],
  ['小明：师傅！请开快车！','xiǎo míng: shī fu! qǐng kāi kuài chē','Xiaoming: Driver! Please drive fast!'],
  ['师傅：去哪里？','shī fu: qù nǎ lǐ','Driver: Where to?'],
  ['小明：我不知道！那辆出租车是黑色的。','xiǎo míng: wǒ bù zhī dào! nà liàng chū zū chē shì hēi sè de','Xiaoming: I don’t know! That taxi was black.'],
  ['师傅：北京有很多黑色的车。','shī fu: běi jīng yǒu hěn duō hēi sè de chē','Driver: Beijing has a lot of black cars.'],
  ['小红：豆豆，你看什么？','xiǎo hóng: dòu dou, nǐ kàn shén me','Xiaohong: Doudou, what are you looking at?'],
  ['豆豆的嘴里是护照！','dòu dou de zuǐ lǐ shì hù zhào','The passport is in Doudou’s mouth!'],
  ['小明：好狗！机票呢？','xiǎo míng: hǎo gǒu! jī piào ne','Xiaoming: Good dog! And the tickets?'],
  ['小红：豆豆吃了。','xiǎo hóng: dòu dou chī le','Xiaohong: Doudou ate them.']],
  questions:[['Where was the passport?',['In Doudou’s mouth','In the black taxi','In the luggage'],0],['What happened to the tickets?',['The dog ate them','They are in the phone','The driver took them'],0]]},
];

export const isPathText=(id:string)=>id.startsWith('path-');

export type PathToken=Token&{name:boolean;extra?:readonly [string,string,string]};
/** Words of one line, with names and the text's own new words kept whole. */
export function pathTokens(pack:Pack,line:string,names:readonly string[],extra:PathText['extra']=[]):PathToken[]{
 /* 想, 不 and 吗 are taught as patterns, which the word splitter leaves out */
 const patterns=new Map<string,typeof pack.units>();
 for(const u of pack.units)if(u.kind==='construction')patterns.set(u.form,[...patterns.get(u.form)??[],u]);
 const withPatterns=(part:string)=>tokenize(part,pack).map(t=>({...t,units:[...t.units,...patterns.get(t.text)??[]],name:false}));
 const whole=[...names.map(form=>({form,word:undefined as PathText['extra'][number]|undefined})),...extra.map(word=>({form:word[0],word}))];
 const known=new Set(pack.units.filter(u=>['lexeme','function','morpheme'].includes(u.kind)&&Array.from(u.form).length>1).map(u=>u.form));
 const out:PathToken[]=[];let rest=line;
 while(rest){
  /* a one-character word must not cut a longer course word in two: 看 inside 好看 */
  const at=whole.map(w=>({...w,i:rest.indexOf(w.form)})).filter(x=>x.i>=0&&![...known].some(k=>k.length>x.form.length&&k.includes(x.form)&&rest.startsWith(k,x.i-k.indexOf(x.form)))).sort((a,b)=>a.i-b.i||b.form.length-a.form.length)[0];
  out.push(...withPatterns(at?rest.slice(0,at.i):rest));
  if(!at)break;
  out.push({text:at.form,units:at.word?pack.units.filter(u=>u.form===at.form):[],lexical:true,name:!at.word,extra:at.word});rest=rest.slice(at.i+at.form.length);
 }
 return out;
}

export const hanCount=(text:string)=>(text.match(/\p{Script=Han}/gu)??[]).length;

export type PathStep={
 text:PathText;characters:number;
 /** Every course word in reading order, and whether the learner has met it.
  * Names count as met; the text's own new words are not listed. */
 words:{text:string;known:boolean}[];
 missing:string[];missingUnits:string[];
 state:'read'|'ready'|'locked';
};
/** A text opens when at most one of its course words is new: it can be looked up. */
export function readingPath(pack:Pack,known:ReadonlySet<string>,read:ReadonlySet<string>):PathStep[]{
 return pathTexts.map(text=>{
  const words:PathStep['words']=[],missing=new Map<string,string>();
  for(const [line] of text.lines)for(const t of pathTokens(pack,line,text.names,text.extra)){
   if(!t.lexical||t.extra)continue;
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
