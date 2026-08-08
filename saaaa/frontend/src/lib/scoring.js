/**
 * Client-side mirror of backend/ai_engine.py.
 *
 * The backend only returns the *final* trust score, so the pillar sub-scores
 * that make up the FSSAI-weighted formula are recomputed here purely for
 * display. Keep these in sync with `calculate_trust_score`.
 */

export const WEIGHTS = {
  audit: 0.35,
  lab: 0.3,
  iot: 0.2,
  ai: 0.15,
};

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

/** Per-channel compliance, matching `calculate_iot_compliance`. */
export function iotChannelScores(s = {}) {
  const temp = s.freezer_temp ?? 0;
  const tds = s.water_tds ?? 0;
  const hum = s.humidity ?? 0;
  const uses = s.soap_uses ?? 0;
  const dur = s.door_open_duration ?? 0;
  const smoke = s.smoke_level ?? 0;
  const air = s.air_quality ?? 0;

  return {
    temperature: temp <= 0 ? 100 : clamp(100 - (temp / 10) * 100),
    water: tds <= 100 ? 100 : clamp(100 - ((tds - 100) / 50) * 100),
    humidity: hum <= 80 ? 100 : clamp(100 - ((hum - 80) / 20) * 100),
    soap: uses >= 10 ? 100 : clamp((uses / 10) * 100),
    door: dur <= 5 ? 100 : clamp(100 - ((dur - 5) / 40) * 100),
    smoke: smoke <= 300 ? 100 : clamp(100 - ((smoke - 300) / 500) * 100),
    air: air <= 150 ? 100 : clamp(100 - ((air - 150) / 250) * 100),
  };
}

export function iotCompliance(sensor) {
  const c = iotChannelScores(sensor);
  const vals = Object.values(c);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

/** Step-function lab compliance, matching the backend's TPM bands. */
export function labCompliance({ tpm, ecoli }) {
  if (ecoli) return 0;
  const t = tpm ?? 0;
  if (t < 15) return 100;
  if (t < 20) return 70;
  if (t < 25) return 40;
  return 0;
}

export function aiCompliance(reviews = []) {
  if (!reviews.length) return 100;
  const avgRisk = reviews.reduce((a, r) => a + (r.risk_score ?? 0), 0) / reviews.length;
  const negRatio = reviews.filter((r) => r.sentiment === 'Negative').length / reviews.length;
  return clamp(100 - avgRisk * 0.5 - negRatio * 30);
}

/**
 * Critical checkpoints that force an instant 0 / RED, matching Step 1 of
 * `calculate_trust_score`.
 */
export function criticalOverrides({ sensor = {}, lab = {} }) {
  const hits = [];
  if ((sensor.water_tds ?? 0) > 150) {
    hits.push({ key: 'tds', label: 'Water TDS above 150 ppm', detail: 'RO system failure' });
  }
  if (lab.ecoli) {
    hits.push({ key: 'ecoli', label: 'E. coli detected in lab sample', detail: 'Severe hygiene breach' });
  }
  if ((sensor.freezer_temp ?? 0) > 5 && (sensor.door_open_duration ?? 0) > 15) {
    hits.push({ key: 'coldchain', label: 'Cold chain broken', detail: 'Freezer above 5 °C for over 15 min' });
  }
  if ((lab.tpm ?? 0) >= 25) {
    hits.push({ key: 'tpm', label: 'Oil TPM at or above 25 %', detail: 'Toxic reheated oil' });
  }
  return hits;
}

/** Full pillar breakdown for the score panel. */
export function scoreBreakdown({ audit, lab, sensor, reviews }) {
  const pillars = [
    { key: 'audit', label: 'Physical Audit', weight: WEIGHTS.audit, score: audit?.score ?? 94 },
    { key: 'lab', label: 'Lab Analysis', weight: WEIGHTS.lab, score: labCompliance(lab || {}) },
    { key: 'iot', label: 'IoT Sensors', weight: WEIGHTS.iot, score: iotCompliance(sensor) },
    { key: 'ai', label: 'AI Review Engine', weight: WEIGHTS.ai, score: aiCompliance(reviews) },
  ];

  return pillars.map((p) => ({
    ...p,
    contribution: p.score * p.weight,
    tone: toneForScore(p.score),
  }));
}

export function toneForScore(score) {
  if (score >= 80) return 'ok';
  if (score >= 50) return 'warn';
  return 'bad';
}

export const STATUS_META = {
  GREEN: { tone: 'ok', label: 'Verified Safe', consumer: 'Safe to dine' },
  YELLOW: { tone: 'warn', label: 'Under Review', consumer: 'Use caution' },
  RED: { tone: 'bad', label: 'Badge Suspended', consumer: 'Not recommended' },
};

export function statusFor(score) {
  if (score >= 80) return 'GREEN';
  if (score >= 50) return 'YELLOW';
  return 'RED';
}

/**
 * Sensor display config: thresholds mirror the backend alert rules in
 * `iot_ingress` so the tile colour matches the alert that would fire.
 */
export const SENSOR_SPECS = [
  {
    key: 'freezer_temp',
    label: 'Freezer Temp',
    unit: '°C',
    icon: 'snow',
    decimals: 1,
    safeText: '≤ 0 °C',
    // warm zone warning at >0, critical spoilage risk above 5
    tone: (v) => (v > 5 ? 'critical' : v > 0 ? 'warning' : 'safe'),
    range: [-25, 30],
    step: 0.5,
  },
  {
    key: 'water_tds',
    label: 'Water TDS',
    unit: 'ppm',
    icon: 'drop',
    decimals: 0,
    safeText: '≤ 100 ppm',
    tone: (v) => (v > 150 ? 'critical' : v > 100 ? 'warning' : 'safe'),
    range: [0, 500],
    step: 1,
  },
  {
    key: 'humidity',
    label: 'Humidity',
    unit: '%',
    icon: 'wind',
    decimals: 0,
    safeText: '≤ 80 %',
    tone: (v) => (v >= 90 ? 'critical' : v >= 85 ? 'warning' : 'safe'),
    range: [20, 100],
    step: 1,
  },
  {
    key: 'soap_uses',
    label: 'Soap Uses',
    unit: '',
    icon: 'soap',
    decimals: 0,
    safeText: '≥ 10 uses',
    tone: (v) => (v < 5 ? 'critical' : v < 10 ? 'warning' : 'safe'),
    range: [0, 40],
    step: 1,
  },
  {
    key: 'door_open_duration',
    label: 'Door Open',
    unit: 'min',
    icon: 'door',
    decimals: 0,
    safeText: '≤ 5 min',
    tone: (v) => (v > 15 ? 'critical' : v > 5 ? 'warning' : 'safe'),
    range: [0, 60],
    step: 1,
  },
  {
    key: 'smoke_level',
    label: 'Smoke / LPG',
    unit: 'ppm',
    icon: 'flame',
    decimals: 0,
    safeText: '≤ 300 ppm',
    device: 'MQ-2',
    tone: (v) => (v > 800 ? 'critical' : v > 300 ? 'warning' : 'safe'),
    range: [0, 1500],
    step: 10,
  },
  {
    key: 'air_quality',
    label: 'Spoilage Gas',
    unit: 'ppm',
    icon: 'air',
    decimals: 0,
    safeText: '≤ 150 ppm',
    device: 'MQ-135',
    tone: (v) => (v > 400 ? 'critical' : v > 150 ? 'warning' : 'safe'),
    range: [0, 900],
    step: 10,
  },
];
