import Icon from '../components/Icon';
import { Badge } from '../components/ui';
import { useLiveData } from '../hooks/useLiveData';
import { SENSOR_SPECS, STATUS_META, statusFor } from '../lib/scoring';
import { formatRelative, num } from '../lib/format';

const TONE_COLOR = { ok: 'var(--ok)', warn: 'var(--warn)', bad: 'var(--bad)' };
const TONE_SOFT = { ok: 'var(--ok-soft)', warn: 'var(--warn-soft)', bad: 'var(--bad-soft)' };

/**
 * Standalone report a diner lands on after scanning a venue's QR code.
 * Rendered without the operator shell — no navigation, no controls, just the
 * live verdict and the evidence behind it.
 */
export default function PublicBadge({ restaurantId }) {
  const { data, connected, error, loading } = useLiveData(restaurantId);

  if (loading) {
    return (
      <div className="boot">
        <div className="boot-ring" />
        <div className="t-sm muted">Fetching live safety report…</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="boot">
        <span className="empty-icon" style={{ color: 'var(--bad)' }}>
          <Icon name="alert" size={21} />
        </span>
        <div className="t-md" style={{ fontWeight: 650 }}>
          Badge unavailable
        </div>
        <div className="t-sm faint" style={{ maxWidth: 380, textAlign: 'center' }}>
          {error || `No venue found for code ${restaurantId}.`}
        </div>
      </div>
    );
  }

  const status = data.status || statusFor(data.trustScore);
  const meta = STATUS_META[status] || STATUS_META.RED;
  const color = TONE_COLOR[meta.tone];

  const checks = [
    { icon: 'drop', label: 'RO water', ok: (data.sensor.water_tds ?? 0) <= 100 },
    { icon: 'snow', label: 'Cold chain', ok: (data.sensor.freezer_temp ?? 0) <= 0 },
    { icon: 'clipboard', label: 'Audit', ok: (data.audit.score ?? 0) >= 70 },
    { icon: 'flask', label: 'Lab test', ok: !data.lab.ecoli },
    { icon: 'flame', label: 'Gas safety', ok: (data.sensor.smoke_level ?? 0) <= 300 },
    { icon: 'air', label: 'Air quality', ok: (data.sensor.air_quality ?? 0) <= 150 },
  ];

  const lastReading = data.history.at(-1)?.timestamp;

  return (
    <div className="public-badge">
      <header className="masthead" style={{ position: 'static' }}>
        <div className="masthead-brand" style={{ minWidth: 0 }}>
          <span className="masthead-logo">
            <Icon name="shieldCheck" size={19} />
          </span>
          <div>
            <div className="masthead-name">JPureva</div>
            <div className="masthead-sub">Verified Food Safety</div>
          </div>
        </div>
        <div className="masthead-actions">
          <span className="row" style={{ gap: 6, fontSize: 11.5, fontWeight: 600 }}>
            <span className={`pulse-dot${connected ? '' : ' off'}`} />
            {connected ? 'LIVE' : 'OFFLINE'}
          </span>
        </div>
      </header>

      <div className="public-body">
        {/* ── Verdict ── */}
        <div className="card pad" style={{ textAlign: 'center' }}>
          <div className="eyebrow">Live safety verdict</div>

          <div
            className="badge-orb"
            style={{
              margin: '18px auto',
              background: `radial-gradient(circle at 50% 42%, ${TONE_SOFT[meta.tone]}, transparent 72%)`,
              border: `4px solid ${color}`,
              color,
              boxShadow: `0 0 48px -12px ${color}`,
            }}
          >
            <div>
              <div className="metric" style={{ fontSize: 50, color }}>
                {data.trustScore.toFixed(1)}
              </div>
              <div className="eyebrow" style={{ marginTop: 6 }}>
                Trust score
              </div>
            </div>
          </div>

          <span
            style={{
              display: 'inline-block',
              padding: '9px 26px',
              borderRadius: 'var(--r-full)',
              background: color,
              color: '#fff',
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: 0.8,
              textTransform: 'uppercase',
            }}
          >
            {meta.consumer}
          </span>

          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 19, fontWeight: 700, letterSpacing: -0.3 }}>{data.name}</div>
            <div className="t-sm faint" style={{ marginTop: 3 }}>
              {[data.cuisine, data.area].filter(Boolean).join(' · ')}
            </div>
            {data.licence && (
              <div className="t-xs faint mono" style={{ marginTop: 7 }}>
                FSSAI Licence {data.licence}
              </div>
            )}
          </div>

          <div className="row" style={{ justifyContent: 'center', gap: 6, marginTop: 16 }}>
            <Icon name="clock" size={12} style={{ color: 'var(--text-faint)' }} />
            <span className="t-xs faint mono">
              {lastReading ? `sensors synced ${formatRelative(lastReading)}` : 'awaiting first reading'}
            </span>
          </div>
        </div>

        {/* ── Safety checks ── */}
        <div className="card">
          <div className="card-head">
            <span className="card-title-icon">
              <Icon name="shieldCheck" size={15} />
            </span>
            <div>
              <div className="card-title">Safety checks</div>
              <div className="card-desc">Verified from live kitchen sensors and lab records</div>
            </div>
          </div>
          <div className="card-body">
            <div className="check-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
              {checks.map((c) => (
                <div key={c.label} className={`check-tile ${c.ok ? 'ok' : 'bad'}`}>
                  <Icon name={c.icon} size={19} style={{ color: c.ok ? 'var(--ok)' : 'var(--bad)' }} />
                  <div className="t-xs muted" style={{ fontWeight: 600, margin: '7px 0 3px' }}>
                    {c.label}
                  </div>
                  <div
                    className="t-xs"
                    style={{ fontWeight: 700, color: c.ok ? 'var(--ok-text)' : 'var(--bad-text)' }}
                  >
                    {c.ok ? 'PASS' : 'FAIL'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Live sensor readings ── */}
        <div className="card">
          <div className="card-head">
            <span className="card-title-icon">
              <Icon name="activity" size={15} />
            </span>
            <div>
              <div className="card-title">Live kitchen readings</div>
              <div className="card-desc">Streaming from the venue's ESP32 node</div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Reading</th>
                  <th>Safe zone</th>
                  <th style={{ textAlign: 'right' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {SENSOR_SPECS.map((spec) => {
                  const value = data.sensor[spec.key];
                  const tone = spec.tone(value);
                  const cls = { safe: 'ok', warning: 'warn', critical: 'bad' }[tone];
                  return (
                    <tr key={spec.key}>
                      <td>
                        <span className="row" style={{ gap: 8, color: 'var(--text)' }}>
                          <Icon name={spec.icon} size={14} style={{ color: `var(--${cls})` }} />
                          {spec.label}
                        </span>
                      </td>
                      <td className="mono" style={{ color: 'var(--text)', fontWeight: 600 }}>
                        {num(value, spec.decimals)} {spec.unit}
                      </td>
                      <td className="mono faint">{spec.safeText}</td>
                      <td style={{ textAlign: 'right' }}>
                        <Badge tone={cls}>{tone === 'safe' ? 'OK' : tone === 'warning' ? 'Warn' : 'Alert'}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Evidence ── */}
        <div className="card">
          <div className="card-head">
            <span className="card-title-icon">
              <Icon name="eye" size={15} />
            </span>
            <div>
              <div className="card-title">How this score is built</div>
              <div className="card-desc">FSSAI-aligned weighting across four pillars</div>
            </div>
          </div>
          <div className="card-body">
            <div className="kv">
              <span className="muted">Unannounced physical audit</span>
              <span className="mono">
                {data.audit.score != null ? `${data.audit.score.toFixed(0)}/100` : '—'} · 35%
              </span>
            </div>
            <div className="kv">
              <span className="muted">NABL lab analysis</span>
              <span className="mono">
                {data.lab.hasReport ? `${data.lab.tpm?.toFixed(1)}% TPM` : '—'} · 30%
              </span>
            </div>
            <div className="kv">
              <span className="muted">Live IoT sensors</span>
              <span className="mono">{SENSOR_SPECS.length} channels · 20%</span>
            </div>
            <div className="kv">
              <span className="muted">AI review analysis</span>
              <span className="mono">{data.reviews.length} reviews · 15%</span>
            </div>

            {data.criticalAlerts.length > 0 && (
              <div
                style={{
                  marginTop: 16,
                  padding: 13,
                  borderRadius: 'var(--r-sm)',
                  background: 'var(--bad-soft)',
                  border: '1px solid var(--bad-line)',
                }}
              >
                <div className="row" style={{ color: 'var(--bad-text)', marginBottom: 8 }}>
                  <Icon name="alert" size={14} />
                  <span className="t-xs" style={{ fontWeight: 700, letterSpacing: 0.4 }}>
                    OPEN CRITICAL FINDINGS
                  </span>
                </div>
                {data.criticalAlerts.slice(0, 4).map((a) => (
                  <div key={a.id} className="t-xs" style={{ color: 'var(--text-muted)', lineHeight: 1.7 }}>
                    • {a.message.replace(/^CRITICAL:\s*/i, '')}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="t-xs faint" style={{ textAlign: 'center', lineHeight: 1.7, padding: '4px 8px 20px' }}>
          This badge is generated live — there is no cached certificate. Readings refresh every
          3 seconds directly from the kitchen's sensors.
          <br />
          <a href="/" style={{ color: 'var(--brand-text)', fontWeight: 600 }}>
            Open the JPureva operator console →
          </a>
        </p>
      </div>
    </div>
  );
}
