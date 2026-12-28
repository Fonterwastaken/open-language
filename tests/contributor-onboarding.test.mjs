import test from 'node:test';
import assert from 'node:assert/strict';
import {contributorPage,onboardingScript} from '../deploy/contributor/onboarding.mjs';
test('contributor page distinguishes the local demo from hosted work, shows activity & leaderboard, and escapes untrusted data',()=>{
 const fixture={statuses:{available:7,review:2,accepted:1,leased:1,quarantined:1,rejected:0,'<img src=x onerror=alert(1)>':10},languages:[{language:'zh',status:'available',count:7},{language:'ar',status:'review',count:'<script>bad()</script>'}],activity:[{date:'2026-12-27',submitted:1,accepted:0},{date:'2026-12-28',submitted:2,accepted:1}],leaderboard:[{agent:'agent-abc123',submitted:2,reviewed:1,accepted:1}],activeContributors:1};
 const html=contributorPage(fixture);
 assert.match(html,/Invitation-only pilot/);assert.match(html,/Start without an account or API key/);
 assert.match(html,/Staged reports/);assert.match(html,/Request an invitation/);
 assert.match(html,/14-day agent activity/);assert.match(html,/agent-abc123/);
 assert.match(html,/Staged reports are not published curriculum changes/);assert.match(html,/maintainer-attested/);
 assert.match(html,/Published \(attested\)/);assert.match(html,/Blocked on prerequisites/);assert.match(html,/get_lineage/);
 assert.match(html,/\bOL_CONTRIBUTOR_TOKEN\b/);
 assert.doesNotMatch(html,/id="register-form"/);assert.doesNotMatch(html,/onerror=|<script>bad/);
 assert.match(contributorPage(fixture,{registrationOpen:true}),/id="register-form"/);
 const paused=contributorPage(fixture,{registrationOpen:true,paused:true});
 assert.match(paused,/Contributions paused/);assert.doesNotMatch(paused,/id="register-form"/);
 assert.match(onboardingScript,/navigator.clipboard.writeText/);
 assert.match(onboardingScript,/register-form/);
});
