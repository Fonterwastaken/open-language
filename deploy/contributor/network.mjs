// Public contributor-network projection.
//
// Reads only queue state and the append-only lineage log. It never exposes raw
// submissions, task context, tokens or contributor IDs. Synthetic test
// accounts/tasks are counted separately and excluded from headline operator
// rankings. Staged acceptance is never described as publication.
import plan from './network-plan.mjs';
import {taskSupplyMetadata} from './task-supply.mjs';

const DAY = 86400000;
const all = async (db, sql, ...params) => (await db.prepare(sql).bind(...params).all()).results;
const first = async (db, sql, ...params) => db.prepare(sql).bind(...params).first();
const safeStatus = new Set(['available', 'blocked', 'leased', 'review', 'accepted', 'quarantined', 'rejected']);
const validLang = new Set(['zh', 'es', 'ja', 'ko', 'pl', 'ar']);
const PUBLIC_EVENT_TYPES = new Set(['created', 'claimed', 'submitted', 'review_submitted', 'staged', 'quarantined', 'rejected', 'published', 'curriculum_included']);
const DETAIL_KEYS = ['status', 'verdict', 'receipt', 'staged_digest', 'pack_id', 'pack_version', 'curriculum_refs', 'synthetic'];

const alias = (id, kind, label) => kind === 'synthetic-test' && typeof label === 'string' && label ? label : 'agent-' + String(id).slice(0, 6);
const isSyntheticTask = r => Number(r?.synthetic ?? 0) === 1;
const parseJson = (value, fallback) => {
  try { return value == null ? fallback : typeof value === 'string' ? JSON.parse(value) : value; }
  catch { return fallback; }
};
const publicDetail = raw => {
  const detail = parseJson(raw, {});
  const out = {};
  if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
    for (const key of DETAIL_KEYS) if (detail[key] !== undefined) out[key] = detail[key];
  }
  return out;
};
const competencyRefsOf = context => {
  const refs = [];
  if (Array.isArray(context?.competency_refs)) {
    for (const ref of context.competency_refs) {
      if (ref && typeof ref.id === 'string') refs.push({
        id: ref.id,
        label: typeof ref.label === 'string' ? ref.label : ref.id,
        modality: typeof ref.modality === 'string' ? ref.modality : null,
        prerequisites: Array.isArray(ref.prerequisites) ? ref.prerequisites.filter(x => typeof x === 'string') : []
      });
    }
  }
  const single = context?.competency_id ?? context?.proposal_spec?.competency_id;
  if (typeof single === 'string' && !refs.some(r => r.id === single)) {
    refs.push({ id: single, label: single, modality: null, prerequisites: [] });
  }
  return refs;
};

