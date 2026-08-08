import { useEffect, useMemo, useState } from 'react';
import Icon from './components/Icon';
import { Badge } from './components/ui';
import { useAlertVoice, useLiveData, useTheme } from './hooks/useLiveData';
import { ToastProvider } from './hooks/useToast';
import { api } from './lib/api';
import AIAnalytics from './views/AIAnalytics';
import AuditorPanel from './views/AuditorPanel';
import ConsumerBadge from './views/ConsumerBadge';
import HardwareRegistry from './views/HardwareRegistry';
import OwnerDashboard from './views/OwnerDashboard';
import PublicBadge from './views/PublicBadge';

const VIEWS = [
  {
    id: 'owner',
    label: 'Dashboard',
    icon: 'gauge',
    title: 'Kitchen Compliance Dashboard',
    subtitle: 'Live sensor telemetry, trust score and alerts',
    crumb: 'Dashboard',
    Component: OwnerDashboard,
  },
  {
    id: 'hardware',
    label: 'Hardware',
    icon: 'chip',
    title: 'Hardware Registry',
    subtitle: 'Sensor modules, GPIO map and live channel health',
    crumb: 'Hardware',
    Component: HardwareRegistry,
  },
  {
    id: 'auditor',
    label: 'Auditor Panel',
    icon: 'clipboard',
    title: 'Auditor Panel',
    subtitle: 'Unannounced inspections and NABL lab uploads',
    crumb: 'Audits',
    Component: AuditorPanel,
  },
  {
    id: 'consumer',
    label: 'Consumer Badge',
    icon: 'phone',
    title: 'Consumer Badge',
    subtitle: 'The QR-scanned view a diner sees at the entrance',
    crumb: 'Badge',
    Component: ConsumerBadge,
  },
  {
    id: 'ai',
    label: 'AI Analytics',
    icon: 'brain',
    title: 'AI Analytics',
    subtitle: 'Review NLP, bot detection and spoilage prediction',
    crumb: 'Analytics',
    Component: AIAnalytics,
  },
];

/** Portal-style coloured quick-access strip. */
const QUICK_TILES = [
  { id: 'owner', label: 'Track Telemetry', sub: 'Live sensor feed', icon: 'activity', cls: 'qt-navy' },
  { id: 'auditor', label: 'File Audit', sub: 'FSSAI inspection', icon: 'clipboard', cls: 'qt-red' },
  { id: 'auditor', label: 'Lab Report', sub: 'NABL upload', icon: 'flask', cls: 'qt-olive' },
  { id: 'consumer', label: 'Verify Badge', sub: 'Consumer view', icon: 'qr', cls: 'qt-teal' },
  { id: 'ai', label: 'Review Engine', sub: 'NLP analysis', icon: 'brain', cls: 'qt-amber' },
];

