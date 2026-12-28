// First-party event tracker. Privacy-by-default: it captures nothing unless the
// owner/learner has explicitly opted in. The consent check runs before any
// capture, so there is no pre-consent telemetry. No fingerprinting, no PII
// fields (enforced by the schema), idempotent by event id, payload-capped, and
// origin-validated. The default sink is an in-memory ring buffer; a remote
// endpoint is opt-in and off unless explicitly configured.

import {
  SCHEMA_VERSION,
  validateEvent,
  type EnvFlags,
  type EventName,
  type RouteFamily,
  type AttributionChannel,
  type TelemetryEvent,
} from './schema.js';

export interface TrackProps {
  route?: RouteFamily;
  source?: AttributionChannel;
  medium?: AttributionChannel;
  campaign?: string;
  content?: string;
  variant?: string;
  lang?: string;
  value?: number;
  itemCount?: number;
  correctCount?: number;
  minutes?: number;
  detail?: string;
  returnOptIn?: boolean;
  env?: EnvFlags;
  // Allow callers to supply a stable id for idempotent retries. Otherwise one is
  // generated. Never pass any identity-derived value here.
  id?: string;
}

export interface TrackerOptions {
  endpoint?: string;
  allowedOrigins?: readonly string[];
  storageKey?: string;
  // Initial consent. When undefined, the tracker reads persistent storage; if
  // that is also unset, consent defaults to FALSE (no capture).
  consent?: boolean;
  maxBuffer?: number;
  now?: () => number;
  generateId?: () => string;
  sink?: (batch: readonly TelemetryEvent[]) => void | Promise<void>;
  onValidationIssue?: (event: string, issues: unknown) => void;
}

interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
function safeStore(): Store | null {
  try {
    const s = (globalThis as { localStorage?: Store }).localStorage;
    if (s && typeof s.getItem === 'function') return s;
  } catch {
    /* storage may be blocked (private mode); treat as no storage */
  }
  return null;
}
function nowOrigin(): string | undefined {
  try {
    const loc = (globalThis as { location?: { origin?: string } }).location;
    return loc?.origin;
  } catch {
    return undefined;
  }
}

function defaultId(): string {
  try {
    const c = (globalThis as { crypto?: Crypto }).crypto;
    if (c && typeof c.getRandomValues === 'function') {
      const b = new Uint8Array(16);
      c.getRandomValues(b);
      return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    /* fall through */
  }
  return 't' + Math.random().toString(16).slice(2) + Date.now().toString(16);
}

// Short-lived, ephemeral, pseudonymous session id. Not persisted, not derived
// from any device characteristic. Regenerated per page load.
function newSessionId(): string {
  return defaultId();
}

export class Tracker {
  private opts: Required<Pick<TrackerOptions, 'maxBuffer' | 'storageKey'>> &
    TrackerOptions;
  private consented: boolean;
  private buffer: TelemetryEvent[] = [];
  private seen = new Set<string>();
  private sessionId = newSessionId();
  private flushing = false;

  constructor(options: TrackerOptions = {}) {
    this.opts = {
      maxBuffer: 200,
      storageKey: 'open-language-telemetry-opt',
      ...options,
    };
    this.consented = this.readConsent(options.consent);
  }

  private readConsent(override?: boolean): boolean {
    if (typeof override === 'boolean') return override;
    const store = safeStore();
    if (!store) return false;
    try {
      return store.getItem(this.opts.storageKey) === 'yes';
    } catch {
      return false;
    }
  }

  /** Consent state. False means no capture has occurred or will occur. */
  consent(): boolean {
    return this.consented;
  }

  /**
   * Enable or disable capture. Disabling immediately clears any buffered events
   * so a withdrawn opt-out leaves no residual data.
   */
  setConsent(value: boolean): void {
    this.consented = value;
    const store = safeStore();
    try {
      if (value) store?.setItem(this.opts.storageKey, 'yes');
      else store?.removeItem(this.opts.storageKey);
    } catch {
      /* ignore storage failures; in-memory state still reflects the choice */
    }
    if (!value) {
      this.buffer = [];
      this.seen.clear();
    }
  }

  /** True only after an explicit opt-in. The gate used before any capture. */
  canCapture(): boolean {
    return this.consented;
  }

  track(name: EventName, props: TrackProps = {}): boolean {
    // The consent gate runs before any construction or transmission.
    if (!this.canCapture()) return false;
    const id = props.id ?? this.opts.generateId?.() ?? defaultId();
    const raw = {
      schemaVersion: SCHEMA_VERSION,
      id,
      event: name,
      at: (this.opts.now ?? Date.now)(),
      ...props,
    };
    if (this.seen.has(id)) return false; // idempotency
    const result = validateEvent(raw, {
      now: this.opts.now ? this.opts.now() : Date.now(),
      origin: nowOrigin(),
      allowedOrigins: this.opts.allowedOrigins,
    });
    if (!result.ok || !result.event) {
      this.opts.onValidationIssue?.(name, result.issues);
      return false;
    }
    this.seen.add(id);
    this.buffer.push(result.event);
    if (this.buffer.length > this.opts.maxBuffer) {
      this.buffer.splice(0, this.buffer.length - this.opts.maxBuffer);
    }
    void this.flush();
    return true;
  }

  /** Buffered events (for local export / private analytics). */
  events(): readonly TelemetryEvent[] {
    return this.buffer.slice();
  }

  /** Export the buffered events as a JSON string for download/share. */
  exportJSON(): string {
    return JSON.stringify(
      { schemaVersion: SCHEMA_VERSION, exportedAt: Date.now(), events: this.buffer },
      null,
      2,
    );
  }

  /**
   * Flush buffered events to the configured sink / endpoint. Default sink is
   * the in-memory buffer only (no network). When an `endpoint` is configured,
   * events are sent with sendBeacon (best-effort, no PII). Remote submission is
   * always disabled unless `endpoint` is explicitly set.
   */
  async flush(): Promise<void> {
    if (this.flushing || this.buffer.length === 0) return;
    const batch = this.buffer.slice();
    this.flushing = true;
    try {
      if (this.opts.sink) {
        await this.opts.sink(batch);
      } else if (this.opts.endpoint) {
        await this.sendRemote(batch);
      }
    } finally {
      this.flushing = false;
    }
  }

  private async sendRemote(batch: readonly TelemetryEvent[]): Promise<void> {
    const endpoint = this.opts.endpoint!;
    const body = JSON.stringify({ events: batch });
    try {
      const nav = (globalThis as { navigator?: { sendBeacon?: (u: string, b: string) => boolean } })
        .navigator;
      if (nav?.sendBeacon) {
        nav.sendBeacon(endpoint, body);
        this.buffer = this.buffer.filter((e) => !batch.includes(e));
        return;
      }
    } catch {
      /* fall back to fetch */
    }
    try {
      const fetchFn = (globalThis as { fetch?: typeof fetch }).fetch;
      if (fetchFn) {
        await fetchFn(endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
          keepalive: true,
        });
        this.buffer = this.buffer.filter((e) => !batch.includes(e));
      }
    } catch {
      /* best-effort only; do not throw into the learning flow */
    }
  }
}

export function createTracker(options: TrackerOptions = {}): Tracker {
  return new Tracker(options);
}
