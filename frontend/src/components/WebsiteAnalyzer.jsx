import { useState } from 'react'
import { scanWebsite } from '../api'
import { Icons } from './icons'
import { VerdictBadge, RiskScore, RiskBar, SectionCard } from './ui'

const DETAILS_STEPS = [
  { id: 'ssl', label: 'Checking SSL certificate' },
  { id: 'headers', label: 'Analyzing security headers' },
  { id: 'reputation', label: 'Checking domain reputation' },
  { id: 'done', label: 'Analysis complete' }
]

function getColor(value) {
  if (value >= 60) return 'text-malicious'
  if (value >= 25) return 'text-suspicious'
  return 'text-safe'
}

export default function WebsiteAnalyzer() {
  const [url, setUrl] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [currentStep, setCurrentStep] = useState(-1)

  const handleAnalyze = async () => {
    if (!url.trim()) {
      setError('Please enter a website URL')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setCurrentStep(0)

    const stepInt = setInterval(() => {
      setCurrentStep((prev) => (prev < DETAILS_STEPS.length - 1 ? prev + 1 : prev))
    }, 700)

    try {
      const res = await scanWebsite(url)
      clearInterval(stepInt)
      setCurrentStep(DETAILS_STEPS.length - 1)
      setTimeout(() => setResult(res), 300)
    } catch (e) {
      clearInterval(stepInt)
      setError(e.message || 'Analysis failed')
    } finally {
      setTimeout(() => {
        setLoading(false)
        setCurrentStep(-1)
      }, 900)
    }
  }

  const r = result
  const riskScore = r ? 100 - (r.security_score || 0) : 0
  const verdict = r?.verdict || (riskScore >= 60 ? 'malicious' : riskScore >= 25 ? 'suspicious' : 'safe')

  return (
    <div className="p-6 lg:p-8 space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">Website Analyzer</h2>
        <p className="text-sm text-slate-400 mt-1">
          Scan any website for SSL validity, missing security headers, domain reputation and AI risk analysis.
        </p>
      </div>

      <div className="card p-5 lg:p-6">
        <label className="label" htmlFor="website-url">Website URL</label>
        <input
          id="website-url"
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
          placeholder="https://example.com"
          className="input text-base"
          spellCheck={false}
        />
        <div className="flex flex-col sm:flex-row gap-3 mt-4">
          <button onClick={handleAnalyze} disabled={loading} className="btn-primary flex-1 sm:flex-none sm:min-w-[200px]">
            {loading ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-slate-900/30 border-t-slate-900 animate-spin" />
                Analyzing…
              </>
            ) : (
              <><Icons.globe className="w-4 h-4" /> Analyze Website</>
            )}
          </button>
          <button onClick={() => setUrl('')} disabled={loading} className="btn-ghost">Clear</button>
        </div>
        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-malicious/15 border border-malicious/40 px-4 py-3 text-sm text-malicious">
            <Icons.warn className="w-4 h-4 mt-0.5 shrink-0" />{error}
          </div>
        )}
      </div>

      {currentStep >= 0 && currentStep < DETAILS_STEPS.length - 1 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-4 h-4 rounded-full border-2 border-line border-t-brand animate-spin" />
            <p className="text-sm font-semibold text-white">Running security analysis</p>
          </div>
          <div className="space-y-2">
            {DETAILS_STEPS.slice(0, -1).map((step, i) => {
              const state = i < currentStep ? 'done' : i === currentStep ? 'active' : 'pending'
              return (
                <div key={step.id} className="flex items-center gap-3">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                    state === 'done' ? 'bg-safe/20 text-safe' : state === 'active' ? 'bg-brand/20 text-brand' : 'bg-panel-alt text-slate-600'
                  }`}>
                    {state === 'done' ? '✓' : state === 'active' ? <span className="w-2 h-2 rounded-full bg-brand animate-pulse" /> : '•'}
                  </span>
                  <span className={`text-sm ${state === 'pending' ? 'text-slate-600' : 'text-slate-200'}`}>{step.label}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {r && (
        <div className="space-y-5" style={{ animation: 'fade-up 0.35s ease-out both' }}>
          <div className={`card overflow-hidden border-l-4 ${
            verdict === 'malicious' ? 'border-l-malicious' : verdict === 'suspicious' ? 'border-l-suspicious' : 'border-l-safe'
          }`}>
            <div className="p-6 flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <VerdictBadge verdict={verdict} size="lg" />
                  <span className={`text-sm font-medium ${getColor(riskScore)}`}>
                    {verdict === 'malicious' ? 'Security risk detected' : verdict === 'suspicious' ? 'Improvements recommended' : 'Website appears secure'}
                  </span>
                </div>
                <p className="text-lg font-bold text-white tracking-tight break-all">{r.domain || url}</p>
              </div>
              <div className="flex items-center gap-5 shrink-0">
                <RiskScore value={riskScore} size={96} />
                <div className="space-y-2 text-sm min-w-[140px]">
                  <div>
                    <div className="flex justify-between text-xs mb-1"><span className="text-slate-400">Security</span><span className="text-slate-200 font-semibold">{r.security_score ?? 0}/100</span></div>
                    <RiskBar value={100 - (r.security_score || 0)} />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1"><span className="text-slate-400">Reputation</span><span className="text-slate-200 font-semibold">{r.reputation_score ?? 0}/100</span></div>
                    <RiskBar value={100 - (r.reputation_score || 0)} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Security Score', value: `${r.security_score ?? 0}/100`, cls: getColor(100 - (r.security_score || 0)) },
              { label: 'Reputation', value: `${r.reputation_score ?? 0}/100`, cls: getColor(100 - (r.reputation_score || 0)) },
              { label: 'SSL', value: r.ssl?.valid ? 'Valid' : 'Invalid', cls: r.ssl?.valid ? 'text-safe' : 'text-malicious' },
              { label: 'Domain', value: r.domain || 'N/A', cls: 'text-slate-200', small: true }
            ].map((s) => (
              <div key={s.label} className="card p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">{s.label}</p>
                <p className={`font-bold ${s.small ? 'text-sm truncate' : 'text-xl'} ${s.cls}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {r.ssl && (
            <SectionCard title="SSL / TLS Details" icon={Icons.lock} subtitle="Certificate validation">
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div><span className="text-slate-400">Status: </span><span className={r.ssl.valid ? 'text-safe' : 'text-malicious'}>{r.ssl.valid ? 'Valid' : 'Invalid'}</span></div>
                <div><span className="text-slate-400">Issuer: </span><span className="text-slate-200">{r.ssl.issuer || 'N/A'}</span></div>
                <div><span className="text-slate-400">Expires: </span><span className="text-slate-200">{r.ssl.expires || 'N/A'}</span></div>
                {r.ssl.days_until_expiry !== undefined && (
                  <div><span className="text-slate-400">Days Left: </span><span className={r.ssl.days_until_expiry < 30 ? 'text-suspicious' : 'text-safe'}>{r.ssl.days_until_expiry}</span></div>
                )}
              </div>
            </SectionCard>
          )}

          <SectionCard title="Risk Breakdown" icon={Icons.pulse} subtitle="Component-level scores">
            <div className="space-y-5">
              {[
                { label: 'SSL Risk', value: r.ssl?.valid ? 0 : 100, cls: r.ssl?.valid ? 'text-safe' : 'text-malicious' },
                { label: 'Header Risk', value: r.header_findings?.length > 0 ? Math.min(100, r.header_findings.length * 25) : 0, cls: r.header_findings?.length > 0 ? 'text-suspicious' : 'text-safe' },
                { label: 'Reputation Risk', value: 100 - (r.reputation_score || 100), cls: getColor(100 - (r.reputation_score || 100)) }
              ].map((b) => (
                <div key={b.label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-slate-400">{b.label}</span>
                    <span className={`font-semibold ${b.cls}`}>{b.value}/100</span>
                  </div>
                  <RiskBar value={b.value} />
                </div>
              ))}
            </div>
          </SectionCard>

          {r.insight && (
            <SectionCard title="AI Analysis" icon={Icons.spark} subtitle="Safe Link Sentinel AI Copilot">
              <div className="space-y-4">
                <p className="text-slate-200 text-sm leading-relaxed">{r.insight}</p>
                {r.recommendation && (
                  <div>
                    <p className="label">Recommendation</p>
                    <p className="text-slate-200 text-sm">{r.recommendation}</p>
                  </div>
                )}
                {r.trust_signals && r.trust_signals.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {r.trust_signals.map((s, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 bg-safe/10 border border-safe/40 text-safe text-xs px-3 py-1 rounded-full font-medium">
                        <Icons.lock className="w-3 h-3" /> {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </SectionCard>
          )}

          {r.header_findings && r.header_findings.length > 0 && (
            <SectionCard title="Missing Security Headers" icon={Icons.alert} subtitle="Hardening recommendations">
              <ul className="space-y-2">
                {r.header_findings.map((h, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm bg-base rounded-lg border border-line p-3">
                    <span className="w-5 h-5 mt-0.5 rounded-md bg-suspicious/15 text-suspicious flex items-center justify-center shrink-0">
                      <Icons.warn className="w-3 h-3" />
                    </span>
                    <span className="text-slate-300">{h}</span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          <SectionCard title="Multi-Engine Scan" icon={Icons.database} subtitle="Independent verification">
            <div className="space-y-2">
              {[
                { name: 'SSL / TLS Validation', status: r.ssl?.valid ? 'safe' : 'malicious', icon: Icons.lock },
                { name: 'Security Headers Check', status: r.header_findings?.length > 0 ? 'suspicious' : 'safe', icon: Icons.shieldCheck },
                { name: 'Domain Reputation', status: (r.reputation_score || 0) >= 60 ? 'safe' : (r.reputation_score || 0) >= 30 ? 'suspicious' : 'malicious', icon: Icons.globe }
              ].map((engine, i) => (
                <div key={i} className="flex items-center justify-between bg-base rounded-lg px-4 py-3 border border-line">
                  <div className="flex items-center gap-3">
                    <engine.icon /><span className="text-sm text-slate-200">{engine.name}</span>
                  </div>
                  <VerdictBadge verdict={engine.status} />
                </div>
              ))}
            </div>
          </SectionCard>

          {r.report_url && (
            <div className="flex justify-end">
              <a href={r.report_url} className="btn-primary">
                <Icons.download className="w-4 h-4" /> Download Full Report
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
