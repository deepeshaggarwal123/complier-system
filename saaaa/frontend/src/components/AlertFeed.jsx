import { useState } from 'react';
import Icon from './Icon';
import { Button, EmptyState } from './ui';
import { formatRelative, formatTime } from '../lib/format';

/** Alert text arrives prefixed with its own severity; strip it for display. */
const clean = (message) => message.replace(/^(CRITICAL|WARNING):\s*/i, '');

export default function AlertFeed({ alerts, onResolve, maxHeight = 400 }) {
  const [busyId, setBusyId] = useState(null);

  const handleResolve = async (id) => {
    setBusyId(id);
    await onResolve(id);
    setBusyId(null);
  };

  if (!alerts.length) {
    return <EmptyState icon="shieldCheck" title="No alerts" hint="Every monitored channel is inside its safe zone." />;
  }

  return (
    <div className="scroll-y" style={{ maxHeight, paddingRight: 6 }}>
      {alerts.map((alert) => {
        const critical = alert.severity === 'CRITICAL';
        return (
          <div
            key={alert.id}
            className={`alert ${critical ? 'critical' : 'warning'}${alert.resolved ? ' resolved' : ''}`}
          >
            <span className="alert-dot" />

            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="alert-msg">{clean(alert.message)}</div>
              <div className="row t-xs faint" style={{ marginTop: 5, gap: 7 }}>
                <span className={`badge ${critical ? 'bad' : 'warn'}`} style={{ padding: '1px 6px', fontSize: 9.5 }}>
                  {alert.severity}
                </span>
                <span className="mono" title={formatTime(alert.timestamp)}>
                  {formatRelative(alert.timestamp)}
                </span>
                {alert.resolved && (
                  <span className="row" style={{ gap: 3, color: 'var(--ok-text)' }}>
                    <Icon name="check" size={11} strokeWidth={2.5} /> resolved
                  </span>
                )}
              </div>
            </div>

            {!alert.resolved && onResolve && (
              <div className="alert-resolve">
                <Button
                  variant="ghost"
                  size="sm"
                  loading={busyId === alert.id}
                  onClick={() => handleResolve(alert.id)}
                  title="Mark as resolved"
                >
                  {busyId === alert.id ? '' : 'Resolve'}
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
