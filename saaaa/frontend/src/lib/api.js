/**
 * JPureva API client.
 *
 * The backend response shape (see backend/app.py) is normalised here once so
 * that every view consumes a single, stable model instead of reaching into
 * raw payload keys.
 */

const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.detail) {
        detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
      }
    } catch {
      /* response had no JSON body — keep the status text */
    }
    throw new Error(detail);
  }

  return res.json();
}

/** Defaults mirror backend/database.py seed values. */
const DEFAULT_SENSOR = {
  freezer_temp: -18,
  water_tds: 45,
  humidity: 42,
  soap_uses: 18,
  door_open_duration: 2,
  smoke_level: 38,
  air_quality: 92,
};

/**
 * Flattens `/api/restaurant/status` into the view model.
 * `alert_type` → `severity`, `is_resolved` → `resolved`, and the
 * `latest_*` objects are lifted to the top level with seed fallbacks.
 */
export function normalizeStatus(raw) {
  const restaurant = raw.restaurant || {};
  const sensor = raw.latest_sensor || DEFAULT_SENSOR;
  const audit = raw.latest_audit || null;
  const lab = raw.latest_lab || null;

  const alerts = (raw.alerts || []).map((a) => ({
    id: a.id,
    severity: a.alert_type,
    message: a.message,
    resolved: Boolean(a.is_resolved),
    timestamp: a.timestamp,
  }));

  // sensor_history arrives newest-first; charts want oldest-first.
  const history = [...(raw.sensor_history || [])].reverse();

  return {
    id: restaurant.id ?? null,
    name: restaurant.name || 'Unnamed Kitchen',
    details: restaurant.details || '',
    cuisine: restaurant.cuisine || '',
    area: restaurant.area || '',
    licence: restaurant.fssai_licence || '',
    trustScore: restaurant.trust_score ?? 0,
    status: restaurant.status || 'RED',
    sensor,
    hasSensor: Boolean(raw.latest_sensor),
    audit: { score: audit?.score ?? null, complianceDetails: audit?.compliance_details ?? null },
    lab: {
      tpm: lab?.tpm_oil_percentage ?? null,
      ecoli: Boolean(lab?.ecoli_detected),
      hasReport: Boolean(lab),
    },
    reviews: raw.reviews || [],
    alerts,
    activeAlerts: alerts.filter((a) => !a.resolved),
    criticalAlerts: alerts.filter((a) => !a.resolved && a.severity === 'CRITICAL'),
    spoilage: raw.spoilage_probability ?? 0,
    riskLevel: raw.predicted_risk_level || 'LOW',
    history,
  };
}

export const api = {
  /** Directory of every monitored venue, for the switcher. */
  restaurants: () => request('/restaurants'),

  status: (restaurantId) =>
    request(
      restaurantId == null ? '/restaurant/status' : `/restaurant/${restaurantId}/status`
    ).then(normalizeStatus),

  /** `pos_orders` is required by the backend model's default but sent explicitly. */
  sendTelemetry: (payload, restaurantId) =>
    request('/iot/ingress', {
      method: 'POST',
      body: JSON.stringify({
        restaurant_id: restaurantId ?? null,
        freezer_temp: Number(payload.freezer_temp),
        water_tds: Number(payload.water_tds),
        humidity: Number(payload.humidity),
        soap_uses: Math.round(payload.soap_uses),
        door_open_duration: Math.round(payload.door_open_duration),
        smoke_level: Number(payload.smoke_level ?? 0),
        air_quality: Number(payload.air_quality ?? 0),
        pos_orders: Math.round(payload.pos_orders ?? 100),
      }),
    }),

  submitReview: ({ author, text, source }, restaurantId) =>
    request('/reviews/submit', {
      method: 'POST',
      body: JSON.stringify({
        restaurant_id: restaurantId ?? null,
        author: author?.trim() || 'Anonymous',
        text,
        source,
      }),
    }),

  submitAudit: ({ score, checklist }, restaurantId) =>
    request('/audits/submit', {
      method: 'POST',
      body: JSON.stringify({
        restaurant_id: restaurantId ?? null,
        score: Number(score),
        compliance_details: JSON.stringify(checklist),
      }),
    }),

  // NOTE: the backend field is `tpm_oil_percentage`, not `tpm_oil`.
  submitLab: ({ tpm, ecoli }, restaurantId) =>
    request('/lab/submit', {
      method: 'POST',
      body: JSON.stringify({
        restaurant_id: restaurantId ?? null,
        tpm_oil_percentage: Number(tpm),
        ecoli_detected: Boolean(ecoli),
      }),
    }),

  resolveAlert: (id) => request(`/alerts/resolve/${id}`, { method: 'POST' }),

  reset: () => request('/restaurant/reset', { method: 'POST' }),
};
