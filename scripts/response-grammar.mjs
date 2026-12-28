// A language-independent, bounded product of authored segment alternatives.
// This expands valid surface realizations at build time; it does not guess synonyms.
export function expandResponseGrammar(rules,limit=64){
 if(!Array.isArray(rules)||!rules.length||rules.length>16)throw Error('Invalid response grammar');
 const out=new Set();
 for(const rule of rules){
  if(!Array.isArray(rule)||!rule.length||rule.length>12)throw Error('Invalid response sequence');
  let variants=[''];
  for(const slot of rule){
   if(!Array.isArray(slot)||!slot.length||slot.length>16||slot.some(v=>typeof v!=='string'||v.length>100)||new Set(slot).size!==slot.length)throw Error('Invalid response slot');
   if(variants.length*slot.length>limit)throw Error('Response grammar expansion exceeds limit');
   variants=variants.flatMap(prefix=>slot.map(s=>prefix+s));
  }
  for(const v of variants){if(!v.trim())throw Error('Empty generated response');out.add(v);if(out.size>limit)throw Error('Too many response alternatives');}
 }
 return [...out];
}