function Shell() {
  const [active, setActive] = useState('owner');
  const [voice, setVoice] = useState(false);
  const [query, setQuery] = useState('');
  const [venues, setVenues] = useState([]);
  const [venueId, setVenueId] = useState(null);
  const [theme, toggleTheme] = useTheme();
  const { data, connected, error, refresh, loading } = useLiveData(venueId);

  useAlertVoice(data?.criticalAlerts, voice, venueId);

  // Load the venue directory once, then keep the switcher's scores fresh.
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      api
        .restaurants()
        .then((list) => {
          if (cancelled) return;
          setVenues(list);
          setVenueId((current) => current ?? list[0]?.id ?? null);
        })
        .catch(() => {});
    load();
    const id = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const view = VIEWS.find((v) => v.id === active) || VIEWS[0];
  const { Component } = view;

  useEffect(() => {
    document.title = data
      ? `${data.trustScore.toFixed(1)} · ${data.status} — JPureva`
      : 'JPureva — Food Safety Compliance System';
  }, [data]);

  /** Search jumps to the workspace whose name best matches. */
  const searchHit = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return VIEWS.find((v) => v.label.toLowerCase().includes(q) || v.title.toLowerCase().includes(q));
  }, [query]);

  const openSearch = (e) => {
    e.preventDefault();
    if (searchHit) {
      setActive(searchHit.id);
      setQuery('');
    }
  };

  const alertCount = data?.activeAlerts.length ?? 0;

  return (
    <div className="shell">
      {/* ── Green masthead ── */}
      <header className="masthead">
        <div className="masthead-brand">
          <span className="masthead-logo">
            <Icon name="shieldCheck" size={19} />
          </span>
          <div>
            <div className="masthead-name">JPureva</div>
            <div className="masthead-sub">Food Safety Compliance System</div>
          </div>
        </div>

        {venues.length > 1 && (
          <select
            className="venue-select"
            value={venueId ?? ''}
            onChange={(e) => setVenueId(Number(e.target.value))}
            aria-label="Select venue"
            title="Switch monitored venue"
          >
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} — {v.trust_score.toFixed(1)} {v.status}
              </option>
            ))}
          </select>
        )}

        <form className="masthead-search" onSubmit={openSearch}>
          <span className="search-icon">
            <Icon name="eye" size={15} />
          </span>
          <input
            type="search"
            placeholder="Search workspaces, sensors, reports…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search"
          />
        </form>

        <div className="masthead-actions">
          <button
            className="mast-btn"
            title={`${alertCount} open alert${alertCount === 1 ? '' : 's'}`}
            onClick={() => setActive('owner')}
          >
            <Icon name="bell" size={16} />
            {alertCount > 0 && <span className="mast-badge">{alertCount > 99 ? '99+' : alertCount}</span>}
          </button>

          <button
            className={`mast-btn${voice ? ' on' : ''}`}
            onClick={() => setVoice((v) => !v)}
            title={voice ? 'Mute alert announcements' : 'Announce critical alerts aloud'}
            aria-pressed={voice}
          >
            <Icon name={voice ? 'volume' : 'volumeOff'} size={16} />
          </button>

          <button className="mast-btn" onClick={toggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
          </button>

          <button className="mast-btn" onClick={refresh} title="Refresh now">
            <Icon name="refresh" size={16} />
          </button>

          <div className="mast-user">
            <span className="mast-user-avatar">SG</span>
            <div style={{ lineHeight: 1.2 }}>
              <div style={{ fontSize: 12, fontWeight: 650 }}>Kitchen Admin</div>
              <div style={{ fontSize: 9.5, opacity: 0.85 }}>FBO Licence Holder</div>
            </div>
          </div>
        </div>
      </header>

      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="profile-card">
          <span className="profile-avatar">
            <Icon name="shieldCheck" size={26} />
          </span>
          <div className="profile-name">{data?.name || 'Loading venue…'}</div>
          <div className="profile-role">{data?.area || 'Monitored Venue'}</div>
          {data && (
            <Badge tone={data.status === 'GREEN' ? 'ok' : data.status === 'YELLOW' ? 'warn' : 'bad'}>
              {data.trustScore.toFixed(1)} · {data.status}
            </Badge>
          )}
        </div>

        <div className="nav-label">Workspaces</div>
        {VIEWS.map((v) => (
          <button
            key={v.id}
            className={`nav-item${active === v.id ? ' active' : ''}`}
            onClick={() => setActive(v.id)}
            title={v.label}
          >
            <span className="nav-icon">
              <Icon name={v.icon} size={17} />
            </span>
            <span className="nav-text">{v.label}</span>
            {v.id === 'owner' && alertCount > 0 && <span className="nav-count">{alertCount}</span>}
          </button>
        ))}

        <div className="sidebar-footer">
          <div className={`status-card${connected ? '' : ' off'}`}>
            <div className="row" style={{ justifyContent: 'center', marginBottom: 5 }}>
              <span className={`pulse-dot${connected ? '' : ' off'}`} />
              <span
                className="conn-text t-xs"
                style={{ fontWeight: 700, color: connected ? 'var(--ok-text)' : 'var(--bad-text)' }}
              >
                {connected ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
            <div className="conn-text t-xs faint">
              {connected ? 'Polling every 3 seconds' : 'Backend unreachable'}
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="main">
        <div className="page-head">
          <div>
            <div className="page-title">{view.title}</div>
            <div className="page-sub">{view.subtitle}</div>
          </div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <span>JPureva</span>
            <span className="sep">›</span>
            <span>{data?.name || 'Venue'}</span>
            <span className="sep">›</span>
            <span className="current">{view.crumb}</span>
          </nav>
        </div>

        <main className="page">
          {loading && (
            <div className="boot">
              <div className="boot-ring" />
              <div className="t-sm muted">Connecting to the JPureva compliance engine…</div>
            </div>
          )}

          {!loading && !data && (
            <div className="boot">
              <span className="empty-icon" style={{ color: 'var(--bad)' }}>
                <Icon name="wifi" size={21} />
              </span>
              <div className="t-md" style={{ fontWeight: 650 }}>
                Cannot reach the backend
              </div>
              <div className="t-sm faint" style={{ maxWidth: 430, textAlign: 'center', lineHeight: 1.65 }}>
                {error || 'Request failed.'} Start the API with{' '}
                <code className="mono" style={{ color: 'var(--brand-text)' }}>
                  python -m backend.app
                </code>{' '}
                and make sure it is listening on port 8000.
              </div>
              <button className="btn btn-brand" onClick={refresh}>
                <Icon name="refresh" size={14} /> Retry
              </button>
            </div>
          )}

          {data && (
            <>
              <div className="quick-strip">
                {QUICK_TILES.map((t) => (
                  <button key={t.label} className={`quick-tile ${t.cls}`} onClick={() => setActive(t.id)}>
                    <span className="qt-icon">
                      <Icon name={t.icon} size={17} />
                    </span>
                    <span>
                      <span className="qt-label" style={{ display: 'block' }}>
                        {t.label}
                      </span>
                      <span className="qt-sub">{t.sub}</span>
                    </span>
                  </button>
                ))}
              </div>

              <Component
                key={`${view.id}-${venueId}`}
                data={data}
                refresh={refresh}
                theme={theme}
                venueId={venueId}
                venues={venues}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

/** `/badge/:id` is the URL encoded in each venue's QR code. */
function routeVenueId() {
  const match = /^\/badge\/(\d+)\/?$/.exec(window.location.pathname);
  return match ? Number(match[1]) : null;
}

export default function App() {
  const badgeVenueId = routeVenueId();

  if (badgeVenueId !== null) {
    return (
      <ToastProvider>
        <PublicBadge restaurantId={badgeVenueId} />
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}
