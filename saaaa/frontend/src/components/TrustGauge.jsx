import { STATUS_META, statusFor } from '../lib/scoring';
import Icon from './Icon';

const SIZE = 208;
const STROKE = 13;
const RADIUS = (SIZE - STROKE) / 2 - 6;
const CIRC = 2 * Math.PI * RADIUS;
/** Leave a 90° gap at the bottom so the arc reads as a dial, not a ring. */
const SWEEP = 0.75;

const TONE_COLOR = { ok: 'var(--ok)', warn: 'var(--warn)', bad: 'var(--bad)' };

export default function TrustGauge({ score = 0, status }) {
  const resolved = status || statusFor(score);
  const meta = STATUS_META[resolved] || STATUS_META.RED;
  const color = TONE_COLOR[meta.tone];

  const pct = Math.max(0, Math.min(100, score)) / 100;
  const track = CIRC * SWEEP;
  const filled = track * pct;

  return (
    <div>
      <div className="gauge-wrap">
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img"
          aria-label={`Trust score ${score.toFixed(1)} out of 100, status ${resolved}`}>
          <defs>
            <linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.55" />
              <stop offset="100%" stopColor={color} />
            </linearGradient>
          </defs>

          {/* Track */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--surface-3)"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${track} ${CIRC}`}
            transform={`rotate(135 ${SIZE / 2} ${SIZE / 2})`}
          />

          {/* Value arc */}
          <circle
            className="gauge-arc"
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="url(#gauge-grad)"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${CIRC}`}
            transform={`rotate(135 ${SIZE / 2} ${SIZE / 2})`}
            style={{ filter: `drop-shadow(0 0 9px ${color}55)` }}
          />

          {/* Threshold ticks at 50 and 80 */}
          {[50, 80].map((t) => {
            const angle = 135 + (t / 100) * SWEEP * 360;
            const rad = (angle * Math.PI) / 180;
            const inner = RADIUS - STROKE / 2 - 3;
            const outer = RADIUS + STROKE / 2 + 3;
            const cx = SIZE / 2;
            const cy = SIZE / 2;
            return (
              <line
                key={t}
                x1={cx + Math.cos(rad) * inner}
                y1={cy + Math.sin(rad) * inner}
                x2={cx + Math.cos(rad) * outer}
                y2={cy + Math.sin(rad) * outer}
                stroke="var(--border-strong)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        <div className="gauge-center">
          <span className="gauge-score" style={{ color }}>
            {score.toFixed(1)}
          </span>
          <span className="eyebrow" style={{ letterSpacing: 1.4 }}>
            Trust Score
          </span>
        </div>
      </div>

      <div className="row" style={{ justifyContent: 'center', marginTop: 6 }}>
        <span className={`badge ${meta.tone} lg`}>
          <Icon name={meta.tone === 'ok' ? 'shieldCheck' : 'alert'} size={13} />
          {resolved} — {meta.label}
        </span>
      </div>
    </div>
  );
}
