import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

const POLL_MS = 3000;

/**
 * Polls the restaurant status endpoint and tracks connection health.
 * Previous data is retained across failed polls so the dashboard shows the
 * last known state rather than blanking out.
 */
export function useLiveData(restaurantId) {
  const [data, setData] = useState(null);
  const [connected, setConnected] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const next = await api.status(restaurantId);
      if (!alive.current) return next;
      setData(next);
      setConnected(true);
      setError(null);
      setLastUpdated(new Date());
      return next;
    } catch (err) {
      if (alive.current) {
        setConnected(false);
        setError(err.message);
      }
      return null;
    }
  }, [restaurantId]);

  // Clear stale data when switching venues so the previous venue's numbers
  // never render under the new venue's name.
  useEffect(() => {
    setData(null);
  }, [restaurantId]);

  useEffect(() => {
    alive.current = true;
    refresh();
    const id = setInterval(refresh, POLL_MS);
    return () => {
      alive.current = false;
      clearInterval(id);
    };
  }, [refresh]);

  return { data, connected, error, lastUpdated, refresh, loading: data === null && connected };
}

/**
 * Reads newly-raised CRITICAL alerts aloud via the Web Speech API.
 * Alerts present on the very first payload are marked as already-spoken so a
 * page refresh doesn't replay the whole backlog.
 */
export function useAlertVoice(alerts, enabled, venueKey) {
  const spoken = useRef(new Set());
  const primed = useRef(false);

  // Switching venues starts a fresh backlog — otherwise the new venue's
  // existing alerts would all be read out as if they had just fired.
  useEffect(() => {
    spoken.current = new Set();
    primed.current = false;
  }, [venueKey]);

  useEffect(() => {
    if (!alerts) return;

    const keys = alerts.map((a) => a.id ?? `${a.message}-${a.timestamp}`);

    if (!primed.current) {
      keys.forEach((k) => spoken.current.add(k));
      primed.current = true;
      return;
    }

    if (!enabled || typeof window === 'undefined' || !window.speechSynthesis) {
      // Still record them so un-muting doesn't dump a backlog.
      keys.forEach((k) => spoken.current.add(k));
      return;
    }

    alerts.forEach((alert, i) => {
      const key = keys[i];
      if (spoken.current.has(key)) return;
      spoken.current.add(key);

      const utterance = new SpeechSynthesisUtterance(
        `Critical food safety alert. ${alert.message.replace(/^CRITICAL:\s*/i, '')}`
      );
      utterance.rate = 0.98;
      utterance.pitch = 0.85;
      utterance.volume = 0.85;
      window.speechSynthesis.speak(utterance);
    });
  }, [alerts, enabled]);

  useEffect(() => {
    if (!enabled && typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, [enabled]);
}

/** Persisted light/dark theme, applied to the document root. */
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    return localStorage.getItem('jpureva-theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('jpureva-theme', theme);
  }, [theme]);

  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}
