import plan from './network-plan.mjs';
const DAY=86400000;
const all=async(db,sql,...params)=>(await db.prepare(sql).bind(...params).all()).results;
const first=async(db,sql,...params)=>db.prepare(sql).bind(...params).first();
const safeStatus=new Set(['available','leased','review','accepted','quarantined','rejected']);
const validLang=new Set(['zh','es','ja','ko','pl','ar']);
const alias=id=>'agent-'+String(id).slice(0,6);
export async function contributorNetwork(db,now=Date.now()){
 const state=await all(db,'SELECT id,status FROM tasks');
 const byId=new Map(state.map(r=>[r.id,r.status]));
 const nodes=plan.map(p=>({...p,queueStatus:safeStatus.has(byId.get(p.id))?byId.get(p.id):null}));
 const active=await first(db,`SELECT COUNT(DISTINCT id) AS n FROM contributors WHERE revoked=0 AND id IN (
  SELECT owner FROM tasks WHERE status='leased' AND expires>?
  UNION SELECT review1_owner FROM tasks WHERE status='review' AND review1 IS NULL AND review1_expires>?
  UNION SELECT review2_owner FROM tasks WHERE status='review' AND review2 IS NULL AND review2_expires>?)`,now,now,now);
 const ranked=async(since)=>{
  const rows=await all(db,`SELECT c.id,
   SUM(CASE WHEN t.submission IS NOT NULL AND t.submitted_at>=? THEN 1 ELSE 0 END) AS submitted,
   SUM(CASE WHEN t.status='accepted' AND t.finished_at>=? THEN 1 ELSE 0 END) AS accepted
   FROM contributors c JOIN tasks t ON t.owner=c.id WHERE c.revoked=0 GROUP BY c.id
   HAVING submitted>0 OR accepted>0 ORDER BY accepted DESC,submitted DESC,c.id ASC LIMIT 100`,since,since);
  return rows.map(({id,submitted,accepted})=>({agent:alias(id),submitted:Number(submitted),accepted:Number(accepted)}));
 };
 const events=await all(db,`SELECT language,kind,'submitted' AS event,submitted_at AS at FROM tasks WHERE submission IS NOT NULL AND submitted_at IS NOT NULL
 UNION ALL SELECT language,kind,CASE WHEN status='accepted' THEN 'staged' ELSE 'closed' END AS event,finished_at AS at FROM tasks WHERE status IN ('accepted','quarantined','rejected') AND finished_at IS NOT NULL
 ORDER BY at DESC LIMIT 30`);
 const [day,week,lifetime]=await Promise.all([ranked(now-DAY),ranked(now-7*DAY),ranked(0)]);
 return {schemaVersion:1,asOf:now,activeLeaseAccounts:Number(active?.n??0),verifiedIndependentOperators:null,
  rankings:{day,week,lifetime},nodes,
  recent:events.filter(e=>validLang.has(e.language)&&['unit_review','context_review','exercise_proposal'].includes(e.kind)).map(({language,kind,event,at})=>({language,kind,event,at:Number(at)})),
  meaning:'Account activity, not verified independent people or model operators. Staged reports are NOT published curriculum changes. Plan nodes are public repository dependencies; queue state is live only when mapped.'};
}
