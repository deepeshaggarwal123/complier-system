import { useState } from 'react';
import Icon from '../components/Icon';
import { Badge, Button, Card, CardHead, CheckRow, Meter, Slider, Switch } from '../components/ui';
import { labCompliance, toneForScore } from '../lib/scoring';
import { formatRelative } from '../lib/format';
import { api } from '../lib/api';
import { useToast } from '../hooks/useToast';

const CHECKLIST = [
  { key: 'pest_control', label: 'Pest control measures', hint: 'Traps serviced, no droppings or nesting' },
  { key: 'hygiene_training', label: 'Staff hygiene training', hint: 'FoSTaC certificates current for all handlers' },
  { key: 'waste_management', label: 'Waste management protocol', hint: 'Segregated bins, lids fitted, daily disposal' },
  { key: 'cross_contamination_prevention', label: 'Cross-contamination prevention', hint: 'Colour-coded boards, raw/cooked separation' },
];

export default function AuditorPanel({ data, refresh, venueId }) {
  const toast = useToast();

  const [score, setScore] = useState(Math.round(data.audit.score ?? 75));
  const [checklist, setChecklist] = useState(() =>
    Object.fromEntries(CHECKLIST.map((c) => [c.key, true]))
  );
  const [auditBusy, setAuditBusy] = useState(false);

  const [tpm, setTpm] = useState(Math.round(data.lab.tpm ?? 12));
  const [ecoli, setEcoli] = useState(false);
  const [labBusy, setLabBusy] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const passedChecks = Object.values(checklist).filter(Boolean).length;
  const scoreTone = toneForScore(score);
  const labScore = labCompliance({ tpm, ecoli });
  const labTone = toneForScore(labScore);

  const submitAudit = async () => {
    setAuditBusy(true);
    try {
      const res = await api.submitAudit({ score, checklist }, venueId);
      toast(`Audit logged — trust score now ${res.trust_score?.toFixed?.(1) ?? '—'} (${res.status})`);
      await refresh();
    } catch (err) {
      toast(`Audit submission failed: ${err.message}`, 'error');
    }
    setAuditBusy(false);
  };

  const submitLab = async () => {
    setLabBusy(true);
    try {
      const res = await api.submitLab({ tpm, ecoli }, venueId);
      toast(`Lab report filed — trust score now ${res.trust_score?.toFixed?.(1) ?? '—'} (${res.status})`);
      await refresh();
    } catch (err) {
      toast(`Lab submission failed: ${err.message}`, 'error');
    }
    setLabBusy(false);
  };

  const doReset = async () => {
    setResetBusy(true);
    try {
      await api.reset();
      toast('Database reset to baseline seed values', 'info');
      setConfirmReset(false);
      await refresh();
    } catch (err) {
      toast(`Reset failed: ${err.message}`, 'error');
    }
    setResetBusy(false);
  };

  return (
    <div className="stack">
      {/* Current state strip */}
      <Card className="pad">
        <div className="row wrap" style={{ gap: 26 }}>
          <div>
            <div className="eyebrow" style={{ marginBottom: 5 }}>
              Venue under audit
            </div>
            <div className="row" style={{ gap: 9 }}>
              <Icon name="shield" size={15} style={{ color: 'var(--brand)' }} />
              <span style={{ fontWeight: 650, fontSize: 14 }}>{data.name}</span>
            </div>
          </div>

          <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: 26 }}>
            <div className="eyebrow" style={{ marginBottom: 5 }}>
              Last audit on file
            </div>
            <span className="mono t-md">
              {data.audit.score != null ? `${data.audit.score.toFixed(0)} / 100` : 'none'}
            </span>
          </div>

          <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: 26 }}>
            <div className="eyebrow" style={{ marginBottom: 5 }}>
              Last lab report
            </div>
            <span className="row" style={{ gap: 8 }}>
              <span className="mono t-md">
                {data.lab.hasReport ? `${data.lab.tpm?.toFixed(1)}% TPM` : 'none'}
              </span>
              {data.lab.hasReport && (
                <Badge tone={data.lab.ecoli ? 'bad' : 'ok'}>
                  {data.lab.ecoli ? 'E. coli +' : 'E. coli −'}
                </Badge>
              )}
            </span>
          </div>

          <div style={{ marginLeft: 'auto' }} className="row">
            <Badge tone={data.status === 'GREEN' ? 'ok' : data.status === 'YELLOW' ? 'warn' : 'bad'} size="lg">
              {data.trustScore.toFixed(1)} · {data.status}
            </Badge>
          </div>
        </div>
      </Card>

      <div className="grid grid-auto-lg">
        {/* ── Physical audit ── */}
        <Card>
          <CardHead icon="clipboard" title="Surprise physical audit" desc="FSSAI-aligned unannounced inspection — 35% weight">
            <Badge tone={scoreTone}>{score}/100</Badge>
          </CardHead>

          <div className="card-body">
            <Slider
              label="Inspection score"
              value={score}
              min={0}
              max={100}
              unit=""
              tone={scoreTone}
              onChange={(v) => setScore(Math.round(v))}
              hint={score >= 80 ? 'compliant' : score >= 50 ? 'needs work' : 'failing'}
            />

            <div className="field">
              <div className="field-label">
                <span>Compliance checklist</span>
                <span className="mono t-xs faint">
                  {passedChecks}/{CHECKLIST.length} passed
                </span>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                {CHECKLIST.map((item) => (
                  <CheckRow
                    key={item.key}
                    label={item.label}
                    hint={item.hint}
                    checked={checklist[item.key]}
                    onChange={(v) => setChecklist((c) => ({ ...c, [item.key]: v }))}
                  />
                ))}
              </div>
            </div>

            <Button variant="brand" className="btn-block" icon="clipboard" loading={auditBusy} onClick={submitAudit}>
              {auditBusy ? 'Filing report…' : 'File audit report'}
            </Button>
          </div>
        </Card>

        {/* ── Lab analysis ── */}
        <Card>
          <CardHead icon="flask" title="NABL lab analysis" desc="Oil degradation and microbial screening — 30% weight">
            <Badge tone={labTone}>{labScore} pts</Badge>
          </CardHead>

          <div className="card-body">
            <Slider
              label="Total Polar Matter (oil)"
              value={tpm}
              min={0}
              max={60}
              unit="%"
              tone={tpm >= 25 ? 'bad' : tpm >= 20 ? 'warn' : 'ok'}
              onChange={(v) => setTpm(Math.round(v))}
              hint={tpm >= 25 ? 'discard immediately' : tpm >= 15 ? 'degrading' : 'fresh'}
            />

            <div className="field">
              <div className="field-label">
                <span>Microbial screening</span>
              </div>
              <div
                className="row-between"
                style={{
                  padding: '14px 15px',
                  borderRadius: 'var(--r-sm)',
                  background: ecoli ? 'var(--bad-soft)' : 'var(--ok-soft)',
                  border: `1px solid ${ecoli ? 'var(--bad-line)' : 'var(--ok-line)'}`,
                  transition: 'all 240ms',
                }}
              >
                <div className="row" style={{ gap: 11 }}>
                  <Icon
                    name="microbe"
                    size={19}
                    style={{ color: ecoli ? 'var(--bad)' : 'var(--ok)', flexShrink: 0 }}
                  />
                  <div>
                    <div className="t-sm" style={{ fontWeight: 600 }}>
                      E. coli detected
                    </div>
                    <div className="t-xs faint">
                      {ecoli ? 'Positive — instant RED override' : 'Negative — sample clear'}
                    </div>
                  </div>
                </div>
                <Switch checked={ecoli} onChange={setEcoli} label="E. coli detected" />
              </div>
            </div>

            <div className="field">
              <div className="field-label">
                <span>Resulting lab compliance</span>
                <span className="mono t-xs" style={{ color: `var(--${labTone})` }}>
                  {labScore} / 100
                </span>
              </div>
              <Meter value={labScore} tone={labTone} thick />
              <div className="range-scale" style={{ marginTop: 6 }}>
                <span>&lt;15% → 100</span>
                <span>&lt;20% → 70</span>
                <span>&lt;25% → 40</span>
                <span>≥25% → 0</span>
              </div>
            </div>

            <Button variant="brand" className="btn-block" icon="flask" loading={labBusy} onClick={submitLab}>
              {labBusy ? 'Uploading…' : 'Upload lab results'}
            </Button>
          </div>
        </Card>

        {/* ── Reset ── */}
        <Card className="danger-zone">
          <CardHead icon="database" title="Database maintenance" desc="Restore the demo dataset">
            <Badge tone="warn">Destructive</Badge>
          </CardHead>

          <div className="card-body">
            <p className="t-sm muted" style={{ lineHeight: 1.65, marginBottom: 16 }}>
              Wipes every sensor reading, audit, lab report, review and alert, then re-seeds the
              baseline record for <strong style={{ color: 'var(--text)' }}>Sapphire Grill &amp; Kitchen</strong>.
              Useful before a demo run.
            </p>

            <div className="kv">
              <span className="muted">Sensor readings</span>
              <span className="mono">{data.history.length}</span>
            </div>
            <div className="kv">
              <span className="muted">Reviews</span>
              <span className="mono">{data.reviews.length}</span>
            </div>
            <div className="kv">
              <span className="muted">Alerts</span>
              <span className="mono">{data.alerts.length}</span>
            </div>

            <div style={{ marginTop: 18 }}>
              {!confirmReset ? (
                <Button variant="warn" className="btn-block" icon="refresh" onClick={() => setConfirmReset(true)}>
                  Reset to baseline
                </Button>
              ) : (
                <div className="row" style={{ gap: 9 }}>
                  <Button variant="bad" icon="check" loading={resetBusy} onClick={doReset} style={{ flex: 1 }}>
                    {resetBusy ? 'Resetting…' : 'Yes, wipe it'}
                  </Button>
                  <Button variant="outline" icon="x" onClick={() => setConfirmReset(false)} style={{ flex: 1 }}>
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Recent alert context for the auditor */}
      {data.criticalAlerts.length > 0 && (
        <Card className="pad">
          <div className="row" style={{ marginBottom: 12, color: 'var(--bad-text)' }}>
            <Icon name="alert" size={15} />
            <span className="t-sm" style={{ fontWeight: 650 }}>
              Open critical findings to verify on site
            </span>
          </div>
          {data.criticalAlerts.slice(0, 4).map((a) => (
            <div key={a.id} className="kv">
              <span className="muted" style={{ minWidth: 0 }}>
                {a.message.replace(/^CRITICAL:\s*/i, '')}
              </span>
              <span className="mono faint t-xs" style={{ whiteSpace: 'nowrap' }}>
                {formatRelative(a.timestamp)}
              </span>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
