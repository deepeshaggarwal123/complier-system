import { useMemo } from 'react';
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { EmptyState } from './ui';
import { formatClock } from '../lib/format';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

/** Reads the live theme tokens so the chart re-colours with the app. */
function readTheme() {
  if (typeof window === 'undefined') return {};
  const s = getComputedStyle(document.documentElement);
  const get = (name) => s.getPropertyValue(name).trim();
  return {
    text: get('--text-muted'),
    faint: get('--text-faint'),
    grid: get('--border'),
    surface: get('--surface'),
    border: get('--border-strong'),
    brand: get('--brand') || '#14b8a6',
    info: get('--info') || '#60a5fa',
  };
}

function withAlpha(color, alpha) {
  // Tokens are hex; convert to rgba for fill gradients.
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const int = parseInt(m[1], 16);
  return `rgba(${(int >> 16) & 255}, ${(int >> 8) & 255}, ${int & 255}, ${alpha})`;
}

export default function TelemetryChart({ history, theme }) {
  const t = useMemo(() => readTheme(), [theme]);

  const { data, options } = useMemo(() => {
    const labels = history.map((h) => formatClock(h.timestamp));

    return {
      data: {
        labels,
        datasets: [
          {
            label: 'Freezer °C',
            data: history.map((h) => h.freezer_temp),
            borderColor: t.brand,
            backgroundColor: withAlpha(t.brand, 0.13),
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 4,
            pointHoverBorderWidth: 2,
            pointHoverBackgroundColor: t.surface,
            pointHoverBorderColor: t.brand,
            fill: true,
            tension: 0.35,
            yAxisID: 'y',
          },
          {
            label: 'Water TDS ppm',
            data: history.map((h) => h.water_tds),
            borderColor: t.info,
            backgroundColor: withAlpha(t.info, 0.08),
            borderWidth: 2,
            borderDash: [5, 4],
            pointRadius: 0,
            pointHoverRadius: 4,
            pointHoverBorderWidth: 2,
            pointHoverBackgroundColor: t.surface,
            pointHoverBorderColor: t.info,
            fill: true,
            tension: 0.35,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 500 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: t.surface,
            borderColor: t.border,
            borderWidth: 1,
            titleColor: t.text,
            bodyColor: t.text,
            padding: 11,
            cornerRadius: 9,
            boxPadding: 5,
            displayColors: true,
            usePointStyle: true,
            titleFont: { family: 'Inter', size: 11, weight: '700' },
            bodyFont: { family: 'JetBrains Mono', size: 11 },
          },
        },
        scales: {
          x: {
            ticks: { color: t.faint, font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 7, maxRotation: 0 },
            grid: { display: false },
            border: { color: t.grid },
          },
          y: {
            position: 'left',
            ticks: { color: t.brand, font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 6 },
            grid: { color: t.grid, drawTicks: false },
            border: { display: false },
          },
          y1: {
            position: 'right',
            ticks: { color: t.info, font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 6 },
            grid: { display: false },
            border: { display: false },
          },
        },
      },
    };
  }, [history, t]);

  if (!history.length) {
    return <EmptyState icon="activity" title="No telemetry yet" hint="Send a reading from the hardware simulator to start the trace." />;
  }

  return (
    <div className="chart-box">
      <Line data={data} options={options} />
    </div>
  );
}
