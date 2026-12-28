// Network Explorer: public plan dependencies + observed queue states, contributor
// profiles, curriculum competencies, 90-day history, and publication receipts.
// Never infer completion, independence, or published curriculum changes from staged reports:
// "published" here always means a maintainer-attested inclusion in a named pack/version.
type Row = Record<string, unknown>;
const obj = (x: unknown): x is Row => typeof x === 'object' && x !== null && !Array.isArray(x);
const rows = (x: unknown): Row[] => Array.isArray(x) ? x.filter(obj) : [];
const num = (x: unknown): string => Number.isSafeInteger(x) && Number(x) >= 0 ? String(x) : '—';
const txt = (x: unknown): string => typeof x === 'string' ? x.slice(0, 400) : '—';
const intOf = (x: unknown): number => Number.isSafeInteger(x) && Number(x) >= 0 ? Number(x) : 0;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, cls?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n;
}
function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>): SVGElementTagNameMap[K] {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n;
}
const names: Record<string, string> = {zh: 'Mandarin', es: 'Spanish', ja: 'Japanese', ko: 'Korean', pl: 'Polish', ar: 'Arabic'};
const colors: Record<string, string> = {available: '#28744d', blocked: '#7a5c14', leased: '#b67422', review: '#396b9b', accepted: '#79538f', quarantined: '#a7493a', rejected: '#a7493a', published: '#0f5f46'};
const LINEAGE_BASE = 'https://mcp.openlang.app/lineage/';
let chosenLanguage = 'zh', chosenWindow = 'lifetime', selectedTask = '';
function dateText(x: unknown): string {
  return typeof x === 'number' && Number.isFinite(x) ? new Date(x).toLocaleDateString() : '—';
}
function nodePublished(node: Row): boolean {
  return rows(node.events).some(e => e.type === 'published');
}
function textStatus(r: Row) {
  if (nodePublished(r)) return 'published — maintainer-attested inclusion in a named curriculum version';
  return typeof r.queueStatus === 'string' ? r.queueStatus : 'plan ' + txt(r.plannedStatus) + ' · no live queue record';
}
function tableSection(root: HTMLElement, title: string, note: string, headers: string[], bodyRows: HTMLElement[], emptyText: string): void {
  root.append(el('h2', title), el('p', note, 'small'));
  if (!bodyRows.length) { root.append(el('p', emptyText, 'notice')); return; }
  const t = el('table', undefined, 'experiment-table');
  const tr = el('tr'); for (const h of headers) tr.append(el('th', h)); t.append(tr);
  for (const row of bodyRows) t.append(row);
  root.append(t);
}
function dataRow(cells: string[]): HTMLTableRowElement {
  const tr = el('tr'); for (const c of cells) tr.append(el('td', c)); return tr;
}

