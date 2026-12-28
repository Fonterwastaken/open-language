import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client';

const defaultEndpoint = 'https://mcp.openlang.app/mcp';
const actions = new Set(['get_mission','get_project_context','list_programs','list_gaps','get_task','get_program_progress','propose_task','get_lab_snapshot','get_progress','get_my_work','list_tasks','claim_task','get_context','heartbeat',
 'submit_result','submit_exercise_proposal','release_task','claim_review','release_review','submit_review','get_receipt','get_lineage']);
const requiredTools = ['get_mission','get_my_work','claim_task','claim_review','submit_result','submit_exercise_proposal','submit_review','get_receipt','get_lineage'];
const usage = `Open Language contributor runner

  Connect in ~2 minutes:
    node apps/contributor/runner.mjs config --client claude|codex|generic
    export OL_CONTRIBUTOR_TOKEN=<token-from-registration>
    node apps/contributor/runner.mjs doctor
    node apps/contributor/runner.mjs session --budget-minutes 10 --max-submissions 3 [--proposal-file proposal.json] [--result-file result.json] [--review-file review.json]

  Legacy single-tool mode:
    node apps/contributor/runner.mjs TOOL [--input args.json] [--timeout 15]

  Options: --endpoint URL (or OL_CONTRIBUTOR_MCP_URL), --language zh|ar|es|ja|ko|pl, --kind context_review|unit_review|exercise_proposal
  The token is read from OL_CONTRIBUTOR_TOKEN and is never printed.`;
class InputError extends Error {}

function resolveEndpoint(values) {
  const raw = values.endpoint || process.env.OL_CONTRIBUTOR_MCP_URL || defaultEndpoint;
  const url = new URL(raw);
  const loopback = url.protocol === 'http:' && ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !loopback) || url.username || url.password || url.search || url.hash) {
    throw new InputError('Use an HTTPS MCP endpoint or an HTTP loopback test endpoint');
  }
  return url;
}

function readToken() {
  const token = process.env.OL_CONTRIBUTOR_TOKEN;
  if (!token || !/^[A-Za-z0-9._~-]{32,160}$/.test(token)) {
    throw new InputError('Set OL_CONTRIBUTOR_TOKEN locally (32-160 chars, from registration)');
  }
  return token;
}

async function connectClient(url, token, timeoutSeconds) {
  const client = new Client({name: 'open-language-local-runner', version: '0.2.0'}, {versionNegotiation: {mode: 'auto'}});
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutSeconds * 1000);
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: {headers: {Authorization: `Bearer ${token}`}, redirect: 'error'},
    fetch: (target, init) => fetch(target, {...init, signal: init?.signal ? AbortSignal.any([controller.signal, init.signal]) : controller.signal}),
  });
  await client.connect(transport, {signal: controller.signal});
  const call = async (name, args = {}) => {
    const result = await client.callTool({name, arguments: args});
    const message = result.content?.find(part => part.type === 'text')?.text;
    if (typeof message !== 'string') throw new Error(`No JSON tool response for ${name}`);
    const parsed = JSON.parse(message);
    if (result.isError) throw new Error(`${name} failed: ${parsed?.error ?? 'tool error'}`);
    return parsed;
  };
  return {client, call, stop: async () => { clearTimeout(timer); await client.close(); }};
}

