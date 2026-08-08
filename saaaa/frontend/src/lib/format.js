/**
 * Timestamps come from SQLite DateTime columns, which SQLAlchemy stores
 * timezone-naive even though the backend writes UTC. A bare ISO string like
 * "2026-08-07T12:00:00" would be parsed as *local* time by the Date
 * constructor, so an explicit UTC marker is appended when one is missing.
 */
export function parseTimestamp(value) {
  if (!value) return null;
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasZone ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatTime(value) {
  const d = parseTimestamp(value);
  if (!d) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatClock(value) {
  const d = parseTimestamp(value);
  if (!d) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatRelative(value) {
  const d = parseTimestamp(value);
  if (!d) return '—';

  const seconds = Math.round((Date.now() - d.getTime()) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  return `${Math.round(hours / 24)}d ago`;
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const num = (value, decimals = 1) =>
  typeof value === 'number' && Number.isFinite(value) ? value.toFixed(decimals) : '—';
