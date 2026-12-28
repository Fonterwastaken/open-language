// @open-language/telemetry — privacy-preserving first-party product events.
//
// Public surface: the versioned schema, the opt-in tracker, and the honest
// aggregation/reporting helpers. See docs/TELEMETRY.md for the full contract.

export {
  SCHEMA_VERSION,
  EVENT_NAMES,
  ATTRIBUTION_CHANNELS,
  ROUTE_FAMILIES,
  ALLOWED_FIELDS,
  LIMITS,
  validateEvent,
  type EventName,
  type AttributionChannel,
  type RouteFamily,
  type EnvFlags,
  type TelemetryEvent,
  type ValidationIssue,
  type ValidationResult,
} from './schema.js';

export {
  Tracker,
  createTracker,
  type TrackProps,
  type TrackerOptions,
} from './tracker.js';

export {
  buildReport,
  classifyTraffic,
  type ReportOptions,
  type TrafficClass,
  type FunnelStep,
  type Funnel,
  type ReturnMetric,
  type FunnelReport,
} from './aggregate.js';
