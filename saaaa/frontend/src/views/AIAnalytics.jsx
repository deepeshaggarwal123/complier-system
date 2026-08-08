import { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Badge, Button, Card, CardHead, EmptyState, Meter, Stat } from '../components/ui';
import { aiCompliance } from '../lib/scoring';
import { formatRelative, initials } from '../lib/format';
import { api } from '../lib/api';
import { useToast } from '../hooks/useToast';

const SOURCES = ['Google', 'Zomato', 'Swiggy'];
const RISK_TONE = { LOW: 'ok', MEDIUM: 'warn', HIGH: 'bad' };

const SAMPLES = [
  { label: 'Positive', text: 'Absolutely delicious and the kitchen looked spotless. Fresh ingredients, friendly staff.' },
  { label: 'Hygiene risk', text: 'Saw a cockroach near the salad counter. The place smells and looks unhygienic.' },
  { label: 'Illness report', text: 'Got food poisoning after eating here, had a terrible stomach ache all night.' },
];

const sentimentTone = (s) => (s === 'Positive' ? 'ok' : s === 'Negative' ? 'bad' : undefined);
const riskTone = (r) => (r > 60 ? 'bad' : r > 30 ? 'warn' : 'ok');

export default function AIAnalytics({ data, refresh, venueId }) {
  const toast = useToast();
  const [author, setAuthor] = useState('');
  const [text, setText] = useState('');
  const [source, setSource] = useState('Google');
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [filter, setFilter] = useState('all');

  const stats = useMemo(() => {
    const reviews = data.reviews;
    const genuine = reviews.filter((r) => !r.is_fake);
    const avgRisk = genuine.length
      ? genuine.reduce((a, r) => a + (r.risk_score ?? 0), 0) / genuine.length
      : 0;
    return {
      total: reviews.length,
      fake: reviews.filter((r) => r.is_fake).length,
      negative: reviews.filter((r) => r.sentiment === 'Negative').length,
      avgRisk,
      aiScore: aiCompliance(reviews),
    };
  }, [data.reviews]);

  const visible = useMemo(() => {
    if (filter === 'flagged') return data.reviews.filter((r) => r.is_fake);
    if (filter === 'risk') return data.reviews.filter((r) => (r.risk_score ?? 0) > 30);
    return data.reviews;
  }, [data.reviews, filter]);

  const submit = async () => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const res = await api.submitReview({ author, text, source }, venueId);
      setLastResult(res.details || null);
      setText('');
      setAuthor('');
      toast('Review analysed by the NLP engine');
      await refresh();
    } catch (err) {
      toast(`Submission failed: ${err.message}`, 'error');
    }
    setBusy(false);
  };

  return (
    <div className="stack">
      {/* ── Engine metrics ── */}
      <div className="grid grid-stats">
        <Stat
          icon="target"
          label="Predicted risk level"
          value={data.riskLevel}
          tone={RISK_TONE[data.riskLevel]}
          sub="multi-vector"
        />
        <Stat
          icon="microbe"
          label="Spoilage probability"
          value={`${data.spoilage.toFixed(1)}%`}
          tone={data.spoilage <= 30 ? 'ok' : data.spoilage <= 60 ? 'warn' : 'bad'}
          sub="growth kinetics"
        >
          <Meter
            value={data.spoilage}
            tone={data.spoilage <= 30 ? 'ok' : data.spoilage <= 60 ? 'warn' : 'bad'}
          />
        </Stat>
        <Stat
          icon="bot"
          label="Bot-filtered reviews"
          value={stats.fake}
          tone={stats.fake ? 'bad' : 'ok'}
          sub={`of ${stats.total} total`}
        />
        <Stat
          icon="brain"
          label="AI pillar score"
          value={stats.aiScore.toFixed(0)}
          tone={stats.aiScore >= 80 ? 'ok' : stats.aiScore >= 50 ? 'warn' : 'bad'}
          sub="15% of trust score"
        >
          <Meter
            value={stats.aiScore}
            tone={stats.aiScore >= 80 ? 'ok' : stats.aiScore >= 50 ? 'warn' : 'bad'}
          />
        </Stat>
      </div>

      <div className="grid grid-split">
        {/* ── Review stream ── */}
        <Card>
          <CardHead icon="message" title="NLP review stream" desc="Sentiment, keyword risk and bot flags per review">
            <div className="row" style={{ gap: 5 }}>
              {[
                { id: 'all', label: `All ${stats.total}` },
                { id: 'risk', label: 'Risky' },
                { id: 'flagged', label: `Bots ${stats.fake}` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`badge${filter === f.id ? ' brand' : ''}`}
                  style={{ cursor: 'pointer', textTransform: 'none', letterSpacing: 0.2 }}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </CardHead>

          <div className="card-body">
            {visible.length === 0 ? (
              <EmptyState
                icon="message"
                title={filter === 'all' ? 'No reviews yet' : 'Nothing matches this filter'}
                hint={filter === 'all' ? 'Inject one from the scraper simulator.' : 'Try the “All” filter.'}
              />
            ) : (
              <div className="scroll-y" style={{ maxHeight: 620, paddingRight: 6 }}>
                {visible.map((r) => {
                  const risk = r.risk_score ?? 0;
                  return (
                    <div key={r.id} className={`review${r.is_fake ? ' fake' : ''}`}>
                      <div className="row-between wrap">
                        <div className="row" style={{ gap: 9 }}>
                          <span className="avatar">{initials(r.author)}</span>
                          <div>
                            <div className="t-sm" style={{ fontWeight: 600 }}>
                              {r.author || 'Anonymous'}
                            </div>
                            <div className="t-xs faint mono">{formatRelative(r.timestamp)}</div>
                          </div>
                        </div>
                        <div className="row" style={{ gap: 6 }}>
                          {r.is_fake && (
                            <Badge tone="bad" icon="bot">
                              Bot
                            </Badge>
                          )}
                          <Badge>{r.source || 'Web'}</Badge>
                        </div>
                      </div>

                      <p className="review-text">{r.text}</p>

                      <div className="review-foot">
                        <Badge tone={sentimentTone(r.sentiment)}>{r.sentiment || 'Neutral'}</Badge>

                        <div className="row" style={{ gap: 8, marginLeft: 'auto', minWidth: 150 }}>
                          <span className="t-xs faint">Risk</span>
                          <div style={{ flex: 1, minWidth: 60 }}>
                            <Meter value={risk} tone={riskTone(risk)} />
                          </div>
                          <span
                            className="mono t-xs"
                            style={{ fontWeight: 700, color: `var(--${riskTone(risk)})` }}
                          >
                            {risk.toFixed(0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        {/* ── Scraper simulator ── */}
        <div className="stack">
          <Card>
            <CardHead icon="brain" title="Sentiment scraper" desc="Inject a review to run the NLP pipeline" />

            <div className="card-body">
              <div className="field">
                <label className="field-label" htmlFor="rv-author">
                  <span>Reviewer</span>
                </label>
                <input
                  id="rv-author"
                  className="input"
                  placeholder="Anonymous"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="rv-text">
                  <span>Review text</span>
                  <span className="mono t-xs faint">{text.length}</span>
                </label>
                <textarea
                  id="rv-text"
                  className="textarea"
                  placeholder="What did the diner say?"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <div className="row wrap" style={{ gap: 6, marginTop: 2 }}>
                  {SAMPLES.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      className="badge"
                      style={{ cursor: 'pointer', textTransform: 'none', letterSpacing: 0.2 }}
                      onClick={() => setText(s.text)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="rv-source">
                  <span>Source platform</span>
                </label>
                <select
                  id="rv-source"
                  className="select"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                >
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                variant="brand"
                className="btn-block"
                icon="send"
                loading={busy}
                disabled={!text.trim()}
                onClick={submit}
              >
                {busy ? 'Analysing…' : 'Submit & analyse'}
              </Button>

              {lastResult && (
                <div
                  style={{
                    marginTop: 16,
                    padding: 14,
                    borderRadius: 'var(--r-sm)',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="eyebrow" style={{ marginBottom: 10 }}>
                    Engine output
                  </div>
                  <div className="row wrap" style={{ gap: 7 }}>
                    <Badge tone={sentimentTone(lastResult.sentiment)}>
                      {lastResult.sentiment || 'Neutral'}
                    </Badge>
                    <Badge tone={riskTone(lastResult.risk_score ?? 0)}>
                      Risk {(lastResult.risk_score ?? 0).toFixed(0)}
                    </Badge>
                    {lastResult.is_fake && (
                      <Badge tone="bad" icon="bot">
                        Flagged as bot
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHead icon="trending" title="Corpus summary" />
            <div className="card-body">
              <div className="kv">
                <span className="muted">Reviews analysed</span>
                <span className="mono">{stats.total}</span>
              </div>
              <div className="kv">
                <span className="muted">Negative sentiment</span>
                <span className="mono" style={{ color: stats.negative ? 'var(--warn-text)' : undefined }}>
                  {stats.negative}
                </span>
              </div>
              <div className="kv">
                <span className="muted">Average keyword risk</span>
                <span className="mono" style={{ color: `var(--${riskTone(stats.avgRisk)})` }}>
                  {stats.avgRisk.toFixed(1)}
                </span>
              </div>
              <div className="kv">
                <span className="muted">Excluded as bot traffic</span>
                <span className="mono" style={{ color: stats.fake ? 'var(--bad-text)' : undefined }}>
                  {stats.fake}
                </span>
              </div>

              <div
                className="row"
                style={{
                  gap: 9,
                  marginTop: 16,
                  padding: 12,
                  borderRadius: 'var(--r-sm)',
                  background: 'var(--info-soft)',
                  border: '1px solid var(--info-line)',
                  alignItems: 'flex-start',
                }}
              >
                <Icon name="bot" size={15} style={{ color: 'var(--info)', flexShrink: 0, marginTop: 1 }} />
                <span className="t-xs" style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Bot detection groups reviews into 10-minute windows. Five or more with duplicate
                  text — or eight from any source — are excluded from the trust score, so competitor
                  review-bombing cannot sink a venue.
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
