// Reuse the same learner/telemetry APIs as Pages; serve the verified public release otherwise.
import { onRequest as learnerRequest } from '../../functions/api/learner/[[path]].js';
import { onRequest as telemetryRequest } from '../../functions/api/telemetry/[[path]].js';

export default {
  fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/api/learner' || path.startsWith('/api/learner/')) {
      return learnerRequest({ request, env });
    }
    if (path === '/api/telemetry' || path.startsWith('/api/telemetry/')) {
      return telemetryRequest({ request, env });
    }
    return env.ASSETS.fetch(request);
  },
};
