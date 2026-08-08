import { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Badge, Card, CardHead, Meter, Stat } from '../components/ui';
import { HARDWARE, totalCost } from '../lib/hardware';
import { SENSOR_SPECS, iotChannelScores } from '../lib/scoring';
import { num } from '../lib/format';

/** Maps a telemetry key to the compliance sub-score it produces. */
const CHANNEL_SCORE_KEY = {
  freezer_temp: 'temperature',
  water_tds: 'water',
  humidity: 'humidity',
  soap_uses: 'soap',
  door_open_duration: 'door',
  smoke_level: 'smoke',
  air_quality: 'air',
};

const TONE_VAR = { safe: 'ok', warning: 'warn', critical: 'bad' };

export default function HardwareRegistry({ data }) {
  const [filter, setFilter] = useState('all');

  const scores = iotChannelScores(data.sensor);
  const specByKey = useMemo(
    () => Object.fromEntries(SENSOR_SPECS.map((s) => [s.key, s])),
    []
  );

  const fitted = HARDWARE.filter((h) => h.fitted);
  const available = HARDWARE.filter((h) => !h.fitted);
  const cost = totalCost(fitted);

  const visible =
    filter === 'fitted' ? fitted : filter === 'available' ? available : HARDWARE;

  return (
    <div className="stack">
      {/* ── Node summary ── */}
      <div className="grid grid-stats">
        <Stat
          icon="chip"
          label="Modules fitted"
          value={fitted.length}
          sub={`${available.length} available`}
          tone="ok"
        />
        <Stat
          icon="activity"
          label="Live channels"
          value={SENSOR_SPECS.length}
          sub="streaming to ingress"
          tone="ok"
        />
        <Stat
          icon="package"
          label="Bill of materials"
          value={`₹${cost.min.toLocaleString('en-IN')}`}
          sub={`– ₹${cost.max.toLocaleString('en-IN')} per node`}
        />
        <Stat
          icon="wifi"
          label="Ingress interval"
          value="15s"
          sub="HTTP POST over WiFi"
        />
      </div>

      {/* ── Live channel map ── */}
      <Card>
        <CardHead
          icon="activity"
          title="Channel map"
          desc="Each fitted sensor and the compliance sub-score it currently contributes"
        />
        <div className="card-body">
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
            {SENSOR_SPECS.map((spec) => {
              const value = data.sensor[spec.key];
              const tone = TONE_VAR[spec.tone(value)];
              const score = scores[CHANNEL_SCORE_KEY[spec.key]] ?? 0;
              const device = HARDWARE.find((h) => h.channel === spec.key);

              return (
                <div
                  key={spec.key}
                  style={{
                    padding: 15,
                    borderRadius: 'var(--r-md)',
                    border: '1px solid var(--border)',
                    background: 'var(--surface-2)',
                  }}
                >
                  <div className="row-between" style={{ marginBottom: 12 }}>
                    <div className="row" style={{ gap: 9, minWidth: 0 }}>
                      <span className="sensor-icon" style={{ width: 26, height: 26 }}>
                        <Icon name={spec.icon} size={14} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div className="t-sm" style={{ fontWeight: 600 }}>
                          {spec.label}
                        </div>
                        <div className="t-xs faint mono">{device?.model || '—'}</div>
                      </div>
                    </div>
                    <span className={`badge ${tone}`}>{score.toFixed(0)}</span>
                  </div>

                  <div className="row-between" style={{ marginBottom: 8 }}>
                    <span className="mono" style={{ fontSize: 19, fontWeight: 700 }}>
                      {num(value, spec.decimals)}
                      <span className="sensor-unit">{spec.unit}</span>
                    </span>
                    <span className="t-xs faint mono">{device?.pin || '—'}</span>
                  </div>

                  <Meter value={score} tone={tone} />
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* ── Component registry ── */}
      <Card>
        <CardHead icon="package" title="Component registry" desc="Full bill of materials for one kitchen node">
          <div className="row" style={{ gap: 5 }}>
            {[
              { id: 'all', label: `All ${HARDWARE.length}` },
              { id: 'fitted', label: `Fitted ${fitted.length}` },
              { id: 'available', label: `Available ${available.length}` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`badge${filter === f.id ? ' brand' : ''}`}
                style={{ cursor: 'pointer', textTransform: 'none', letterSpacing: 0.2 }}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </CardHead>

        <div className="card-body">
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))' }}>
            {visible.map((h) => {
              const spec = h.channel ? specByKey[h.channel] : null;
              const live = spec ? spec.tone(data.sensor[h.channel]) : null;

              return (
                <div
                  key={h.id}
                  className="card pad hoverable"
                  style={{
                    background: 'var(--surface-2)',
                    opacity: h.fitted ? 1 : 0.78,
                    borderStyle: h.fitted ? 'solid' : 'dashed',
                  }}
                >
                  <div className="row-between" style={{ marginBottom: 12, alignItems: 'flex-start' }}>
                    <div className="row" style={{ gap: 10, minWidth: 0 }}>
                      <span
                        className="card-title-icon"
                        style={h.fitted ? { color: 'var(--brand-text)', background: 'var(--brand-soft)' } : undefined}
                      >
                        <Icon name={h.icon} size={15} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div className="t-sm" style={{ fontWeight: 650 }}>
                          {h.model}
                        </div>
                        <div className="t-xs faint">{h.role}</div>
                      </div>
                    </div>
                    {h.fitted ? (
                      live ? (
                        <span className={`badge ${TONE_VAR[live]}`}>
                          <span className={`pulse-dot${live === 'safe' ? '' : ' off'}`} style={{ width: 5, height: 5 }} />
                          Live
                        </span>
                      ) : (
                        <Badge tone="ok">Fitted</Badge>
                      )
                    ) : (
                      <Badge>Available</Badge>
                    )}
                  </div>

                  <p className="t-xs muted" style={{ lineHeight: 1.6, marginBottom: 13, minHeight: 34 }}>
                    {h.purpose}
                  </p>

                  <div className="kv" style={{ padding: '6px 0' }}>
                    <span className="faint">Pin</span>
                    <span className="mono t-xs">{h.pin}</span>
                  </div>
                  <div className="kv" style={{ padding: '6px 0' }}>
                    <span className="faint">Interface</span>
                    <span className="mono t-xs">{h.bus}</span>
                  </div>
                  <div className="kv" style={{ padding: '6px 0' }}>
                    <span className="faint">Approx. price</span>
                    <span className="mono t-xs">
                      ₹{h.price[0]} – ₹{h.price[1]}
                    </span>
                  </div>
                  <div className="kv" style={{ padding: '6px 0' }}>
                    <span className="faint">Supplier</span>
                    <span className="t-xs">{h.vendor}</span>
                  </div>

                  {h.note && (
                    <div
                      className="row"
                      style={{
                        gap: 8,
                        marginTop: 12,
                        padding: 10,
                        borderRadius: 'var(--r-xs)',
                        background: 'var(--info-soft)',
                        border: '1px solid var(--info-line)',
                        alignItems: 'flex-start',
                      }}
                    >
                      <Icon name="alert" size={12} style={{ color: 'var(--info)', flexShrink: 0, marginTop: 2 }} />
                      <span className="t-xs" style={{ color: 'var(--text-muted)', lineHeight: 1.55 }}>
                        {h.note}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
