import { QRCodeSVG } from 'qrcode.react';
import Icon from '../components/Icon';
import { Badge, Card, CardHead } from '../components/ui';
import { SENSOR_SPECS, STATUS_META, statusFor } from '../lib/scoring';
import { formatRelative } from '../lib/format';

const TONE_COLOR = { ok: 'var(--ok)', warn: 'var(--warn)', bad: 'var(--bad)' };
const TONE_SOFT = { ok: 'var(--ok-soft)', warn: 'var(--warn-soft)', bad: 'var(--bad-soft)' };

export default function ConsumerBadge({ data, venues = [] }) {
  const status = data.status || statusFor(data.trustScore);
  const meta = STATUS_META[status] || STATUS_META.RED;
  const color = TONE_COLOR[meta.tone];

  const checks = [
    { icon: 'drop', label: 'RO water', ok: (data.sensor.water_tds ?? 0) <= 100 },
    { icon: 'snow', label: 'Cold chain', ok: (data.sensor.freezer_temp ?? 0) <= 0 },
    { icon: 'clipboard', label: 'Audit', ok: (data.audit.score ?? 0) >= 70 },
    { icon: 'flask', label: 'Lab test', ok: !data.lab.ecoli },
  ];

  const lastReading = data.history.at(-1)?.timestamp;
  // Scanning this opens the standalone live report for THIS venue.
  const badgeUrl = `${window.location.origin}/badge/${data.id ?? 1}`;

  return (
    <div className="grid grid-split" style={{ alignItems: 'start' }}>
      {/* ── Explanation panel ── */}
      <div className="stack">
        <Card>
          <CardHead icon="qr" title="Consumer-facing badge" desc="Exactly what a diner sees after scanning the QR at the entrance" />
          <div className="card-body">
            <p className="t-sm muted" style={{ lineHeight: 1.7, marginBottom: 20 }}>
              The badge is generated live from the same trust score the kitchen sees — there is no
              cached certificate and no manual approval step. If a critical checkpoint trips, the
              badge flips to <strong style={{ color: 'var(--bad-text)' }}>RED</strong> within one
              polling cycle.
            </p>

            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              {Object.entries(STATUS_META).map(([key, m]) => (
                <div
                  key={key}
                  style={{
                    padding: 14,
                    borderRadius: 'var(--r-md)',
                    background: status === key ? TONE_SOFT[m.tone] : 'var(--surface-2)',
                    border: `1px solid ${status === key ? TONE_COLOR[m.tone] : 'var(--border)'}`,
                    opacity: status === key ? 1 : 0.6,
                    transition: 'all 240ms',
                  }}
                >
                  <div className="row" style={{ gap: 7, marginBottom: 7 }}>
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: '50%',
                        background: TONE_COLOR[m.tone],
                        flexShrink: 0,
                      }}
                    />
                    <span className="t-xs" style={{ fontWeight: 700, letterSpacing: 0.5 }}>
                      {key}
                    </span>
                  </div>
                  <div className="t-xs faint">{m.label}</div>
                  <div className="mono t-xs" style={{ marginTop: 5, color: 'var(--text-muted)' }}>
                    {key === 'GREEN' ? '≥ 80' : key === 'YELLOW' ? '50 – 79' : '< 50'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHead
            icon="qr"
            title="Badge directory"
            desc="Every monitored venue publishes its own QR — scan one to open that venue's live report"
          />
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Venue</th>
                  <th>Score</th>
                  <th>Badge</th>
                  <th style={{ textAlign: 'right' }}>Public URL</th>
                </tr>
              </thead>
              <tbody>
                {venues.map((v) => {
                  const m = STATUS_META[v.status] || STATUS_META.RED;
                  return (
                    <tr key={v.id}>
                      <td>
                        <div style={{ color: 'var(--text)', fontWeight: 600 }}>{v.name}</div>
                        <div className="t-xs faint">{v.area}</div>
                      </td>
                      <td className="mono" style={{ color: 'var(--text)', fontWeight: 700 }}>
                        {v.trust_score.toFixed(1)}
                      </td>
                      <td>
                        <Badge tone={m.tone}>{v.status}</Badge>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <a
                          className="mono t-xs"
                          href={`/badge/${v.id}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: 'var(--brand-text)' }}
                        >
                          /badge/{v.id} ↗
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHead icon="eye" title="What the score is built from" />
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
              <span className="mono">
                {data.hasSensor ? `${SENSOR_SPECS.length} channels` : 'offline'} · 20%
              </span>
            </div>
            <div className="kv">
              <span className="muted">AI review analysis</span>
              <span className="mono">{data.reviews.length} reviews · 15%</span>
            </div>
          </div>
        </Card>
      </div>

      {/* ── Phone mockup ── */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div className="phone">
          <div className="phone-screen">
            <div className="phone-notch" />

            <div className="phone-inner">
              {/* Brand row */}
              <div style={{ textAlign: 'center' }}>
                <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
                  <span
                    className="brand-mark"
                    style={{ width: 26, height: 26, borderRadius: 8 }}
                  >
                    <Icon name="shieldCheck" size={15} />
                  </span>
                  <span style={{ fontWeight: 700, fontSize: 17, letterSpacing: -0.4 }}>JPureva</span>
                </div>
                <div className="eyebrow" style={{ marginTop: 5 }}>
                  Verified food safety
                </div>
              </div>

              {/* Venue */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 15, fontWeight: 650, marginBottom: 3 }}>{data.name}</div>
                {data.area && (
                  <div className="t-xs faint" style={{ marginBottom: 7 }}>
                    {data.area}
                  </div>
                )}
                <Badge tone="brand" icon="check">
                  Independently verified
                </Badge>
              </div>

              {/* Orb */}
              <div
                className="badge-orb"
                style={{
                  background: `radial-gradient(circle at 50% 42%, ${TONE_SOFT[meta.tone]}, transparent 72%)`,
                  border: `3px solid ${color}`,
                  color,
                  boxShadow: `0 0 44px -10px ${color}`,
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <div
                    className="metric"
                    style={{ fontSize: 46, color, letterSpacing: -2.5 }}
                  >
                    {data.trustScore.toFixed(1)}
                  </div>
                  <div className="eyebrow" style={{ marginTop: 6 }}>
                    Trust score
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '8px 22px',
                    borderRadius: 'var(--r-full)',
                    background: color,
                    color: meta.tone === 'bad' ? '#fff' : '#06180f',
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: 0.7,
                    textTransform: 'uppercase',
                  }}
                >
                  {meta.consumer}
                </span>
              </div>

              {/* Checks */}
              <div className="check-grid">
                {checks.map((c) => (
                  <div key={c.label} className={`check-tile ${c.ok ? 'ok' : 'bad'}`}>
                    <Icon
                      name={c.icon}
                      size={18}
                      style={{ color: c.ok ? 'var(--ok)' : 'var(--bad)' }}
                    />
                    <div className="t-xs muted" style={{ fontWeight: 600, margin: '6px 0 3px' }}>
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

              {/* QR */}
              <div className="qr-panel">
                <div className="qr-chip">
                  <QRCodeSVG value={badgeUrl} size={62} bgColor="#ffffff" fgColor="#0b1220" level="M" />
                </div>
                <div className="t-xs faint" style={{ lineHeight: 1.6 }}>
                  Scan at the entrance to re-check this badge in real time. Updated every 3 seconds
                  from live kitchen sensors.
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'center', gap: 6 }}>
                <span className="pulse-dot" />
                <span className="t-xs faint mono">
                  {lastReading ? `synced ${formatRelative(lastReading)}` : 'awaiting first reading'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
