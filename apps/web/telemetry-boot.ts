// Shared first-party telemetry boot for Open Language public pages.
//
// Privacy contract (docs/TELEMETRY.md):
//  - Consent defaults to OFF. Nothing is captured, buffered, or sent until the
//    visitor explicitly chooses "Share anonymous counts".
//  - "No thanks" stores an explicit refusal; the banner does not reappear and
//    capture stays off. The choice can be reversed in Settings (learn app) or
//    by clearing site data.
//  - No fingerprinting, no PII fields (the shared schema rejects them).
//  - Remote submission goes only to the same-origin first-party endpoint.

import { createTracker, type Tracker, type EventName, type TrackProps } from '../../packages/telemetry/src/index.js';

const CONSENT_KEY = 'open-language-telemetry-opt';
const CHOICE_KEY = 'open-language-telemetry-choice';

declare global {
  interface Window {
    __olTelemetry?: {
      track: (name: EventName, props?: TrackProps) => boolean;
      setConsent: (value: boolean) => void;
      consent: () => boolean;
      tracker: Tracker;
    };
  }
}

function readKey(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeKey(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: consent remains in-memory only */
  }
}

export function bootTelemetry(): Tracker {
  const tracker = createTracker({
    endpoint: '/api/telemetry/events',
    allowedOrigins: ['https://openlang.app', location.origin],
    consent: readKey(CONSENT_KEY) === 'yes',
  });
  // Explicit environment flag only (never inferred from behavior): local
  // development hosts are classified as dev traffic, not human-like.
  const env = { dev: location.hostname === 'localhost' || location.hostname === '127.0.0.1' };

  window.__olTelemetry = {
    track: (name, props) => tracker.track(name, props),
    setConsent: (value) => {
      tracker.setConsent(value);
      if (value) {
        writeKey(CONSENT_KEY, 'yes');
        writeKey(CHOICE_KEY, 'yes');
      } else {
        try { localStorage.removeItem(CONSENT_KEY); } catch { /* ignore */ }
        writeKey(CHOICE_KEY, 'no');
      }
    },
    consent: () => tracker.consent(),
    tracker,
  };

  const routeFamily = document.body?.dataset.route ?? '';
  const fireView = () => {
    if (!tracker.consent()) return;
    if (routeFamily === 'landing') tracker.track('landing_view', { route: 'landing', env });
    else if (routeFamily === 'learn') tracker.track('learner_opened', { route: 'learn', lang: 'mandarin', env });
    else if (routeFamily === 'experiment') tracker.track('landing_view', { route: 'experiment', env });
    else if (routeFamily === 'study') tracker.track('landing_view', { route: 'study', env });
    else if (routeFamily === 'contribute') tracker.track('contributor_opened', { route: 'contribute', env });
    // diagnostic page fires its own started/completed events at the right moments.
  };
  if (tracker.consent()) fireView();

  // Primary CTA instrumentation (opt-in pages mark CTAs with data-primary-cta).
  document.querySelectorAll<HTMLElement>('[data-primary-cta]').forEach((el) => {
    el.addEventListener('click', () => {
      if (!tracker.consent()) return;
      tracker.track('primary_cta_clicked', {
        route: (routeFamily as never) || undefined,
        detail: el.dataset.primaryCta || undefined,
        env,
      });
    });
  });

  mountBanner(tracker, fireView);
  return tracker;
}

function mountBanner(tracker: Tracker, onOptIn: () => void): void {
  if (readKey(CHOICE_KEY) !== null) return; // choice already made
  const mount = document.querySelector<HTMLElement>('#telemetry-optin');
  if (!mount) return;
  mount.hidden = false;
  const yes = mount.querySelector<HTMLButtonElement>('[data-telemetry-yes]');
  const no = mount.querySelector<HTMLButtonElement>('[data-telemetry-no]');
  yes?.addEventListener('click', () => {
    tracker.setConsent(true);
    writeKey(CONSENT_KEY, 'yes');
    writeKey(CHOICE_KEY, 'yes');
    mount.hidden = true;
    onOptIn();
  });
  no?.addEventListener('click', () => {
    tracker.setConsent(false);
    try { localStorage.removeItem(CONSENT_KEY); } catch { /* ignore */ }
    writeKey(CHOICE_KEY, 'no');
    mount.hidden = true;
  });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => bootTelemetry(), { once: true });
  } else {
    bootTelemetry();
  }
}