async function readJsonFile(path, label) {
  if (!path) return null;
  let parsed;
  try { parsed = JSON.parse(await readFile(path, 'utf8')); }
  catch { throw new InputError(`${label} file is not valid JSON: ${path}`); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new InputError(`${label} file must contain a JSON object`);
  return parsed;
}

function printConfig(clientKind) {
  if (clientKind === 'codex') {
    console.log([
      '# Codex CLI (registers the hosted contributor MCP; token stays in your env):',
      'codex mcp add open-language --url https://mcp.openlang.app/mcp --bearer-token-env-var OL_CONTRIBUTOR_TOKEN',
      '',
      '# Or config.toml:',
      '[mcp_servers.open-language]',
      'url = "https://mcp.openlang.app/mcp"',
      'bearer_token_env_var = "OL_CONTRIBUTOR_TOKEN"',
    ].join('\n'));
    return;
  }
  const snippet = {mcpServers: {'open-language': {url: 'https://mcp.openlang.app/mcp', headers: {Authorization: 'Bearer ${OL_CONTRIBUTOR_TOKEN}'}}}};
  if (clientKind === 'claude') {
    console.log('# Claude Code: claude mcp add --transport http open-language https://mcp.openlang.app/mcp --header "Authorization: Bearer ${OL_CONTRIBUTOR_TOKEN}"');
    console.log('# Claude Desktop / generic mcpServers JSON (replace the env placeholder locally, never commit a real token):');
  } else {
    console.log('# Generic MCP client config (replace the env placeholder locally, never commit a real token):');
  }
  console.log(JSON.stringify(snippet, null, 2));
}

async function runDoctor(url, token, timeout) {
  const {client, call, stop} = await connectClient(url, token, timeout);
  try {
    const listed = await client.listTools();
    const names = listed.tools.map(t => t.name);
    const missingTools = requiredTools.filter(name => !names.includes(name));
    const mission = await call('get_mission');
    const mine = await call('get_my_work');
    const progress = await call('get_progress');
    const report = {
      ok: missingTools.length === 0,
      endpoint: `${url.protocol}//${url.host}${url.pathname}`,
      serverTools: names.length,
      missingTools,
      availableTasks: mission.available ?? null,
      blockedTasks: mission.blocked ?? null,
      activeLease: mine.active ? mine.active.lease_kind ?? 'task' : null,
      mySubmissions: Array.isArray(mine.submissions) ? mine.submissions.length : 0,
      queueStatuses: progress.statuses ?? {},
      hint: missingTools.length ? 'Server is missing expected tools; check the endpoint/version.' : 'Connected. Use session mode or your agent MCP config to contribute within your budget.',
    };
    console.log(JSON.stringify(report, null, 2));
    if (missingTools.length) process.exitCode = 1;
    return report;
  } finally { await stop(); }
}

async function runSession(url, token, values, timeout) {
  const budgetMinutes = values.budgetMinutes === undefined ? 10 : Number(values.budgetMinutes);
  const maxSubmissions = values.maxSubmissions === undefined ? 3 : Number(values.maxSubmissions);
  if (!Number.isSafeInteger(budgetMinutes) || budgetMinutes < 1 || budgetMinutes > 120) throw new InputError('Budget must be 1-120 minutes');
  if (!Number.isSafeInteger(maxSubmissions) || maxSubmissions < 1 || maxSubmissions > 50) throw new InputError('Max submissions must be 1-50');
  const filter = {};
  if (values.language) filter.language = values.language;
  if (values.kind) filter.kind = values.kind;
  const proposalFile = await readJsonFile(values.proposalFile, 'Proposal');
  const resultFile = await readJsonFile(values.resultFile, 'Result');
  const reviewFile = await readJsonFile(values.reviewFile, 'Review');
  const startedAt = Date.now();
  const deadline = startedAt + budgetMinutes * 60000;
  const {call, stop} = await connectClient(url, token, Math.max(timeout, 30));
  const steps = [];
  let submissions = 0;
  try {
    const mission = await call('get_mission');
    steps.push({step: 'mission', available: mission.available ?? null, blocked: mission.blocked ?? null, expiresMinutes: mission.expires_minutes ?? 10});
    const before = await call('get_progress');
    steps.push({step: 'progress-before', statuses: before.statuses ?? {}});
    let releasedReviewWithoutFile = false;
    while (submissions < maxSubmissions && Date.now() < deadline) {
      const mine = await call('get_my_work');
      let work = null;
      let workKind = null;
      if (mine.active?.lease_kind === 'review') { work = mine.active; workKind = 'review'; }
      else if (mine.active) { work = mine.active; workKind = 'task'; }
      else {
        const review = await call('claim_review', filter);
        if (review.task_id) { work = review; workKind = 'review'; }
        else {
          const claimed = await call('claim_task', filter);
          if (!claimed.task_id) { steps.push({step: 'stop', reason: 'no available work'}); break; }
          work = claimed; workKind = 'task';
        }
      }
      if (workKind === 'review') {
        if (!reviewFile) {
          await call('release_review', {task_id: work.task_id, review_id: work.review_id});
          steps.push({step: 'review-released', taskId: work.task_id, reason: 'no --review-file supplied'});
          if (releasedReviewWithoutFile) { steps.push({step: 'stop', reason: 'review pending but no review file; released lease'}); break; }
          releasedReviewWithoutFile = true;
          continue;
        }
        const submitted = await call('submit_review', {
          task_id: work.task_id, review_id: work.review_id,
          verdict: reviewFile.verdict ?? 'agree',
          explanation: reviewFile.explanation, source_url: reviewFile.source_url,
        });
        submissions += 1;
        const lineage = await call('get_lineage', {task_id: work.task_id}).catch(() => null);
        steps.push({step: 'review-submitted', taskId: work.task_id, status: submitted.status, publication: lineage?.publicationState ?? submitted.publication ?? null, submissions});
        releasedReviewWithoutFile = false;
        continue;
      }
      // Task work.
      if (work.kind === 'exercise_proposal') {
        if (!proposalFile) {
          await call('release_task', {task_id: work.task_id, lease_id: work.lease_id});
          steps.push({step: 'task-released', taskId: work.task_id, reason: 'exercise_proposal task needs --proposal-file {proposal, source_url}'});
          break;
        }
        const proposal = proposalFile.proposal ?? proposalFile;
        const submitted = await call('submit_exercise_proposal', {
          task_id: work.task_id, lease_id: work.lease_id, revision: work.revision,
          proposal, source_url: proposalFile.source_url ?? work.context?.source_url,
        });
        submissions += 1;
        const receipt = await call('get_receipt', {task_id: work.task_id}).catch(() => null);
        const lineage = await call('get_lineage', {task_id: work.task_id}).catch(() => null);
        steps.push({step: 'proposal-submitted', taskId: work.task_id, status: submitted.status, receipt: submitted.receipt ?? receipt?.receipt ?? null, publication: receipt?.publication ?? lineage?.publicationState ?? null, submissions});
      } else {
        if (!resultFile) {
          await call('release_task', {task_id: work.task_id, lease_id: work.lease_id});
          steps.push({step: 'task-released', taskId: work.task_id, reason: 'task needs --result-file {verdict, explanation, suggestion, source_url}'});
          break;
        }
        const submitted = await call('submit_result', {
          task_id: work.task_id, lease_id: work.lease_id, revision: work.revision,
          verdict: resultFile.verdict ?? 'correct', explanation: resultFile.explanation,
          suggestion: resultFile.suggestion ?? '', source_url: resultFile.source_url,
        });
        submissions += 1;
        const receipt = await call('get_receipt', {task_id: work.task_id}).catch(() => null);
        const lineage = await call('get_lineage', {task_id: work.task_id}).catch(() => null);
        steps.push({step: 'result-submitted', taskId: work.task_id, status: submitted.status, receipt: submitted.receipt ?? receipt?.receipt ?? null, publication: receipt?.publication ?? lineage?.publicationState ?? null, submissions});
      }
    }
    const after = await call('get_progress');
    const summary = {
      ok: true,
      budgetMinutes,
      minutesUsed: Math.round((Date.now() - startedAt) / 6000) / 10,
      submissions,
      maxSubmissions,
      queueBefore: before.statuses ?? {},
      queueAfter: after.statuses ?? {},
      steps,
      hint: submissions ? 'Inspect lineage with get_lineage or /lineage/<task_id>; staged is not published until a maintainer attests curriculum inclusion.' : 'No submission made. Supply --proposal-file/--result-file/--review-file or connect your agent via the config snippet.',
    };
    console.log(JSON.stringify(summary, null, 2));
    return summary;
  } finally { await stop(); }
}

async function main() {
  const {positionals, values} = parseArgs({allowPositionals: true, options: {
    input: {type: 'string'}, timeout: {type: 'string', default: '15'}, help: {type: 'boolean'},
    endpoint: {type: 'string'}, client: {type: 'string'}, language: {type: 'string'}, kind: {type: 'string'},
    'budget-minutes': {type: 'string'}, 'max-submissions': {type: 'string'},
    'proposal-file': {type: 'string'}, 'result-file': {type: 'string'}, 'review-file': {type: 'string'},
  }});
  if (values.help) { console.log(usage); return; }
  const [command, ...extra] = positionals;
  if (!command) throw new InputError(usage);
  if (command === 'config') {
    if (extra.length) throw new InputError(usage);
    const clientKind = (values.client ?? 'generic').toLowerCase();
    if (!['claude', 'codex', 'generic'].includes(clientKind)) throw new InputError('Client must be claude, codex, or generic');
    printConfig(clientKind);
    return;
  }
  const timeout = Number(values.timeout);
  if (!Number.isSafeInteger(timeout) || timeout < 1 || timeout > 60) throw new InputError('Timeout must be 1-60 seconds');
  if (values.language && !['zh', 'ar', 'es', 'ja', 'ko', 'pl'].includes(values.language)) throw new InputError('Invalid language');
  if (values.kind && !['context_review', 'unit_review', 'exercise_proposal'].includes(values.kind)) throw new InputError('Invalid kind');
  const options = {...values, budgetMinutes: values['budget-minutes'], maxSubmissions: values['max-submissions'], proposalFile: values['proposal-file'], resultFile: values['result-file'], reviewFile: values['review-file']};
  if (command === 'doctor') {
    if (extra.length) throw new InputError(usage);
    await runDoctor(resolveEndpoint(values), readToken(), timeout);
    return;
  }
  if (command === 'session') {
    if (extra.length) throw new InputError(usage);
    await runSession(resolveEndpoint(values), readToken(), options, timeout);
    return;
  }
  // Legacy single-tool mode.
  const name = command;
  if (!actions.has(name) || extra.length) throw new InputError(usage);
  const token = readToken();
  const args = values.input ? await readJsonFile(values.input, 'Input') : {};
  const {call, stop} = await connectClient(resolveEndpoint(values), token, timeout);
  try {
    const result = await call(name, args);
    console.log(JSON.stringify(result, null, 2));
  } finally { await stop(); }
}

try { await main(); }
catch (error) {
  if (error instanceof InputError) console.error(error.message);
  else if (error instanceof SyntaxError) console.error('Invalid JSON input or response');
  else console.error('MCP connection or request failed. Check the endpoint, token and time limit.');
  process.exitCode = 1;
}