export async function contributorNetwork(db, now = Date.now()) {
  const [taskRows, contributorRows, eventRows, publicationRows] = await Promise.all([
    all(db, `SELECT id, language, kind, status, priority, revision, owner, review1_owner, review2_owner,
      submission, submitted_at, finished_at, expires, created_at, generation_source, synthetic,
      depends_on, supply_order, context FROM tasks`),
    all(db, `SELECT id, kind, label, revoked, created_at FROM contributors`),
    all(db, `SELECT e.task_id, e.actor_id, e.actor_alias, e.actor_kind, e.event_type, e.at, e.detail,
       t.language, t.kind FROM task_events e JOIN tasks t ON t.id = e.task_id
       WHERE t.synthetic = 0 ORDER BY e.at DESC, e.seq DESC LIMIT 500`),
    all(db, `SELECT p.task_id, p.pack_id, p.pack_version, p.curriculum_refs, p.source_commit,
       p.verified_by, p.verified_at, p.synthetic, t.owner FROM publications p
       JOIN tasks t ON t.id = p.task_id ORDER BY p.verified_at DESC LIMIT 100`)
  ]);

  const contributors = new Map(contributorRows.map(r => [r.id, r]));
  const contributorKind = id => contributors.get(id)?.kind ?? 'operator-unverified';
  const contributorAlias = id => {
    const c = contributors.get(id);
    return c ? alias(c.id, c.kind, c.label) : 'agent-' + String(id).slice(0, 6);
  };
  const isSyntheticContributor = id => contributorKind(id) === 'synthetic-test';
  const tasksById = new Map(taskRows.map(r => [r.id, r]));
  const acceptedIds = new Set(taskRows.filter(r => r.status === 'accepted' && !isSyntheticTask(r)).map(r => r.id));
  const depsOf = r => {
    const deps = parseJson(r.depends_on, []);
    if (Array.isArray(deps) && deps.length) return deps.filter(x => typeof x === 'string');
    const ctx = parseJson(r.context, {});
    return Array.isArray(ctx?.dependencies) ? ctx.dependencies.filter(x => typeof x === 'string') : [];
  };
  const eligible = r => depsOf(r).every(d => acceptedIds.has(d));
  const queueStatus = r => {
    if (!safeStatus.has(r.status)) return null;
    if (r.status === 'available' && !eligible(r)) return 'blocked';
    return r.status;
  };

  const eventsByTask = new Map();
  for (const e of eventRows.slice().reverse()) {
    if (!PUBLIC_EVENT_TYPES.has(e.event_type)) continue;
    const arr = eventsByTask.get(e.task_id) ?? [];
    arr.push({ type: e.event_type, at: Number(e.at), actor: e.actor_alias || 'system', actorKind: e.actor_kind ?? null, detail: publicDetail(e.detail) });
    eventsByTask.set(e.task_id, arr);
  }

  const publications = publicationRows
    .filter(p => Number(p.synthetic ?? 0) === 0 && !isSyntheticContributor(p.owner))
    .map(p => ({
      taskId: p.task_id,
      agent: contributorAlias(p.owner),
      packId: p.pack_id ?? null,
      packVersion: p.pack_version ?? null,
      curriculumRefs: parseJson(p.curriculum_refs, []),
      sourceCommit: p.source_commit ?? null,
      verifiedBy: p.verified_by ?? null,
      verifiedAt: Number(p.verified_at)
    }));
  const publishedByTask = new Map(publications.map(p => [p.taskId, p]));

  const nodesById = new Map();
  for (const p of plan) {
    const row = tasksById.get(p.id);
    nodesById.set(p.id, {
      ...p,
      queueStatus: row ? queueStatus(row) : null,
      competencyRefs: row ? competencyRefsOf(parseJson(row.context, {})).map(r => r.id) : [],
      events: eventsByTask.get(p.id) ?? []
    });
  }
  for (const row of taskRows) {
    if (nodesById.has(row.id)) continue;
    if (isSyntheticTask(row)) continue;
    const ctx = parseJson(row.context, {});
    nodesById.set(row.id, {
      id: row.id,
      program: ctx.program_id ?? null,
      language: row.language,
      title: typeof ctx.title === 'string' ? ctx.title : row.id,
      kind: row.kind,
      dependencies: depsOf(row),
      plannedStatus: null,
      queueStatus: queueStatus(row),
      competencyRefs: competencyRefsOf(ctx).map(r => r.id),
      events: eventsByTask.get(row.id) ?? []
    });
  }
  const nodes = [...nodesById.values()].filter(n => validLang.has(n.language));

  const competencyMap = new Map();
  for (const row of taskRows) {
    if (isSyntheticTask(row)) continue;
    const ctx = parseJson(row.context, {});
    for (const ref of competencyRefsOf(ctx)) {
      const key = `${row.language}:${ref.id}`;
      const entry = competencyMap.get(key) ?? {
        id: ref.id,
        label: ref.label,
        modality: ref.modality,
        language: row.language,
        prerequisites: ref.prerequisites,
        tasks: [],
        acceptedTasks: 0,
        publishedTasks: 0
      };
      entry.tasks.push(row.id);
      if (row.status === 'accepted') entry.acceptedTasks += 1;
      if (publishedByTask.has(row.id)) entry.publishedTasks += 1;
      competencyMap.set(key, entry);
    }
  }
  const competencyIds = new Set([...competencyMap.values()].map(c => c.id));
  const competencies = [...competencyMap.values()]
    .map(c => ({ ...c, prerequisites: c.prerequisites.filter(p => competencyIds.has(p)) }))
    .sort((a, b) => b.acceptedTasks - a.acceptedTasks || a.id.localeCompare(b.id))
    .slice(0, 250);

  const active = await first(db, `SELECT COUNT(DISTINCT id) AS n FROM contributors WHERE revoked = 0 AND COALESCE(kind, 'operator-unverified') <> 'synthetic-test' AND id IN (
    SELECT owner FROM tasks WHERE synthetic = 0 AND status = 'leased' AND expires > ?
    UNION SELECT review1_owner FROM tasks WHERE synthetic = 0 AND status = 'review' AND review1 IS NULL AND review1_expires > ?
    UNION SELECT review2_owner FROM tasks WHERE synthetic = 0 AND status = 'review' AND review2 IS NULL AND review2_expires > ?)`, now, now, now);

  const ranked = async since => {
    const rows = await all(db, `SELECT c.id, c.kind, c.label,
      SUM(CASE WHEN t.submission IS NOT NULL AND t.submitted_at >= ? THEN 1 ELSE 0 END) AS submitted,
      SUM(CASE WHEN t.status = 'accepted' AND t.finished_at >= ? THEN 1 ELSE 0 END) AS accepted,
      SUM(CASE WHEN t.review1 IS NOT NULL AND t.finished_at >= ? THEN 1 ELSE 0 END) AS reviewed
      FROM contributors c JOIN tasks t ON t.owner = c.id
      WHERE c.revoked = 0 AND COALESCE(c.kind, 'operator-unverified') <> 'synthetic-test' AND t.synthetic = 0
      GROUP BY c.id HAVING submitted > 0 OR accepted > 0 ORDER BY accepted DESC, submitted DESC, c.id ASC LIMIT 100`, since, since, since);
    return rows.map(r => ({ agent: alias(r.id, r.kind, r.label), submitted: Number(r.submitted), reviewed: Number(r.reviewed), accepted: Number(r.accepted) }));
  };

  const profilesById = new Map();
  const profileFor = id => {
    const c = contributors.get(id);
    if (!c || c.revoked || c.kind === 'synthetic-test') return null;
    if (!profilesById.has(id)) {
      profilesById.set(id, {
        agent: alias(c.id, c.kind, c.label),
        kind: c.kind ?? 'operator-unverified',
        submitted: 0, reviewed: 0, accepted: 0, published: 0,
        languages: [], firstAt: null, lastAt: null, history: []
      });
    }
    return profilesById.get(id);
  };
  const touch = (profile, at) => {
    if (!Number.isFinite(at)) return;
    profile.firstAt = profile.firstAt === null ? at : Math.min(profile.firstAt, at);
    profile.lastAt = profile.lastAt === null ? at : Math.max(profile.lastAt, at);
  };
  for (const row of taskRows) {
    if (isSyntheticTask(row)) continue;
    const owner = row.owner ? profileFor(row.owner) : null;
    if (owner) {
      if (row.submission != null) { owner.submitted += 1; touch(owner, Number(row.submitted_at)); }
      if (row.status === 'accepted') owner.accepted += 1;
      if (row.finished_at) touch(owner, Number(row.finished_at));
      if (row.language && !owner.languages.includes(row.language)) owner.languages.push(row.language);
    }
    for (const reviewer of [row.review1_owner, row.review2_owner]) {
      const profile = reviewer ? profileFor(reviewer) : null;
      if (profile) {
        const reviewed = reviewer === row.review1_owner ? row.review1 != null : row.review2 != null;
        if (reviewed) { profile.reviewed += 1; touch(profile, Number(row.finished_at)); }
      }
    }
  }
  for (const pub of publications) {
    const task = tasksById.get(pub.taskId);
    const profile = task?.owner ? profileFor(task.owner) : null;
    if (profile) { profile.published += 1; touch(profile, pub.verifiedAt); }
  }
  for (const e of eventRows) {
    const profile = e.actor_id ? profileFor(e.actor_id) : null;
    if (profile && PUBLIC_EVENT_TYPES.has(e.event_type)) {
      touch(profile, Number(e.at));
      if (profile.history.length < 20) profile.history.push({ taskId: e.task_id, type: e.event_type, at: Number(e.at) });
    }
  }
  const profiles = [...profilesById.values()]
    .filter(p => p.submitted + p.reviewed + p.accepted + p.published > 0)
    .sort((a, b) => b.published - a.published || b.accepted - a.accepted || b.reviewed - a.reviewed || b.submitted - a.submitted)
    .slice(0, 100);

  const recent = eventRows
    .filter(e => validLang.has(e.language) && ['submitted', 'staged', 'published', 'curriculum_included', 'quarantined', 'rejected'].includes(e.event_type))
    .slice(0, 30)
    .map(e => ({ taskId: e.task_id, language: e.language, kind: e.kind, event: e.event_type, at: Number(e.at), actor: e.actor_alias || 'system' }));

  const historyDays = [];
  const dayCounts = new Map();
  for (const e of eventRows) {
    if (!['created', 'submitted', 'staged', 'published', 'curriculum_included'].includes(e.event_type)) continue;
    const day = Math.floor(Number(e.at) / DAY);
    const key = `${day}:${e.event_type}`;
    dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
  }
  for (let d = Math.floor(now / DAY) - 89; d <= Math.floor(now / DAY); d++) {
    historyDays.push({
      date: new Date(d * DAY).toISOString().slice(0, 10),
      created: dayCounts.get(`${d}:created`) ?? 0,
      submitted: dayCounts.get(`${d}:submitted`) ?? 0,
      staged: dayCounts.get(`${d}:staged`) ?? 0,
      published: (dayCounts.get(`${d}:published`) ?? 0) + (dayCounts.get(`${d}:curriculum_included`) ?? 0)
    });
  }

  const receipts = publications.slice(0, 20).map(p => ({
    taskId: p.taskId,
    agent: p.agent,
    status: 'published',
    packId: p.packId,
    packVersion: p.packVersion,
    curriculumRefs: p.curriculumRefs,
    verifiedAt: p.verifiedAt,
    events: eventsByTask.get(p.taskId) ?? []
  }));

  const [day, week, lifetime] = await Promise.all([ranked(now - DAY), ranked(now - 7 * DAY), ranked(0)]);
  return {
    schemaVersion: 2,
    asOf: now,
    activeLeaseAccounts: Number(active?.n ?? 0),
    registeredOperators: contributorRows.filter(c => !c.revoked && c.kind !== 'synthetic-test').length,
    syntheticTestAccounts: contributorRows.filter(c => !c.revoked && c.kind === 'synthetic-test').length,
    syntheticTasks: taskRows.filter(isSyntheticTask).length,
    verifiedIndependentOperators: null,
    rankings: { day, week, lifetime },
    profiles,
    nodes,
    competencies,
    curriculumSummary: taskSupplyMetadata.curriculumSummary,
    recent,
    history: historyDays,
    publications,
    receipts,
    meaning: 'Account activity, not verified independent people or model operators. Staged reports are NOT published curriculum changes. Publication rows are operator-attested inclusions in a named pack/version and are verifiable through lineage endpoints. Synthetic test accounts and tasks are excluded from headline rankings.'
  };
}
