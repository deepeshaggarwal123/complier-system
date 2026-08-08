import { useState } from 'react';
import Icon from './Icon';
import { Badge, Button, Card, CardHead, Slider } from './ui';
import { SENSOR_SPECS } from '../lib/scoring';
import { useToast } from '../hooks/useToast';
import { api } from '../lib/api';

/** One-click scenarios that exercise the backend's alert and override rules. */
const PRESETS = [
  {
    id: 'nominal',
    label: 'All nominal',
    tone: 'ok',
    values: {
      freezer_temp: -18, water_tds: 45, humidity: 42, soap_uses: 18,
      door_open_duration: 2, smoke_level: 38, air_quality: 92,
    },
  },
  {
    id: 'door',
    label: 'Door left open',
    tone: 'warn',
    values: {
      freezer_temp: 2, water_tds: 60, humidity: 78, soap_uses: 12,
      door_open_duration: 12, smoke_level: 60, air_quality: 130,
    },
  },
  {
    id: 'ro',
    label: 'RO failure',
    tone: 'bad',
    values: {
      freezer_temp: -16, water_tds: 180, humidity: 55, soap_uses: 8,
      door_open_duration: 3, smoke_level: 45, air_quality: 100,
    },
  },
  {
    id: 'coldchain',
    label: 'Cold chain break',
    tone: 'bad',
    values: {
      freezer_temp: 12, water_tds: 70, humidity: 88, soap_uses: 4,
      door_open_duration: 45, smoke_level: 90, air_quality: 260,
    },
  },
  {
    id: 'gas',
    label: 'LPG leak',
    tone: 'bad',
    values: {
      freezer_temp: -17, water_tds: 50, humidity: 60, soap_uses: 14,
      door_open_duration: 2, smoke_level: 950, air_quality: 210,
    },
  },
  {
    id: 'spoilage',
    label: 'Spoilage off-gassing',
    tone: 'bad',
    values: {
      freezer_temp: 4, water_tds: 65, humidity: 82, soap_uses: 9,
      door_open_duration: 8, smoke_level: 120, air_quality: 520,
    },
  },
];

const DEFAULTS = PRESETS[0].values;

export default function HardwareSimulator({ onSent, venueId }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(DEFAULTS);
  const [orders, setOrders] = useState(100);
  const [sending, setSending] = useState(false);
  const [activePreset, setActivePreset] = useState('nominal');
  const toast = useToast();

  const set = (key, value) => {
    setValues((v) => ({ ...v, [key]: value }));
    setActivePreset(null);
  };

  const applyPreset = (preset) => {
    setValues(preset.values);
    setActivePreset(preset.id);
  };

  const send = async () => {
    setSending(true);
    try {
      const res = await api.sendTelemetry({ ...values, pos_orders: orders }, venueId);
      toast(`Telemetry ingested — trust score now ${res.trust_score?.toFixed?.(1) ?? '—'} (${res.status})`);
      await onSent?.();
    } catch (err) {
      toast(`Ingress failed: ${err.message}`, 'error');
    }
    setSending(false);
  };

  return (
    <Card className={open ? 'accent-top' : ''}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          all: 'unset',
          display: 'block',
          width: '100%',
          cursor: 'pointer',
          boxSizing: 'border-box',
        }}
        aria-expanded={open}
      >
        <CardHead
          icon="chip"
          title="ESP32 Hardware Simulator"
          desc="Push synthetic telemetry to /api/iot/ingress without physical sensors"
        >
          <Badge tone="info">Dev tool</Badge>
          <Icon
            name="chevronDown"
            size={16}
            style={{
              color: 'var(--text-faint)',
              transform: open ? 'rotate(180deg)' : 'none',
              transition: 'transform 240ms',
            }}
          />
        </CardHead>
      </button>

      {open && (
        <div className="card-body collapse">
          <div className="row wrap" style={{ marginBottom: 20 }}>
            <span className="eyebrow" style={{ marginRight: 4 }}>
              Scenarios
            </span>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`badge ${activePreset === p.id ? p.tone : ''}`}
                style={{ cursor: 'pointer', textTransform: 'none', letterSpacing: 0.2, fontSize: 11 }}
                onClick={() => applyPreset(p)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '4px 26px' }}>
            {SENSOR_SPECS.map((spec) => {
              const value = values[spec.key];
              const tone = { safe: 'ok', warning: 'warn', critical: 'bad' }[spec.tone(value)];
              return (
                <Slider
                  key={spec.key}
                  label={spec.label}
                  value={value}
                  min={spec.range[0]}
                  max={spec.range[1]}
                  step={spec.step}
                  unit={spec.unit}
                  tone={tone}
                  onChange={(v) => set(spec.key, v)}
                />
              );
            })}
            <Slider
              label="POS Orders"
              value={orders}
              min={0}
              max={400}
              step={5}
              unit=""
              tone="ok"
              onChange={setOrders}
              hint="hygiene ratio reference"
            />
          </div>

          <div className="row" style={{ justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <Button variant="ghost" icon="refresh" onClick={() => applyPreset(PRESETS[0])}>
              Reset sliders
            </Button>
            <Button variant="brand" icon="send" loading={sending} onClick={send}>
              {sending ? 'Transmitting…' : 'Transmit telemetry'}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
