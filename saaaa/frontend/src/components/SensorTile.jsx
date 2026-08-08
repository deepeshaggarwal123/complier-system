import Icon from './Icon';

const TONE_LABEL = { safe: 'OK', warning: 'Warn', critical: 'Alert' };
const TONE_VAR = { safe: 'ok', warning: 'warn', critical: 'bad' };

function Sparkline({ points, tone }) {
  if (!points || points.length < 2) return <div className="spark" />;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const w = 100;
  const h = 26;

  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * w;
    const y = h - ((p - min) / span) * (h - 4) - 2;
    return [x, y];
  });

  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  const area = `${line} L${w},${h} L0,${h} Z`;
  const color = `var(--${TONE_VAR[tone]})`;
  const gradId = `spark-${tone}`;

  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke"
        strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={coords[coords.length - 1][0]} cy={coords[coords.length - 1][1]} r="2"
        fill={color} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function SensorTile({ spec, value, history }) {
  const tone = spec.tone(value);
  const shown = typeof value === 'number' ? value.toFixed(spec.decimals) : '—';

  return (
    <div className={`sensor ${tone}`}>
      <div className="row-between">
        <div className="row" style={{ minWidth: 0 }}>
          <span className="sensor-icon">
            <Icon name={spec.icon} size={16} />
          </span>
          <span
            className="t-sm"
            style={{ fontWeight: 600, color: 'var(--text-muted)', minWidth: 0, lineHeight: 1.25 }}
          >
            {spec.label}
          </span>
        </div>
        <span className={`badge ${TONE_VAR[tone]}`} style={{ flexShrink: 0 }}>
          {TONE_LABEL[tone]}
        </span>
      </div>

      <div className="row" style={{ alignItems: 'baseline', gap: 0 }}>
        <span className="sensor-value">{shown}</span>
        {spec.unit && <span className="sensor-unit">{spec.unit}</span>}
      </div>

      <Sparkline points={history} tone={tone} />

      <div className="t-xs faint">Safe zone {spec.safeText}</div>
    </div>
  );
}
