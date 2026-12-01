import { useState, useRef } from 'react'
import { scanWebsite } from '../api'
import { Icons } from './icons'
import { PageHeader, SectionCard, RiskScore, RiskBar, VerdictBadge } from './ui'
import { useToast } from '../toast'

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
  const { toast } = useToast()
  const inputRef = useRef(null)

  const handleAnalyze = async () => {
    if (!url.trim()) {
      setError('Please enter a website URL')
      toast('Enter a website URL before analyzing', 'error')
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
      const verdictText = res?.verdict ? `Analysis complete: ${res.verdict.charAt(0).toUpperCase() + res.verdict.slice(1)}` : 'Analysis complete'
      toast(verdictText, res?.verdict === 'malicious' ? 'info' : 'success')
    } catch (e) {
      clearInterval(stepInt)
      setError(e.message || 'Analysis failed')
      toast('Analysis failed — see details below', 'error')
    } finally {
      setTimeout(() => {
        setLoading(false)
        setCurrentStep(-1)
      }, 900)
    }
  }

  const handleNewScan = () => {
    setUrl('')
    setError(null)
    setResult(null)
    setCurrentStep(-1)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const r = result
  const riskScore = r ? 100 - (r.security_score || 0) : 0
  const verdict = r?.verdict || (riskScore >= 60 ? 'malicious' : riskScore >= 25 ? 'suspicious' : 'safe')
  const progress = Math.round(((currentStep + 1) / (DETAILS_STEPS.length - 1)) * 100)

  return (
    <div className="space-y-6 p-6 animate-fade-up lg:p-8">
      <PageHeader
        eyebrow="Website Assurance"
        title="Website Analyzer"
        description="Check SSL validity, security headers, domain reputation and AI risk signals for any website."
        icon={Icons.globe}
        actions={
          <button type="button" onClick={handleNewScan} disabled={loading} className="btn-ghost">
            <Icons.refresh className="h-4 w-4" /> New scan
          </button>
        }
      />

      <section className="card p-5 sm:p-6" aria-label="Website analysis input">
        <label className="label" htmlFor="website-url">Website URL</label>
        <input
          ref={inputRef}
          id="website-url"
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
          placeholder="https://example.com"
          className="input text-base"
          dir="ltr"
          autoComplete="off"
          spellCheck={false}
        />
        <p className="mt-2 text-xs text-slate-400">Enter a full URL including http:// or https:// to check its certificate, headers and reputation.</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={handleAnalyze} disabled={loading} className="btn-primary sm:min-w-[200px] sm:flex-none">
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-strong/25 border-t-strong" />
                Analyzing…
              </>
            ) : (
              <><Icons.globe className="h-4 w-4" /> Analyze Website</>
            )}
          </button>
          <button type="button" onClick={() => setUrl('')} disabled={loading} className="btn-ghost">Clear</button>
        </div>
        {error && (
          <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-malicious/40 bg-malicious/15 px-4 py-3 text-sm text-malicious">
            <Icons.warn className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1">{error}</span>
          </div>
        )}
      </section>

      {currentStep >= 0 && currentStep < DETAILS_STEPS.length - 1 && (
        <section className="card p-5 sm:p-6" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-strong">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand/25 border-t-brand" />
              Running security analysis
            </p>
            <span className="font-mono text-xs text-slate-400">{progress}%</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-line/25">
            <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            {DETAILS_STEPS.slice(0, -1).map((step, i) => {
              const state = i < currentStep ? 'done' : i === currentStep ? 'active' : 'pending'
              return (
                <div
                  key={step.id}
                  className={`flex min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 ${
                    state === 'active' ? 'border-brand/40 bg-brand/10' : 'border-line/60 bg-panel-alt/40'
                  }`}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    state === 'done' ? 'bg-safe/15 text-safe' :
                    state === 'active' ? 'bg-brand/20 text-brand' : 'bg-panel text-slate-500'
                  }`}>
                    {state === 'done' ? <Icons.check className="h-3 w-3" /> :
                     state === 'active' ? <span className="h-2 w-2 animate-pulse rounded-full bg-brand" /> : '•'}
                  </span>
                  <span className={`min-w-0 truncate text-sm ${state === 'pending' ? 'text-slate-500' : 'text-slate-200'}`}>
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {r && (
        <div className="animate-fade-up space-y-5">
          <div className={`card card-hover overflow-hidden border-l-4 ${
            verdict === 'malicious' ? 'border-l-malicious' : verdict === 'suspicious' ? 'border-l-suspicious' : 'border-l-safe'
          }`}>
            <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1">
                <div className="mb-2.5 flex flex-wrap items-center gap-3">
                  <VerdictBadge verdict={verdict} size="lg" />
                  <span className={`text-sm font-medium ${getColor(riskScore)}`}>
                    {verdict === 'malicious' ? 'Security risk detected' : verdict === 'suspicious' ? 'Improvements recommended' : 'Website appears secure'}
                  </span>
                </div>
                <p className="break-words text-lg font-bold tracking-tight text-strong" title={r.domain || url}>
                  {r.domain || url}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                <RiskScore value={riskScore} size={96} />
                <div className="min-w-[140px] space-y-2 text-sm">
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-400">Security</span>
                      <span className="font-semibold text-strong">{r.security_score ?? 0}/100</span>
                    </div>
                    <RiskBar value={100 - (r.security_score || 0)} />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-400">Reputation</span>
                      <span className="font-semibold text-strong">{r.reputation_score ?? 0}/100</span>
                    </div>
                    <RiskBar value={100 - (r.reputation_score || 0)} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Security Score', value: `${r.security_score ?? 0}/100`, cls: getColor(100 - (r.security_score || 0)), icon: Icons.shieldCheck },
              { label: 'Reputation', value: `${r.reputation_score ?? 0}/100`, cls: getColor(100 - (r.reputation_score || 0)), icon: Icons.globe },
              { label: 'SSL', value: r.ssl?.valid ? 'Valid' : 'Invalid', cls: r.ssl?.valid ? 'text-safe' : 'text-malicious', icon: Icons.lockCheck },
              { label: 'Domain', value: r.domain || 'N/A', cls: 'text-slate-200', icon: Icons.server, small: true }
            ].map((s) => (
              <div key={s.label} className="card card-hover min-w-0 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{s.label}</p>
                  <s.icon className={`h-4 w-4 shrink-0 ${s.cls}`} />
                </div>
                <p className={`mt-2 font-bold ${s.small ? 'truncate text-sm' : 'text-xl'} ${s.cls}`} title={s.value}>
                  {s.value}
                </p>
              </div>
            ))}
          </div>

          {r.ssl && (
            <SectionCard title="SSL / TLS Details" icon={Icons.lock} subtitle="Certificate validation">
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <div className="min-w-0"><span className="text-slate-400">Status: </span><span className={r.ssl.valid ? 'text-safe' : 'text-malicious'}>{r.ssl.valid ? 'Valid' : 'Invalid'}</span></div>
                <div className="min-w-0 break-words"><span className="text-slate-400">Issuer: </span><span className="text-slate-200">{r.ssl.issuer || 'N/A'}</span></div>
                <div className="min-w-0 break-words"><span className="text-slate-400">Expires: </span><span className="text-slate-200">{r.ssl.expires || 'N/A'}</span></div>
                {r.ssl.days_until_expiry !== undefined && (
                  <div className="min-w-0"><span className="text-slate-400">Days Left: </span><span className={r.ssl.days_until_expiry < 30 ? 'text-suspicious' : 'text-safe'}>{r.ssl.days_until_expiry}</span></div>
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
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="text-slate-400">{b.label}</span>
                    <span className={`font-semibold ${b.cls}`}>{b.value}/100</span>
                  </div>
                  <RiskBar value={b.value} height="h-2" />
                </div>
              ))}
            </div>
          </SectionCard>

          {r.insight && (
            <SectionCard title="AI Analysis" icon={Icons.spark} subtitle="Safe Link Sentinel AI Copilot">
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-slate-200">{r.insight}</p>
                {r.recommendation && (
                  <div>
                    <p className="label">Recommendation</p>
                    <p className="text-sm text-slate-200">{r.recommendation}</p>
                  </div>
                )}
                {r.trust_signals && r.trust_signals.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {r.trust_signals.map((s, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 rounded-full border border-safe/40 bg-safe/10 px-3 py-1 text-xs font-medium text-safe">
                        <Icons.lock className="h-3 w-3" /> {s}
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
                  <li key={i} className="flex items-start gap-3 rounded-xl border border-line/60 bg-panel-alt/40 p-3 text-sm">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-suspicious/15 text-suspicious">
                      <Icons.warn className="h-3 w-3" />
                    </span>
                    <span className="min-w-0 break-words text-slate-300">{h}</span>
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
                <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-line/60 bg-panel-alt/40 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <engine.icon className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="min-w-0 truncate text-sm text-slate-200">{engine.name}</span>
                  </div>
                  <VerdictBadge verdict={engine.status} />
                </div>
              ))}
            </div>
          </SectionCard>

          {r.report_url && (
            <div className="flex justify-end">
              <a href={r.report_url} className="btn-primary">
                <Icons.download className="h-4 w-4" /> Download Full Report
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
