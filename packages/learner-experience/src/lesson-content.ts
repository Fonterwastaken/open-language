/** What a lesson needs beyond the course list: what each character is, and a
 * short scene to use the words in. Drafted and checked by an AI assistant; no
 * native-speaker or teacher review. Parts are how a character is drawn, not a
 * claim about its history. */
export type CharacterNote=readonly [pinyin:string,meaning:string,parts?:string];

export const characterNotes:Readonly<Record<string,CharacterNote>>={
 '你':['nǐ','you','亻 person + 尔'],'好':['hǎo','good','女 woman + 子 child'],'谢':['xiè','thank','讠 speech + 射'],
 '再':['zài','again'],'见':['jiàn','see'],
 '请':['qǐng','please, ask','讠 speech + 青'],'对':['duì','towards; right','又 + 寸'],'不':['bù','not'],'起':['qǐ','rise','走 walk + 己'],
 '没':['méi','not (have)','氵 water + 殳'],'关':['guān','close, concern'],'系':['xì','tie'],'客':['kè','guest','宀 roof + 各'],'气':['qì','air'],
 '我':['wǒ','I, me'],'他':['tā','he','亻 person + 也'],'她':['tā','she','女 woman + 也'],
 '们':['men','(more than one)','亻 person + 门 door'],'朋':['péng','friend','月 + 月'],'友':['yǒu','friend'],'同':['tóng','same'],
 '学':['xué','study','子 child underneath'],'家':['jiā','home, family','宀 roof + 豕 pig'],'人':['rén','person'],
 '早':['zǎo','early','日 sun + 十'],'上':['shàng','up, on'],'晚':['wǎn','late, evening','日 sun + 免'],
 '欢':['huān','happy','又 + 欠'],'迎':['yíng','welcome','辶 movement + 卬'],'姓':['xìng','surname','女 woman + 生 born'],
 '问':['wèn','ask','门 door + 口 mouth'],'题':['tí','topic','是 + 页'],
 '叫':['jiào','be called','口 mouth + 丩'],'名':['míng','name','夕 evening + 口 mouth'],'字':['zì','written word','宀 roof + 子 child'],
 '是':['shì','to be','日 sun on top'],'生':['shēng','born; student'],'老':['lǎo','old'],'师':['shī','teacher'],'医':['yī','medicine','匚 box + 矢 arrow'],
 '妈':['mā','mum','女 woman + 马 (sounds “ma”)'],'爸':['bà','dad','父 father + 巴 (sounds “ba”)'],'哥':['gē','older brother','可 + 可'],
 '姐':['jiě','older sister','女 woman + 且'],'弟':['dì','younger brother'],'妹':['mèi','younger sister','女 woman + 未'],
 '孩':['hái','child','子 child + 亥'],'子':['zǐ','child'],'中':['zhōng','middle'],'国':['guó','country','囗 wall around 玉 jade'],
 '认':['rèn','recognise','讠 speech + 人 person'],'识':['shí','know','讠 speech + 只'],'高':['gāo','tall'],'兴':['xìng','spirits'],
 '水':['shuǐ','water'],'茶':['chá','tea','艹 plants + 人 + 木 tree'],'喝':['hē','drink','口 mouth + 曷'],'想':['xiǎng','think, would like','相 over 心 heart'],
 '吗':['ma','(question)','口 mouth + 马 (sounds “ma”)'],'咖':['kā','coffee sound','口 mouth + 加'],'啡':['fēi','coffee sound','口 mouth + 非'],
 '吃':['chī','eat','口 mouth + 乞'],'米':['mǐ','rice'],'饭':['fàn','meal','饣 food + 反'],'面':['miàn','noodles, face'],'条':['tiáo','strip'],
};

/** A scene the learner answers in. `say` is heard before the reply, if anyone speaks. */
export type SceneTurn={
 what:string;
 say?:readonly [zh:string,pinyin:string,english:string];
 /** The fitting reply is written first. */
 replies:readonly [string,string,string];
};
export type Scene={title:string;turns:readonly SceneTurn[]};

