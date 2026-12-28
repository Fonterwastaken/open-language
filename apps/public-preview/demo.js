import { validatePack } from '/dist/packages/language-ir/src/index.js';
import { replay, rankCandidates, evaluateDetailed, summarize, POLICY_VERSION } from '/dist/packages/learning-runtime/src/index.js';
const host=document.querySelector('#engine'), evidence=document.querySelector('#evidence');
const key='open-language-public-fixture-v1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
try {
const response=await fetch('/pack.json');
if(!response.ok) throw Error('Pack unavailable');
const pack=validatePack(await response.json());
let events=[];
try{const raw=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(raw))events=raw.filter(e=>e.packId===pack.id&&e.packVersion===pack.version&&pack.exercises.some(q=>q.id===e.exerciseId&&q.partition==='practice')).slice(-200);}catch{}
const state=()=>replay(pack,events);
function stats(){const s=summarize(pack,state()); evidence.innerHTML='<div class="evidence"><div class="stat"><strong>'+s.demonstrated+' / '+s.total+'</strong> independently demonstrated</div><div class="stat"><strong>'+s.attempts+'</strong> practice attempts</div></div><p class="fine muted">Demonstrated means two unassisted correct answers on distinct prompts; it is not delayed retention or fluency.</p>'}
function start(){host.innerHTML='<div class="lesson"><h2 style="font-size:20px">Meet two useful words</h2><div class="words">'+pack.units.map(u=>'<div class="word"><span class="hanzi" lang="zh">'+esc(u.form)+'</span>'+esc(u.gloss)+'<small>'+esc(u.transliteration)+'</small></div>').join('')+'</div><p>Use a Chinese keyboard to type characters, or reveal the answer for supported practice.</p><button class="primary" id="begin">Begin recall</button></div>';host.querySelector('#begin').onclick=next;stats()}
function next(){const s=state(), totals=summarize(pack,s);if(totals.demonstrated===totals.total){host.innerHTML='<div class="lesson"><h2>Both words independently demonstrated.</h2><p>You answered distinct practice prompts without a hint. Long-term retention and novel-context transfer have not been tested.</p><button class="secondary" id="reset">Start over</button></div>';host.querySelector('#reset').onclick=()=>{events=[];try{localStorage.removeItem(key)}catch{}start()};stats();return}
const exclusions=events.length?[events.at(-1).exerciseId]:[];
const candidate=rankCandidates(pack,s,Date.now(),exclusions)[0]??rankCandidates(pack,s,Date.now())[0];
if(!candidate){host.innerHTML='<div class="lesson"><p>No further eligible practice in this tiny fixture.</p><button class="secondary" id="reset">Start over</button></div>';host.querySelector('#reset').onclick=()=>{events=[];try{localStorage.removeItem(key)}catch{}start()};stats();return}
const q=candidate.exercise;let hints=0, started=performance.now();
host.innerHTML='<div class="lesson"><p class="reason">Engine selected: '+esc(candidate.reason)+'</p><h2 style="font-size:22px">'+esc(q.prompt)+'</h2><form id="answer"><label for="response">Your answer in Chinese characters</label><input id="response" lang="zh" autocomplete="off" required maxlength="80"><p id="aid" class="muted"></p><div class="actions"><button type="submit" class="primary">Check answer</button><button type="button" class="secondary" id="hint">Show help</button></div></form><div id="result" aria-live="polite"></div></div>';
const form=host.querySelector('form'), input=host.querySelector('input');host.querySelector('#hint').onclick=()=>{hints=1;host.querySelector('#aid').textContent=q.hint+' · '+q.answers[0]+' (supported practice)';input.focus()};
form.onsubmit=e=>{e.preventDefault();const result=evaluateDetailed(pack,q,input.value);const event={id:crypto.randomUUID(),packId:pack.id,packVersion:pack.version,exerciseId:q.id,at:Date.now(),correct:result.correct,hintsUsed:hints,durationMs:Math.round(performance.now()-started),policyVersion:POLICY_VERSION,responseForm:'hanzi',...result};events.push(event);try{localStorage.setItem(key,JSON.stringify(events.slice(-200)))}catch{}form.querySelectorAll('input,button').forEach(el=>el.disabled=true);const match=(q.errorPatterns||[]).find(p=>result.errorIds.includes(p.id));host.querySelector('#result').innerHTML='<p class="feedback">'+esc(result.correct?(hints?'Correct with help — not independent credit.':'Correct independently.'):(match?.feedback||'Not recognized by the finite answer bank.'))+'</p><p>'+esc(q.explanation)+'</p><button class="primary" id="continue">Continue</button>';host.querySelector('#continue').onclick=next;host.querySelector('#continue').focus();stats()};input.focus();stats()
}
events.length?next():start();
}catch(e){host.textContent='The demo could not load. Please refresh or open the source repository.';console.error(e)}
