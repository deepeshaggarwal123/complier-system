/**
 * Inline stroke-icon set. Keeping icons as SVG (rather than emoji) means they
 * inherit `currentColor` and stay crisp at every size.
 */

const PATHS = {
  shield: <path d="M12 3 4.5 6v5.4c0 4.4 3.1 8.5 7.5 9.6 4.4-1.1 7.5-5.2 7.5-9.6V6L12 3Z" />,
  shieldCheck: (
    <>
      <path d="M12 3 4.5 6v5.4c0 4.4 3.1 8.5 7.5 9.6 4.4-1.1 7.5-5.2 7.5-9.6V6L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  gauge: (
    <>
      <path d="M12 20a8 8 0 1 0-8-8" />
      <path d="M4 20h16" />
      <path d="m12 14 4-5" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2H9V4Z" />
      <path d="M9 12h6M9 16h4" />
    </>
  ),
  phone: (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="3" />
      <path d="M10.5 5.5h3" />
      <path d="M11 18.5h2" />
    </>
  ),
  brain: (
    <>
      <rect x="4" y="7" width="16" height="11" rx="3" />
      <path d="M9 7V5M15 7V5M4.5 11H2M4.5 15H2M22 11h-2.5M22 15h-2.5" />
      <path d="M10 11.5h4v3h-4z" />
    </>
  ),
  snow: (
    <>
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
      <path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2" />
    </>
  ),
  drop: <path d="M12 3.5c3 3.6 5.5 6.4 5.5 9.4A5.5 5.5 0 0 1 12 18.4a5.5 5.5 0 0 1-5.5-5.5c0-3 2.5-5.8 5.5-9.4Z" />,
  wind: (
    <>
      <path d="M3 8h9a3 3 0 1 0-3-3" />
      <path d="M3 12h13a3 3 0 1 1-3 3" />
      <path d="M3 16h6" />
    </>
  ),
  soap: (
    <>
      <path d="M7 12h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Z" />
      <path d="M10 12V9.5a2 2 0 0 1 4 0V12" />
      <path d="M12 4.5V3M15.5 6l1-1M8.5 6l-1-1" />
    </>
  ),
  door: (
    <>
      <path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17" />
      <path d="M4 21h16" />
      <path d="M14.5 12v1.5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.5 3 19.5h18L12 4.5Z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  flame: (
    <>
      <path d="M12 3c.6 3 2.4 4 4 6a6.5 6.5 0 1 1-11 4.6C5 10.5 8.5 9.4 9 5c1.6.9 2.6 2 3 4Z" />
      <path d="M12 20a3 3 0 0 0 1.6-5.6c-.6-.4-1.2-1.2-1.6-2.4-1 1.6-2.2 2.2-2.7 3.4A3 3 0 0 0 12 20Z" />
    </>
  ),
  air: (
    <>
      <path d="M3 9h11a3 3 0 1 0-3-3" />
      <path d="M3 14h8a3 3 0 1 1-3 3" />
      <circle cx="18" cy="12" r="1" />
      <circle cx="20.5" cy="8.5" r="1" />
      <circle cx="20.5" cy="15.5" r="1" />
    </>
  ),
  package: (
    <>
      <path d="M12 3 3.5 7.5v9L12 21l8.5-4.5v-9L12 3Z" />
      <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
    </>
  ),
  plug: (
    <>
      <path d="M9 3v5M15 3v5" />
      <path d="M6 8h12v3a6 6 0 0 1-12 0V8Z" />
      <path d="M12 17v4" />
    </>
  ),
  bell: (
    <>
      <path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6Z" />
      <path d="M10.5 19a2 2 0 0 0 3 0" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6 6 18" />,
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-13.8-5.5L4 8" />
      <path d="M4 13a8 8 0 0 0 13.8 5.5L20 16" />
      <path d="M4 4v4h4M20 20v-4h-4" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
  volume: (
    <>
      <path d="M4 9.5h3L11 6v12l-4-3.5H4v-5Z" />
      <path d="M15 9.5a4 4 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M4 9.5h3L11 6v12l-4-3.5H4v-5Z" />
      <path d="m15 10 4 4M19 10l-4 4" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 8h10M18 8h2M4 16h4M12 16h8" />
      <circle cx="16" cy="8" r="2" />
      <circle cx="10" cy="16" r="2" />
    </>
  ),
  send: <path d="M20 4 3 10.5l7 2.5 2.5 7L20 4Z" />,
  flask: (
    <>
      <path d="M10 3v6L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" />
      <path d="M9 3h6M7.5 14h9" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="6" rx="7" ry="3" />
      <path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
      <path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" />
    </>
  ),
  activity: <path d="M3 12h4l2.5-7 5 14L17 12h4" />,
  bot: (
    <>
      <rect x="4" y="8" width="16" height="12" rx="3" />
      <path d="M12 8V4.5M9 14h.01M15 14h.01M9.5 17h5" />
      <circle cx="12" cy="3.5" r="1.2" />
    </>
  ),
  chevronDown: <path d="m6 9 6 6 6-6" />,
  qr: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <path d="M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2" />
    </>
  ),
  wifi: (
    <>
      <path d="M4.5 9a11 11 0 0 1 15 0M7.5 12.5a7 7 0 0 1 9 0M10.5 16a3 3 0 0 1 3 0" />
      <path d="M12 19.5h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3" />
    </>
  ),
  microbe: (
    <>
      <path d="M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z" />
      <path d="M9.5 10h.01M14 9.5h.01M11 14h.01M15 13.5h.01" />
    </>
  ),
  star: <path d="m12 4 2.3 4.9 5.2.7-3.8 3.7 1 5.3-4.7-2.6-4.7 2.6 1-5.3L4.5 9.6l5.2-.7L12 4Z" />,
  message: <path d="M20 12a7 7 0 0 1-7 7H8l-4 2.5.9-3.4A7 7 0 0 1 11 5h2a7 7 0 0 1 7 7Z" />,
  trending: (
    <>
      <path d="M3 17.5 9.5 11l4 4L21 7" />
      <path d="M16 7h5v5" />
    </>
  ),
  chip: (
    <>
      <rect x="7" y="7" width="10" height="10" rx="2" />
      <path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
};

export default function Icon({ name, size = 16, strokeWidth = 1.75, className, style }) {
  const path = PATHS[name];
  if (!path) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      {path}
    </svg>
  );
}
