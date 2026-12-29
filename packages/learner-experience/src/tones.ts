/** Split written pinyin into syllables, one per character, and read the tone
 * from each tone mark. These are dictionary tones: changes in connected speech
 * are not shown. */
export type Syllable={text:string;tone:0|1|2|3|4};

const SYLLABLE=/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(iang|iong|uang|ueng|ang|eng|ong|ing|iao|ian|uai|uan|üan|ai|ei|ao|ou|an|en|er|ia|ie|iu|in|ua|uo|ui|un|üe|ue|ün|a|o|e|i|u|ü)$/;
const MARKS:Record<string,1|2|3|4>={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4};
const bare=(s:string)=>s.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g,'').normalize('NFC').toLowerCase();
const tone=(s:string):Syllable['tone']=>{for(const c of s.normalize('NFD'))if(MARKS[c])return MARKS[c];return 0};

/** Undefined when the text cannot be read as exactly `count` syllables, so the
 * caller can fall back to showing it unchanged. */
export function toneSyllables(pinyin:string,count:number):Syllable[]|undefined{
 const words=pinyin.normalize('NFC').split(/[\s'’·.,!?，。！？-]+/).filter(Boolean);
 const split=(word:number,from:number,left:number):string[]|undefined=>{
  if(word===words.length)return left===0?[]:undefined;
  if(from===words[word].length)return split(word+1,0,left);
  if(left<=0)return undefined;
  for(let end=Math.min(words[word].length,from+6);end>from;end--){
   const part=words[word].slice(from,end);
   // Inside a word a syllable starting with a, e or o is written with an apostrophe.
   if(!SYLLABLE.test(bare(part))||from>0&&/^[aeo]/.test(bare(part)))continue;
   const rest=split(word,end,left-1);
   if(rest)return [part,...rest];
  }
  return undefined;
 };
 return split(0,0,count)?.map(text=>({text,tone:tone(text)}));
}
