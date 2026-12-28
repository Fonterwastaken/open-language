// Recording targets, not generated or reviewed audio. Held-out lab texts are excluded.
export function appendPracticeAudio(pack,targets,lab){
 const norm=s=>s.normalize('NFKC').replace(/[\p{P}\s]/gu,'');
 const hidden=new Set([...lab.tones,...lab.phonemes,...lab.listening].filter(r=>r.includes('assessment')).map(r=>norm(r[1])));
 const seen=new Set(targets.map(t=>t.text.normalize('NFC')));
 const pinyin=new Map(pack.units.filter(u=>u.transliteration&&/^[\p{Script=Han}]+$/u.test(u.form)&&u.kind!=='grapheme').map(u=>[u.form,u.transliteration]));
 for(const [w,p] of [['小明','xiǎo míng'],['小红','xiǎo hóng'],['小兰','xiǎo lán'],['小雨','xiǎo yǔ'],['小雪','xiǎo xuě'],['怎么样','zěn me yàng'],['明白','míng bai'],['认识','rèn shi']])pinyin.set(w,p);
 const words=[...pinyin.keys()].sort((a,b)=>b.length-a.length);
 function transcription(text){const out=[];for(let s of text.match(/[\p{Script=Han}]+/gu)??[]){while(s){const w=words.find(w=>s.startsWith(w));if(!w)return undefined;out.push(pinyin.get(w));s=s.slice(w.length)}}return out.join(' ')}
 for(const e of pack.exercises){if(e.partition==='assessment'||e.guidedStage||e.type!=='construct'&&!e.id.startsWith('immersion.bank-expanded.')&&!e.id.startsWith('r47.lexical-context.')&&!e.id.startsWith('r47b.lexical-context.')&&!e.id.startsWith('r65.lexical-context.')&&!e.id.startsWith('r74.lexical-context.')&&!e.id.startsWith('r79.lexical-context.'))continue;for(const [kind,text] of [['answer',e.immersiveCue?e.prompt.split('\n')[0].replace('___',e.answers[0]):e.answers[0]],['partner',e.scenario?.partner],['reaction',e.scenario?.reaction]]){if(!text||seen.has(text.normalize('NFC'))||hidden.has(norm(text)))continue;const citationPinyin=transcription(text);if(!citationPinyin)continue;seen.add(text.normalize('NFC'));targets.push({id:'audio.practice.'+e.id+'.'+kind,text,citationPinyin,kind:'utterance',sourceId:e.id})}}
 return targets;
}
