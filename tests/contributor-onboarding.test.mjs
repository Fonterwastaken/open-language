import test from 'node:test';
import assert from 'node:assert/strict';
import {contributorPage,onboardingScript} from '../deploy/contributor/onboarding.mjs';
test('contributor page distinguishes the local demo from invitation-only hosted work and escapes untrusted counts',()=>{
 const fixture={statuses:{available:7,review:2,accepted:1,leased:1,quarantined:1,rejected:0,'<img src=x onerror=alert(1)>':10},languages:[{language:'zh',status:'available',count:7},{language:'ar',status:'review',count:'<script>bad()</script>'}]};
 const html=contributorPage(fixture);
 assert.match(html,/Invitation-only pilot/);assert.match(html,/Start without an account or API key/);
 assert.match(html,/Staged reports/);assert.match(html,/Request an invitation/);
 assert.match(html,/not verified or published/);assert.match(html,/\bOL_CONTRIBUTOR_TOKEN\b/);
 assert.doesNotMatch(html,/<form action="https:\/\/mcp\.openlang\.app\/register"/);assert.doesNotMatch(html,/onerror=|<script>bad/);
 assert.match(contributorPage(fixture,{registrationOpen:true}),/<form action="https:\/\/mcp\.openlang\.app\/register"/);
 const paused=contributorPage(fixture,{registrationOpen:true,paused:true});
 assert.match(paused,/Contributions paused/);assert.doesNotMatch(paused,/<form action="https:\/\/mcp\.openlang\.app\/register"/);
 assert.match(onboardingScript,/navigator.clipboard.writeText/);
});
