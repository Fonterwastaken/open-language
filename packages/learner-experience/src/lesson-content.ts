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
};

/** Everything a lesson says aloud, so the build can give it a recording. */
export const lessonAudio:readonly string[]=[...new Set([
 '妈','麻','马','骂','人','口','木',
 ...Object.values(scenes).flatMap(scene=>scene.turns.flatMap(turn=>[...(turn.say?[turn.say[0]]:[]),...turn.replies])),
])];
