/** A deliberately narrow draft contract. Valid structure is never a statement
 * of linguistic quality, independent review, source rights or publication. */
const plain=(s,min,max)=>typeof s==='string'&&s.trim().length>=min&&s.length<=max&&!/[\u0000-\u001f\u007f]/u.test(s);
const normal=s=>s.normalize('NFKC').trim().replace(/[\p{P}\s]/gu,'').toLowerCase();
export function validateExerciseProposal(context,proposal){
 const spec=context?.proposal_spec;
 if(!spec||!['synthetic','confirmed'].includes(spec.rights_status)||!plain(spec.competency_id,1,100)||!['recall','construct'].includes(spec.exercise_type)||!plain(spec.canonical_answer,1,160))return 'Task has no approved proposal specification';
 if(!normal(spec.canonical_answer))return 'Task has no valid canonical answer';
 if(!proposal||typeof proposal!=='object'||Array.isArray(proposal)||Object.keys(proposal).length!==5||!['competency_id','exercise_type','prompt','answers','explanation'].every(k=>Object.hasOwn(proposal,k)))return 'Invalid proposal fields';
 if(proposal.competency_id!==spec.competency_id||proposal.exercise_type!==spec.exercise_type)return 'Proposal does not match the assigned competency and exercise type';
 if(!plain(proposal.prompt,3,300)||!plain(proposal.explanation,15,1000)||!Array.isArray(proposal.answers)||proposal.answers.length<1||proposal.answers.length>5||!proposal.answers.every(a=>plain(a,1,160)))return 'Invalid prompt, answer or explanation';
 const answers=proposal.answers.map(normal);
 if(answers.some(a=>!a)||new Set(answers).size!==answers.length||answers[0]!==normal(spec.canonical_answer))return 'Use the specified canonical answer first and distinct optional alternatives';
 // For Hanzi and other non-Latin script prompts, catch exact answer leakage;
 // for Latin answers use a whole-token comparison to avoid substring matches.
 const prompt=proposal.prompt.normalize('NFKC').toLowerCase();
 for(const answer of proposal.answers){
  const target=answer.normalize('NFKC').trim().toLowerCase();
  const regex=new RegExp('(^|[^\\p{L}\\p{N}])'+target.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^\\p{L}\\p{N}])','u');
  if(/[^\p{Script=Latin}\p{P}\s\p{N}]/u.test(target)?normal(prompt).includes(normal(target)):regex.test(prompt))return 'Prompt reveals an accepted answer';
 }
 return null;
}
