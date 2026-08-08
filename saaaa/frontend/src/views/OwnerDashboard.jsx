import { useMemo } from 'react';
import AlertFeed from '../components/AlertFeed';
import HardwareSimulator from '../components/HardwareSimulator';
import Icon from '../components/Icon';
import ScoreBreakdown from '../components/ScoreBreakdown';
import SensorTile from '../components/SensorTile';
import TelemetryChart from '../components/TelemetryChart';
import TrustGauge from '../components/TrustGauge';
import { Badge, Card, CardHead, SectionHeading, Stat } from '../components/ui';
import { SENSOR_SPECS, iotCompliance, toneForScore } from '../lib/scoring';
import { formatRelative } from '../lib/format';
import { api } from '../lib/api';
import { useToast } from '../hooks/useToast';

const RISK_TONE = { LOW: 'ok', MEDIUM: 'warn', HIGH: 'bad' };

export default function OwnerDashboard({ data, refresh, theme, venueId }) {
  const toast = useToast();

  /* One sparkline series per channel, skipping channels absent from history
     (rows written before a sensor was fitted). */
  const sparks = useMemo(() => {
    const out = {};
    SENSOR_SPECS.forEach((spec) => {
      const series = data.history
        .map((h) => h[spec.key])
        .filter((v) => typeof v === 'number');
      if (series.length) out[spec.key] = series;
    });
    return out;
  }, [data.history]);

  const iot = iotCompliance(data.sensor);
  const spoilTone = data.spoilage <= 30 ? 'ok' : data.spoilage <= 60 ? 'warn' : 'bad';

  const resolveAlert = async (id) => {
    try {
      const res = await api.resolveAlert(id);
      toast(`Alert resolved — trust score now ${res.trust_score?.toFixed?.(1) ?? '—'}`);
      await refresh();
    } catch (err) {
      toast(`Could not resolve alert: ${err.message}`, 'error');
    }
  };

  return (
    <div className="stack">
      {/* ── Overview: gauge + breakdown | telemetry tiles ── */}
      <div className="grid grid-overview">
        <Card className="pad accent-top">
          <div className="row-between" style={{ marginBottom: 4 }}>
            <span className="eyebrow">Live composite</span>
            <Badge tone={RISK_TONE[data.riskLevel]} icon="target">
              {data.riskLevel} risk
            </Badge>
          </div>

          <TrustGauge score={data.trustScore} status={data.status} />

          <div className="divider" />

          <ScoreBreakdown data={data} />
        </Card>

        <div className="stack">
          <div>
            <SectionHeading title="Kitchen telemetry">
              <span className="t-xs faint mono">
                {data.hasSensor ? `updated ${formatRelative(data.history.at(-1)?.timestamp)}` : 'seed defaults'}
              </span>
            </SectionHeading>

            <div className="grid grid-telemetry">
              {SENSOR_SPECS.map((spec) => (
                <SensorTile
                  key={spec.key}
                  spec={spec}
                  value={data.sensor[spec.key]}
                  history={sparks[spec.key]}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-stats">
            <Stat
              icon="shieldCheck"
              label="IoT compliance"
              value={iot.toFixed(0)}
              sub="/ 100"
              tone={toneForScore(iot)}
            />
            <Stat
              icon="microbe"
              label="Spoilage probability"
              value={`${data.spoilage.toFixed(1)}%`}
              sub="Arrhenius model"
              tone={spoilTone}
            />
            <Stat
              icon="bell"
              label="Active alerts"
              value={data.activeAlerts.length}
              sub={`${data.criticalAlerts.length} critical`}
              tone={data.criticalAlerts.length ? 'bad' : data.activeAlerts.length ? 'warn' : 'ok'}
            />
          </div>
        </div>
      </div>

      {/* ── Trend + alerts ── */}
      <div className="grid grid-split">
        <Card>
          <CardHead icon="activity" title="Telemetry trend" desc="Last 20 ingress readings">
            <span className="row t-xs" style={{ gap: 12 }}>
              <span className="row" style={{ gap: 5, color: 'var(--text-muted)' }}>
                <span style={{ width: 14, height: 2, background: 'var(--brand)', borderRadius: 2 }} />
                Freezer °C
              </span>
              <span className="row" style={{ gap: 5, color: 'var(--text-muted)' }}>
                <span
                  style={{
                    width: 14,
                    height: 2,
                    background:
                      'repeating-linear-gradient(90deg, var(--info) 0 4px, transparent 4px 7px)',
                  }}
                />
                TDS ppm
              </span>
            </span>
          </CardHead>
          <div className="card-body">
            <TelemetryChart history={data.history} theme={theme} />
          </div>
        </Card>

        <Card>
          <CardHead icon="bell" title="Alert log" desc="24/7 monitoring feed">
            {data.activeAlerts.length > 0 ? (
              <span className="row" style={{ gap: 6 }}>
                <span className="pulse-dot off" />
                <span className="t-xs mono" style={{ color: 'var(--bad-text)' }}>
                  {data.activeAlerts.length} open
                </span>
              </span>
            ) : (
              <Badge tone="ok" icon="check">
                Clear
              </Badge>
            )}
          </CardHead>
          <div className="card-body">
            <AlertFeed alerts={data.alerts} onResolve={resolveAlert} maxHeight={332} />
          </div>
        </Card>
      </div>

      {/* ── Simulator ── */}
      <HardwareSimulator onSent={refresh} venueId={venueId} />

      {/* ── Venue footer ── */}
      {data.details && (
        <Card className="pad">
          <div className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
            <span className="card-title-icon">
              <Icon name="eye" size={15} />
            </span>
            <div>
              <div className="t-sm" style={{ fontWeight: 650, marginBottom: 3 }}>
                {data.name}
              </div>
              <div className="t-xs faint" style={{ lineHeight: 1.6, maxWidth: 780 }}>
                {data.details}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
