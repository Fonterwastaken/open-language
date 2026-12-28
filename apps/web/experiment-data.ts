// Pure summarization of the public contributor progress payload.
//
// The payload comes from the authoritative progress endpoint
// (deploy/contributor/worker.mjs). This module only *reads* verified fields —
// it never invents counts. Anything missing or malformed becomes null so the
// UI can render an honest "unavailable" state instead of a fabricated zero.

export interface LanguageCount {
  language: string;
  count: number;
}

export interface LeaderboardEntry {
  agent: string;
  submitted: number;
  accepted: number;
}

export interface ProgressSummary {
  /** Non-revoked contributor accounts, not verified independent operators. */
  activeContributors: number | null;
  /** Queue totals by status (available tasks, etc.). */
  statuses: Record<string, number>;
  languagesByAvailable: LanguageCount[];
  submittedInWindow: number | null;
  acceptedInWindow: number | null;
  windowDays: number | null;
  leaderboard: LeaderboardEntry[];
  pilot: boolean;
  /** Maintainer-attested publications (non-synthetic). Null when endpoint omits them. */
  published: number | null;
  /** Labelled synthetic test accounts, excluded from headline counts. */
  syntheticTestAccounts: number | null;
  meaning: string | null;
  fetchedAt: number | null;
  network: Record<string, unknown> | null;
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function intOrNull(v: unknown): number | null {
  return Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : null;
}

export function summarizeProgress(data: unknown, fetchedAt: number | null = null): ProgressSummary | null {
  if (!isObj(data)) return null;

  const statuses: Record<string, number> = {};
  if (isObj(data.statuses)) {
    for (const [k, v] of Object.entries(data.statuses)) {
      const n = intOrNull(v);
      if (n !== null) statuses[k] = n;
    }
  }

  const languagesByAvailable: LanguageCount[] = [];
  if (Array.isArray(data.languages)) {
    for (const row of data.languages) {
      if (!isObj(row)) continue;
      const count = intOrNull(row.count);
      if (typeof row.language === 'string' && count !== null && row.status === 'available') {
        languagesByAvailable.push({ language: row.language, count });
      }
    }
    languagesByAvailable.sort((a, b) => b.count - a.count);
  }

  let submittedInWindow: number | null = null;
  let acceptedInWindow: number | null = null;
  let windowDays: number | null = null;
  if (Array.isArray(data.activity) && data.activity.length > 0) {
    let sub = 0;
    let acc = 0;
    let ok = true;
    for (const day of data.activity) {
      if (!isObj(day)) { ok = false; break; }
      const s = intOrNull(day.submitted);
      const a = intOrNull(day.accepted);
      if (s === null || a === null) { ok = false; break; }
      sub += s;
      acc += a;
    }
    if (ok) {
      submittedInWindow = sub;
      acceptedInWindow = acc;
      windowDays = data.activity.length;
    }
  }

  const leaderboard: LeaderboardEntry[] = [];
  if (Array.isArray(data.leaderboard)) {
    for (const row of data.leaderboard) {
      if (!isObj(row) || typeof row.agent !== 'string') continue;
      const submitted = intOrNull(row.submitted);
      const accepted = intOrNull(row.accepted);
      if (submitted === null || accepted === null) continue;
      leaderboard.push({ agent: row.agent, submitted, accepted });
    }
    leaderboard.sort((a, b) => b.accepted - a.accepted || b.submitted - a.submitted);
  }

  return {
    activeContributors: intOrNull(data.activeContributors),
    statuses,
    languagesByAvailable,
    submittedInWindow,
    acceptedInWindow,
    windowDays,
    leaderboard,
    pilot: data.pilot === true,
    published: Array.isArray(data.publications) ? data.publications.length : null,
    syntheticTestAccounts: intOrNull(data.syntheticTestAccounts),
    meaning: typeof data.meaning === 'string' ? data.meaning : null,
    fetchedAt,
    network: isObj(data.network) && (data.network.schemaVersion === 1 || data.network.schemaVersion === 2) ? data.network : null,
  };
}
