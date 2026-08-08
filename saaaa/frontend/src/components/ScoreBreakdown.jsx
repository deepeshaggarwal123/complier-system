import Icon from './Icon';
import { Meter } from './ui';
import { criticalOverrides, scoreBreakdown } from '../lib/scoring';

/**
 * Shows how the FSSAI-weighted formula reaches the final score, and surfaces
 * any critical checkpoint that zeroed it out.
 */
export default function ScoreBreakdown({ data }) {
  const pillars = scoreBreakdown({
    audit: data.audit,
    lab: data.lab,
    sensor: data.sensor,
    reviews: data.reviews,
  });

  const overrides = criticalOverrides({ sensor: data.sensor, lab: data.lab });

  return (
    <div>
      {overrides.length > 0 && (
        <div
          style={{
            padding: '12px 13px',
            marginBottom: 18,
            borderRadius: 'var(--r-sm)',
            background: 'var(--bad-soft)',
            border: '1px solid var(--bad-line)',
          }}
        >
          <div className="row" style={{ color: 'var(--bad-text)', marginBottom: 8 }}>
            <Icon name="alert" size={14} />
            <span className="t-xs" style={{ fontWeight: 700, letterSpacing: 0.5 }}>
              CRITICAL OVERRIDE — SCORE FORCED TO 0
            </span>
          </div>
          {overrides.map((o) => (
            <div key={o.key} className="t-xs" style={{ color: 'var(--text-muted)', paddingLeft: 22 }}>
              • {o.label} <span className="faint">({o.detail})</span>
            </div>
          ))}
        </div>
      )}

      <div className="row-between" style={{ marginBottom: 14 }}>
        <span className="eyebrow">Weighted pillars</span>
        <span className="eyebrow">Contribution</span>
      </div>

      {pillars.map((p) => (
        <div key={p.key} className="weight-row">
          <div className="row-between">
            <span className="t-sm" style={{ color: 'var(--text-muted)', fontWeight: 550 }}>
              {p.label}
              <span className="faint mono" style={{ fontSize: 10.5, marginLeft: 6 }}>
                ×{p.weight.toFixed(2)}
              </span>
            </span>
            <span className="row" style={{ gap: 8 }}>
              <span className="mono t-xs faint">{p.score.toFixed(0)}</span>
              <span className="mono t-sm" style={{ fontWeight: 700, color: `var(--${p.tone})` }}>
                {p.contribution.toFixed(1)}
              </span>
            </span>
          </div>
          <Meter value={p.score} tone={p.tone} />
        </div>
      ))}

      <div className="divider" />

      <div className="row-between">
        <span className="t-sm muted" style={{ fontWeight: 600 }}>
          {overrides.length ? 'Formula result (overridden)' : 'Composite total'}
        </span>
        <span
          className="mono"
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: overrides.length ? 'var(--text-faint)' : 'var(--text)',
            textDecoration: overrides.length ? 'line-through' : 'none',
          }}
        >
          {pillars.reduce((a, p) => a + p.contribution, 0).toFixed(1)}
        </span>
      </div>
    </div>
  );
}