export const scenes:Readonly<Record<string,Scene>>={
 'first-greeting':{title:'A new neighbour',turns:[
  {what:'Your new neighbour opens her door.',say:['你好！','nǐ hǎo','Hello!'],replies:['你好','再见','谢谢']},
  {what:'She hands you a cup of tea.',replies:['谢谢','你好','再见']},
  {what:'Time to go. She waves.',say:['再见！','zài jiàn','Goodbye!'],replies:['再见','你好','谢谢']},
 ]},
 'polite-replies':{title:'On the stairs',turns:[
  {what:'You bump into someone.',replies:['对不起','不客气','请']},
  {what:'They smile.',say:['没关系。','méi guān xi','It’s all right.'],replies:['谢谢','对不起','没关系']},
  {what:'You thank them for picking up your bag.',say:['不客气。','bú kè qi','You’re welcome.'],replies:['再见','不客气','请']},
  {what:'At the door, you let them go first.',replies:['请','没关系','对不起']},
 ]},
 'first-people':{title:'Who is who',turns:[
  {what:'Point at yourself.',replies:['我','你','他']},
  {what:'Now the person you are talking to.',replies:['你','我','她']},
  {what:'A man walks past.',replies:['他','她','我']},
  {what:'A woman waves from across the street.',replies:['她','他','你']},
 ]},
 'more-people':{title:'At a party',turns:[
  {what:'You greet a whole group.',replies:['你们','他们','朋友']},
  {what:'You talk about the people in the corner.',replies:['他们','你们','同学']},
  {what:'Introduce someone from your class.',replies:['同学','家人','朋友']},
  {what:'Your parents and your sister arrive.',replies:['家人','同学','他们']},
  {what:'And the person you spend weekends with?',replies:['朋友','家人','你们']},
 ]},
 'menu':{title:'At the café',turns:[
  {what:'The waiter asks what you want.',say:['你要什么？','nǐ yào shén me?','What do you want?'],replies:['我要面包。','我要水果。','我要茶。']},
  {what:'The bread is here. Now a drink.',say:['喝什么？','hē shén me?','What would you like to drink?'],replies:['我要果汁。','我不喝茶。','我要鸡蛋。']},
  {what:'Your tea is very hot.',say:['小心，很热。','xiǎo xīn, hěn rè.','Careful, it’s hot.'],replies:['谢谢。我要冷的。','不客气。','再见。']},
  {what:'You are leaving. The waiter says goodbye.',say:['谢谢！再见！','xiè xie! zài jiàn!','Thank you! Goodbye!'],replies:['再见！','你好！','对不起！']},
 ]},
 'directions':{title:'Asking the way',turns:[
  {what:'A passer-by asks where you are going.',say:['你去哪里？','nǐ qù nǎ lǐ?','Where are you going?'],replies:['我去商店。','我在北京。','我去里面。']},
  {what:'You ask where the shop is.',replies:['商店在哪里？','你好！','谢谢！']},
  {what:'They point across the road.',say:['在那里，前面。','zài nà lǐ, qián miàn.','It’s over there, in front.'],replies:['谢谢！','对不起！','再见！']},
  {what:'Thank them and go.',replies:['谢谢你！','没关系。','你好。']},
 ]},
 'connected-travel-1':{title:'On the platform',turns:[
  {what:'Someone asks where the platform is.',say:['请问，站台在哪里？','qǐng wèn, zhàn tái zài nǎ lǐ?','Excuse me, where is the platform?'],replies:['在那里。','我去北京。','谢谢你！']},
  {what:'You want to know which carriage.',replies:['三号车厢。','我的座位。','对不起。']},
  {what:'The train is here. Time to get on.',replies:['上车。','下车。','停车。']},
  {what:'You are on board. Thank the attendant.',say:['请坐。','qǐng zuò.','Please sit down.'],replies:['谢谢！','对不起！','再见！']},
 ]},
 'connected-actions-3':{title:'In a meeting',turns:[
  {what:'The meeting starts.',say:['开会了。','kāi huì le.','The meeting has started.'],replies:['好的。','对不起。','谢谢你。']},
  {what:'You have a question for the team.',replies:['我可以提问吗？','我可以坐吗？','我可以进吗？']},
  {what:'Your manager asks for ideas.',say:['你有什么建议？','nǐ yǒu shén me jiàn yì?','Do you have any suggestions?'],replies:['我建议检查。','我很累。','我是学生。']},
  {what:'You thank everyone.',replies:['谢谢你们！','再见！','对不起！']},
 ]},
 'connected-people-2':{title:'Who is who at work',turns:[
  {what:'Someone asks what you do.',say:['你是做什么的？','nǐ shì zuò shén me de?','What do you do?'],replies:['我是工程师。','我是老板。','我是学生。']},
  {what:'You introduce your boss.',replies:['这是我的老板。','这是我的儿子。','这是我的朋友。']},
  {what:'Someone asks where the customer is.',say:['顾客在哪里？','gù kè zài nǎ lǐ?','Where is the customer?'],replies:['在那里。','我是顾客。','我不喜欢。']},
 ]},
 'bank-people-12':{title:'Meeting the family',turns:[
  {what:'Your friend asks who the man next to you is. He is your father.',replies:['父亲','朋友','同学']},
  {what:'You tell the group the newcomer is a girl, and you do not know her name.',replies:['姑娘','先生','老师']},
  {what:'You wave at the whole room and want to say everyone.',replies:['大家','别人','自己']},
 ]},
 'bank-time-7':{title:'Running late',turns:[
  {what:'You arrive and say you have just come from work.',replies:['刚','久','永远']},
  {what:'The bus is leaving. You say there is not enough time.',replies:['来不及','来得及','突然']},
  {what:'Your friend asks why you look tired. You stayed up late last night.',replies:['熬夜','空闲','过期']},
 ]},
 'bank-food-5':{title:'Dinner out',turns:[
  {what:'The waiter brings a whole roast duck to your table.',replies:['烤鸭','海鲜','小吃']},
  {what:'Everyone raises their glasses for the toast.',say:['干杯！','gān bēi','Cheers!'],replies:['干杯','谢谢','再见']},
  {what:'Your friend says the soup smells good. You want to try it.',replies:['尝','香','炒']},
 ]},
 'bank-travel-9':{title:'Getting around',turns:[
  {what:'You need the bus, so you ask where the bus stop is.',replies:['公共汽车','地点','郊区']},
  {what:'The road is blocked and the cars are not moving.',replies:['堵车','交通','郊区']},
  {what:'At the gate you show your card to board the plane.',replies:['登机牌','地点','加油站']},
 ]},
 'bank-things-16':{title:'Tidying up',turns:[
  {what:'You want to dry your hands after washing them.',replies:['毛巾','牙膏','盒子']},
  {what:'You want to look at your hair in the glass.',replies:['镜子','沙发','瓶子']},
  {what:'You throw the empty bottle away into the bin.',replies:['垃圾桶','盒子','毛巾']},
 ]},
 'bank-body-9':{title:'Keeping fit',turns:[
  {what:'You have been running and your face is wet with sweat.',replies:['汗','脸','骨头']},
  {what:'You go to the hairdresser for a cut.',replies:['理发','跑步','锻炼']},
  {what:'The doctor tells you to take a deep breath.',replies:['呼吸','发抖','骨头']},
 ]},
 'bank-nature-10':{title:'A walk outside',turns:[
  {what:'The sky is clear and the sun is shining.',replies:['晴','阴','刮风']},
  {what:'The air is pleasant and cool after the rain.',replies:['凉快','暖和','潮湿']},
  {what:'A bird sits in the tree above you.',replies:['鸟','树','草']},
 ]},
 'bank-money-8':{title:'At the shop',turns:[
  {what:'The shop has a sale and everything is cheaper.',replies:['打折','免费','工资']},
  {what:'You are at the counter and you want to pay now.',replies:['付款','赚','欠']},
  {what:'The sample is given away for nothing.',replies:['免费','节约','花']},
 ]},
 'bank-work-18':{title:'First day at work',turns:[
  {what:'You start work at nine in the morning.',replies:['上班','加班','毕业']},
  {what:'Your boss asks you to write a short report.',replies:['报告','教室','答案']},
  {what:'The work is not finished, so you stay late at the office.',replies:['加班','上班','辞职']},
 ]},
 'bank-numbers-7':{title:'Buying in bulk',turns:[
  {what:'You buy one kilogram of apples.',replies:['公斤','公里','厘米']},
  {what:'You order two portions of rice for the table.',replies:['份','层','种']},
  {what:'The room measures twenty square metres.',replies:['平方','克','吨']},
 ]},
 'bank-describe-24':{title:'Describing a place',turns:[
  {what:'The sky over the sea is clear and bright blue.',replies:['蓝','绿','暗']},
  {what:'The box is easy to carry, so it is not heavy.',replies:['轻','厚','宽']},
  {what:'The street is very wide and has space for cars.',replies:['宽','薄','暗']},
 ]},
 'bank-feelings-26':{title:'How you feel',turns:[
  {what:'Your friend is leaving the city tomorrow and you are sad.',replies:['伤心','兴奋','骄傲']},
  {what:'You are looking forward to the trip tomorrow.',replies:['兴奋','失望','感动']},
  {what:'Your team wins the match and you feel very proud.',replies:['骄傲','懒','友好']},
 ]},
 'bank-actions-54':{title:'Asking for help',turns:[
  {what:'You ask a friend to help you carry the bags.',replies:['帮忙','告诉','看见']},
  {what:'You want to tell your friend the answer.',replies:['告诉','看见','说话']},
  {what:'You remind your friend not to forget the meeting.',replies:['提醒','邀请','推']},
 ]},
 'bank-connect-35':{title:'Linking your ideas',turns:[
  {what:'You praise the plan, but you want to add a doubt: however, ...',replies:['不过','既然','尽管']},
  {what:'You say we will go, even if it rains.',replies:['不管','既然','毕竟']},
  {what:'Since you are here already, let us start.',replies:['既然','尽管','甚至']},
 ]},
};

/** Everything a lesson says aloud, so the build can give it a recording. */
export const lessonAudio:readonly string[]=[...new Set([
 '妈','麻','马','骂','人','口','木',
 ...Object.values(scenes).flatMap(scene=>scene.turns.flatMap(turn=>[...(turn.say?[turn.say[0]]:[]),...turn.replies])),
])];
