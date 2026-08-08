/** Shared presentational primitives used across every view. */

import Icon from './Icon';

export function Card({ children, className = '', pad = false, ...rest }) {
  return (
    <div className={`card${pad ? ' pad' : ''} ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function CardHead({ icon, title, desc, children }) {
  return (
    <div className="card-head">
      {icon && (
        <span className="card-title-icon">
          <Icon name={icon} size={15} />
        </span>
      )}
      <div style={{ minWidth: 0 }}>
        <div className="card-title">{title}</div>
        {desc && <div className="card-desc">{desc}</div>}
      </div>
      {children && <div className="card-head-end">{children}</div>}
    </div>
  );
}

export function Button({
  children,
  variant = 'outline',
  size,
  loading = false,
  icon,
  className = '',
  disabled,
  ...rest
}) {
  return (
    <button
      className={`btn btn-${variant}${size === 'sm' ? ' btn-sm' : ''} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <span className="spinner" /> : icon ? <Icon name={icon} size={14} /> : null}
      {children}
    </button>
  );
}

export function Badge({ tone, children, size, icon }) {
  return (
    <span className={`badge${tone ? ` ${tone}` : ''}${size === 'lg' ? ' lg' : ''}`}>
      {icon && <Icon name={icon} size={size === 'lg' ? 13 : 11} />}
      {children}
    </span>
  );
}

export function Meter({ value, tone, thick = false }) {
  return (
    <div className={`meter${thick ? ' thick' : ''}`}>
      <div
        className={`meter-fill${tone ? ` ${tone}` : ''}`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function Slider({ label, value, min, max, step = 1, unit = '', tone, onChange, hint }) {
  const pct = ((value - min) / (max - min)) * 100;

  return (
    <div className="field">
      <div className="field-label">
        <span>{label}</span>
        <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
          {value}
          {unit && <span className="faint" style={{ fontWeight: 500 }}>{` ${unit}`}</span>}
        </span>
      </div>
      <input
        type="range"
        className={`range${tone ? ` tone-${tone}` : ''}`}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--pct': `${pct}%` }}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={label}
      />
      <div className="range-scale">
        <span>
          {min}
          {unit}
        </span>
        {hint && <span style={{ color: 'var(--text-faint)' }}>{hint}</span>}
        <span>
          {max}
          {unit}
        </span>
      </div>
    </div>
  );
}

export function CheckRow({ checked, onChange, label, hint }) {
  return (
    <label className={`check-row${checked ? ' on' : ''}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="check-box">{checked && <Icon name="check" size={11} strokeWidth={3} />}</span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block' }}>{label}</span>
        {hint && <span className="t-xs faint">{hint}</span>}
      </span>
    </label>
  );
}

export function Switch({ checked, onChange, tone, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch${checked ? ' on' : ''}${tone ? ` tone-${tone}` : ''}`}
      onClick={() => onChange(!checked)}
    />
  );
}

export function EmptyState({ icon = 'checkCircle', title, hint }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={21} />
      </span>
      <div className="t-md" style={{ color: 'var(--text-muted)', fontWeight: 550 }}>
        {title}
      </div>
      {hint && <div className="t-xs">{hint}</div>}
    </div>
  );
}

/** KPI tile: figure and label on the left, circular tinted icon on the right. */
export function Stat({ icon, label, value, sub, tone, children }) {
  return (
    <div className="kpi">
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="kpi-value" style={tone ? { color: `var(--${tone})` } : undefined}>
          {value}
        </div>
        <div className="kpi-label">{label}</div>
        {sub && <div className="kpi-sub">{sub}</div>}
        {children && <div className="kpi-foot">{children}</div>}
      </div>
      {icon && (
        <span className={`kpi-icon${tone ? ` ${tone}` : ''}`}>
          <Icon name={icon} size={20} />
        </span>
      )}
    </div>
  );
}

export function SectionHeading({ title, children }) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      <span className="rule" />
      {children}
    </div>
  );
}