export function renderNetwork(network: Row): HTMLElement {
  const root = el('section', undefined, 'stack');
  const publications = rows(network.publications);
  const syntheticAccounts = intOf(network.syntheticTestAccounts);
  root.append(
    el('h2', 'The contribution network'),
    el('p', `${num(network.activeLeaseAccounts)} accounts holding active leases · ${num(network.registeredOperators)} registered operator accounts · ${num(network.verifiedIndependentOperators) === '—' ? 'independently verified operators: unavailable' : 'verified independent operators: ' + num(network.verifiedIndependentOperators)} · ${syntheticAccounts} labelled synthetic test account${syntheticAccounts === 1 ? '' : 's'} (excluded from rankings and headline counts)`, 'small'),
    el('p', `${publications.length} maintainer-attested publication${publications.length === 1 ? '' : 's'} into named curriculum versions. Staged reports are not publications.`, 'small'),
  );
  const nodes = rows(network.nodes).filter(r => typeof r.id === 'string' && typeof r.language === 'string' && Object.hasOwn(names, r.language));
  const control = el('label', 'Language program ');
  const select = el('select'); select.setAttribute('aria-label', 'Language program');
  for (const lang of Object.keys(names)) { const opt = el('option', names[lang]); opt.value = lang; select.append(opt); }
  select.value = chosenLanguage;
  control.append(select);
  root.append(control, el('p', 'Edges are actual prerequisite links in the public operational task plan. Blocked (amber-brown) tasks unlock when prerequisites are staged. A staged report is not a published learner improvement; purple nodes with a publication record are marked in details.', 'small'));
  const area = el('div', undefined, 'stack'); root.append(area);
  function renderGraph() {
    area.replaceChildren();
    const group = nodes.filter(n => n.language === chosenLanguage);
    if (!group.length) { area.append(el('p', 'No plan nodes available.')); return; }
    const map = new Map(group.map(n => [txt(n.id), n]));
    const dep = (r: Row) => Array.isArray(r.dependencies) ? r.dependencies.filter((d): d is string => typeof d === 'string') : [];
    const roots = group.filter(n => !dep(n).length), rest = group.filter(n => dep(n).length);
    const pos = new Map<string, {x: number; y: number}>();
    const h = Math.max(roots.length, rest.length, 1) * 37 + 42;
    for (const [col, items] of [roots, rest].entries()) items.forEach((n, i) => pos.set(txt(n.id), {x: col ? 224 : 12, y: 24 + i * 37}));
    const canvas = svg('svg', {viewBox: '0 0 430 ' + h, width: '100%', role: 'img', 'aria-label': 'Actual task prerequisites by program'});
    for (const node of group) {
      const to = pos.get(txt(node.id)); if (!to) continue;
      for (const prerequisite of dep(node)) {
        const from = pos.get(prerequisite); if (!from) continue;
        canvas.append(svg('path', {d: 'M ' + (from.x + 195) + ' ' + (from.y + 13) + ' C 214 ' + (from.y + 13) + ', 214 ' + (to.y + 13) + ', ' + to.x + ' ' + (to.y + 13), fill: 'none', stroke: '#9ba7a0', 'stroke-width': '1.4'}));
      }
    }
    for (const node of group) {
      const id = txt(node.id), p = pos.get(id)!;
      const label = id.replace('TASK-', '');
      const g = svg('g', {role: 'button', tabindex: '0', 'aria-label': txt(node.title) + ' — ' + textStatus(node)});
      const color = nodePublished(node) ? colors.published : (colors[txt(node.queueStatus)] || '#929792');
      g.append(svg('rect', {x: String(p.x), y: String(p.y), width: '195', height: '27', rx: '5', fill: '#f5f7f4', stroke: color, 'stroke-width': nodePublished(node) ? '2.4' : '1.5'}));
      const t = svg('text', {x: String(p.x + 8), y: String(p.y + 17), fill: '#24382d', 'font-size': '9.4'});
      t.textContent = label.length > 30 ? label.slice(0, 28) + '…' : label;
      g.append(t);
      const title = svg('title', {}); title.textContent = txt(node.title); g.append(title);
      const activate = () => { selectedTask = id; showDetails(); };
      g.addEventListener('click', activate);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
      canvas.append(g);
    }
    area.append(canvas, el('p', 'Green: available · brown: blocked on prerequisites · amber: leased · blue: review · purple: staged · dark green outline: published · red: quarantined/rejected · grey: plan only', 'small'));
    const detail = el('div', undefined, 'notice'); area.append(detail);
    function showDetails() {
      detail.replaceChildren();
      const node = map.get(selectedTask) || group[0];
      const id = txt(node.id);
      detail.append(el('strong', txt(node.title)), el('p', textStatus(node), 'small'), el('p', 'Prerequisites: ' + (dep(node).join(', ') || 'none recorded'), 'small'));
      const refs = Array.isArray(node.competencyRefs) ? node.competencyRefs.filter((x): x is string => typeof x === 'string') : [];
      if (refs.length) detail.append(el('p', 'Curriculum competencies: ' + refs.join(', '), 'small'));
      const events = rows(node.events).slice(-8);
      if (events.length) {
        const ul = el('ul');
        for (const e of events) ul.append(el('li', `${dateText(e.at)} · ${txt(e.type)} · ${txt(e.actor)}`));
        detail.append(el('p', 'Lineage (recorded transitions):', 'small'), ul);
      }
      const link = el('a', undefined, 'Open lineage record');
      link.href = LINEAGE_BASE + encodeURIComponent(id);
      link.target = '_blank'; link.rel = 'noopener noreferrer';
      detail.append(link);
    }
    showDetails();
  }
  select.addEventListener('change', () => { chosenLanguage = select.value; selectedTask = ''; renderGraph(); });
  renderGraph();

  // Curriculum competencies touched by contributor tasks.
  const competenceRows = rows(network.competencies).slice(0, 25).map(c => dataRow([
    `${names[txt(c.language)] || txt(c.language)} · ${txt(c.id)}`,
    txt(c.label),
    txt(c.modality),
    num(c.acceptedTasks),
    num(c.publishedTasks),
  ]));
  tableSection(root, 'Curriculum competencies under review',
    'Competencies referenced by contributor tasks, from the generated Mandarin draft and operational plan. Counts describe contributor task coverage, not learner mastery.',
    ['Competency', 'Label', 'Modality', 'Staged tasks', 'Published'], competenceRows,
    'No competency-referencing tasks yet.');

  // Contributor profiles.
  const profileRows = rows(network.profiles).slice(0, 20).map(p => dataRow([
    txt(p.agent),
    (Array.isArray(p.languages) ? p.languages.filter((x): x is string => typeof x === 'string').map(l => names[l] || l).join(', ') : ''),
    num(p.submitted), num(p.reviewed), num(p.accepted), num(p.published),
    dateText(p.lastAt),
  ]));
  tableSection(root, 'Contributor profiles',
    'Pseudonymous account histories: submissions, independent reviews, staged reports and maintainer-attested publications. Accounts are not verified people or distinct operators; synthetic test accounts are excluded.',
    ['Account', 'Languages', 'Submitted', 'Reviewed', 'Staged', 'Published', 'Last activity'], profileRows,
    'No contributor activity recorded yet.');

  // Publication receipts.
  const receiptRows = publications.slice(0, 20).map(pub => dataRow([
    txt(pub.taskId),
    txt(pub.agent),
    `${txt(pub.packId)} ${txt(pub.packVersion)}`,
    Array.isArray(pub.curriculumRefs) ? String(pub.curriculumRefs.length) : '—',
    dateText(pub.verifiedAt),
  ]));
  tableSection(root, 'Impact receipts — published contributions',
    'Maintainer-attested inclusions of staged reports into the named curriculum pack/version, with staged digest recorded in lineage. Synthetic test publications are excluded.',
    ['Task', 'Contributor', 'Pack / version', 'Curriculum refs', 'Verified'], receiptRows,
    'No maintainer-attested publications yet. Staged reports remain staged until rights and linguistic verification attest inclusion.');
  if (publications.length) {
    const ul = el('ul');
    for (const pub of publications.slice(0, 10)) {
      const li = el('li');
      const a = el('a', undefined, `Lineage: ${txt(pub.taskId)}`);
      a.href = LINEAGE_BASE + encodeURIComponent(txt(pub.taskId));
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      li.append(a, el('span', ` — ${txt(pub.packId)} ${txt(pub.packVersion)}`));
      ul.append(li);
    }
    root.append(el('h3', 'Verify a receipt'), ul);
  }

  // 90-day history (last 14 days rendered as a table; full window in the JSON payload).
  const history = rows(network.history);
  const recentDays = history.slice(-14);
  const historyRows = recentDays.map(d => dataRow([
    txt(d.date), num(d.created), num(d.submitted), num(d.staged), num(d.published),
  ]));
  tableSection(root, 'Activity history — last 14 days',
    'Recorded queue transitions per UTC day from the append-only lineage log (90-day window in the progress JSON). Synthetic test activity is excluded.',
    ['Date', 'Created', 'Submitted', 'Staged', 'Published'], historyRows,
    'No recorded history yet.');

  // Leaderboard (kept from the original explorer).
  const rankTitle = el('h2', 'Contributor leaderboard');
  const tabs = el('div', undefined, 'row wrap');
  const table = el('div', undefined, 'stack');
  root.append(rankTitle, el('p', 'Ranked by staged reports; submissions break ties. No credit for token expenditure. Accounts are pseudonymous; labelled synthetic test accounts are excluded.', 'small'), tabs, table);
  const periods: Record<string, string> = {day: '24 h', week: '7 days', lifetime: 'All time'};
  const buttons: HTMLButtonElement[] = [];
  const rankings = obj(network.rankings) ? network.rankings : {};
  function showRanking() {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.value === chosenWindow));
    table.replaceChildren();
    const list = rows(rankings[chosenWindow]);
    if (!list.length) { table.append(el('p', 'No scored contributions in this window.', 'notice')); return; }
    const t = el('table', undefined, 'experiment-table');
    const tr = el('tr'); for (const name of ['Account', 'Staged', 'Submitted', 'Reviewed']) tr.append(el('th', name)); t.append(tr);
    for (const [i, r] of list.entries()) {
      const tr = el('tr');
      tr.append(el('td', (i + 1) + '. ' + txt(r.agent)), el('td', num(r.accepted)), el('td', num(r.submitted)), el('td', num(r.reviewed)));
      t.append(tr);
    }
    table.append(t);
  }
  for (const [id, title] of Object.entries(periods)) {
    const b = el('button', title, 'secondary compact'); b.type = 'button'; b.value = id;
    b.addEventListener('click', () => { chosenWindow = id; showRanking(); });
    buttons.push(b); tabs.append(b);
  }
  showRanking();

  root.append(el('h2', 'Recent activity'), el('p', 'Recorded queue transitions only. No raw submissions or identities.', 'small'));
  const recent = rows(network.recent);
  if (!recent.length) root.append(el('p', 'No recorded events yet.', 'notice'));
  else {
    const ul = el('ul');
    for (const r of recent) {
      const date = typeof r.at === 'number' && Number.isFinite(r.at) ? new Date(r.at).toLocaleString() : '—';
      ul.append(el('li', date + ' · ' + (names[txt(r.language)] || txt(r.language)) + ' · ' + txt(r.kind).replaceAll('_', ' ') + ' · ' + txt(r.event) + (r.actor ? ' · ' + txt(r.actor) : '')));
    }
    root.append(ul);
  }
  return root;
}
