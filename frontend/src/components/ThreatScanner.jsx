import { useState, useRef } from 'react'
import { scanUrl, scanMessage, uploadQRImage } from '../api'
import { Icons, ScannerMark } from './icons'
import { VerdictBadge, RiskScore, RiskBar, SectionCard } from './ui'

const SCAN_STEPS = [
  { id: 'collect', label: 'Collecting target data' },
  { id: 'dns', label: 'Resolving domain & IP' },
  { id: 'ssl', label: 'Validating SSL certificate' },
  { id: 'rules', label: 'Running rule-based engine' },
  { id: 'ml', label: 'AI / ML classification' },
  { id: 'done', label: 'Scan complete' }
]

function getColor(value) {
  if (value >= 60) return 'text-malicious'
  if (value >= 25) return 'text-suspicious'
  return 'text-safe'
}

function getBarColor(value) {
  if (value >= 60) return 'bg-malicious'
  if (value >= 25) return 'bg-suspicious'
  return 'bg-safe'
}

const MODES = [
  { id: 'url', label: 'URL Scan', icon: Icons.link },
  { id: 'message', label: 'Message / Email', icon: Icons.scan },
  { id: 'qr', label: 'QR Code', icon: Icons.qr }
]

const MODE_LABEL = { url: 'URL Scan', message: 'Message / Email', qr: 'QR Code' }

export default function ThreatScanner() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState('url')
  const [scanMode, setScanMode] = useState('url')
  const [qrFile, setQrFile] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [currentStep, setCurrentStep] = useState(-1)
  const fileRef = useRef(null)
  const stepRef = useRef(null)

  const runScan = async (apiCall) => {
    setLoading(true)
    setError(null)
    setResult(null)
    setCurrentStep(0)

    const advanceStep = () => {
      setCurrentStep((prev) => (prev < SCAN_STEPS.length - 1 ? prev + 1 : prev))
    }
    const stepInt = setInterval(advanceStep, 750)
    stepRef.current = stepInt

    try {
      const res = await apiCall()
      clearInterval(stepInt)
      setCurrentStep(SCAN_STEPS.length - 1)
      setTimeout(() => setResult(res), 350)
    } catch (e) {
      clearInterval(stepInt)
      setError(e.message || 'Scan failed')
    } finally {
      setTimeout(() => {
        setLoading(false)
        setCurrentStep(-1)
      }, 1000)
    }
  }

  const handleScan = () => {
    if (mode === 'qr') {
      if (!qrFile) {
        setError('Please choose a QR code image')
        return
      }
      setScanMode('qr')
      runScan(() => uploadQRImage(qrFile))
      return
    }
    if (!input.trim()) {
      setError('Please enter a URL or message')
      return
    }
    setScanMode(mode)
    if (mode === 'url') runScan(() => scanUrl(input))
    else runScan(() => scanMessage(input))
  }

  const handleClear = () => {
    setInput('')
    setQrFile(null)
    setError(null)
  }

  const switchMode = (id) => {
    setMode(id)
    setInput('')
    setQrFile(null)
    setError(null)
  }

  const r = result

  return (
    <div className="p-6 lg:p-8 space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="shrink-0 rounded-xl bg-brand/10 border border-brand/40 text-brand p-2.5">
          <ScannerMark className="w-9 h-9" />
        </div>
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">Threat Scanner</h2>
          <p className="text-sm text-slate-400 mt-1">
            Real-time URL, message and QR threat analysis powered by Safe Link Sentinel's hybrid detection engine.
          </p>
        </div>
      </div>

      {/* Scan interface */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap gap-1 border-b border-line bg-panel-alt/60 px-4 pt-3" role="tablist" aria-label="Scan type">
          {MODES.map((m) => {
            const active = mode === m.id
            return (
              <button
                key={m.id}
                role="tab"
                aria-selected={active}
                onClick={() => switchMode(m.id)}
                className={`inline-flex items-center gap-2 rounded-t-lg px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                  active
                    ? 'bg-panel text-white border border-b-0 border-line-strong shadow-[inset_0_2px_0_0_#22D3EE]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-panel/40 border border-transparent'
                }`}
              >
                <m.icon className="w-4 h-4" />
                {m.label}
              </button>
            )
          })}
        </div>

        <div className="p-5 lg:p-6">
          {mode === 'url' && (
            <div>
              <label className="label" htmlFor="scan-url">Target URL</label>
              <input
                id="scan-url"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScan()}
                placeholder="https://example.com/login"
                className="input text-[15px] tracking-tight"
                dir="ltr"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              <p className="text-xs text-slate-400 mt-2">
                Paste the full URL to check for phishing, malware and malicious redirects.
              </p>
            </div>
          )}

          {mode === 'message' && (
            <div>
              <label className="label" htmlFor="scan-msg">Message or email content</label>
              <textarea
                id="scan-msg"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste the suspicious email or message text here…"
                className="input min-h-[140px] resize-y leading-relaxed"
                rows={6}
              />
            </div>
          )}

          {mode === 'qr' && (
            <div>
              <label className="label">QR code image</label>
              <div
                onClick={() => fileRef.current?.click()}
                className="relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-line-strong hover:border-brand/60 transition-colors py-10 cursor-pointer text-center bg-base/40"
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/bmp"
                  className="hidden"
                  onChange={(e) => { setQrFile(e.target.files[0] || null); setError(null) }}
                />
                <span className="w-12 h-12 rounded-xl bg-panel-alt border border-line-strong flex items-center justify-center text-brand mb-3">
                  <Icons.qr className="w-6 h-6" />
                </span>
                <p className="text-sm text-slate-200 font-medium">
                  {qrFile ? qrFile.name : 'Click to choose a QR code image'}
                </p>
                <p className="text-xs text-slate-400 mt-1">PNG, JPG, WEBP or BMP</p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 mt-5">
            <button
              onClick={handleScan}
              disabled={loading}
              className="btn-primary flex-1 sm:flex-none sm:min-w-[220px] text-[15px] px-6 py-3"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-slate-900/40 border-t-slate-950 animate-spin" />
                  Scanning…
                </>
              ) : (
                <>
                  <Icons.scan className="w-4 h-4" /> Scan Now
                </>
              )}
            </button>
            {mode !== 'qr' && (
              <button onClick={handleClear} disabled={loading || !input.trim()} className="btn-ghost">
                Clear
              </button>
            )}
            {mode === 'qr' && qrFile && (
              <button onClick={handleClear} disabled={loading} className="btn-ghost">
                Remove file
              </button>
            )}
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-malicious/15 border border-malicious/40 px-4 py-3 text-sm text-malicious">
              <Icons.warn className="w-4 h-4 mt-0.5 shrink-0" />
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Live progress */}
      {currentStep >= 0 && currentStep < SCAN_STEPS.length - 1 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-4 h-4 rounded-full border-2 border-line border-t-brand animate-spin" />
              Running deep analysis
            </p>
            <span className="text-xs text-slate-400 font-mono">{Math.round((currentStep / (SCAN_STEPS.length - 2)) * 100)}%</span>
          </div>
          <div className="space-y-2">
            {SCAN_STEPS.slice(0, -1).map((step, i) => {
              const state = i < currentStep ? 'done' : i === currentStep ? 'active' : 'pending'
              return (
                <div key={step.id} className="flex items-center gap-3">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                    state === 'done' ? 'bg-safe/20 text-safe' :
                    state === 'active' ? 'bg-brand/20 text-brand' : 'bg-panel-alt text-slate-500'
                  }`}>
                    {state === 'done' ? '✓' : state === 'active' ? <span className="w-2 h-2 rounded-full bg-brand animate-pulse" /> : '•'}
                  </span>
                  <span className={`text-sm ${state === 'pending' ? 'text-slate-500' : 'text-slate-200'}`}>
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Results */}
      {r && (
        <div className="space-y-5" style={{ animation: 'fade-up 0.35s ease-out both' }}>

          {/* Verdict banner */}
          <div className={`card overflow-hidden border-l-4 ${
            r.verdict === 'malicious' ? 'border-l-malicious' : r.verdict === 'suspicious' ? 'border-l-suspicious' : 'border-l-safe'
          }`}>
            <div className="p-6 flex flex-col lg:flex-row lg:items-center gap-6">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 mb-3">
                  <VerdictBadge verdict={r.verdict} size="lg" />
                  <span className="badge-neutral">{MODE_LABEL[scanMode] || scanMode}</span>
                </div>
                <p className="text-lg font-bold text-white tracking-tight break-all">{r.target || r.domain || input}</p>
                <p className={`mt-1.5 text-sm font-semibold ${
                  r.verdict === 'malicious' ? 'text-malicious' : r.verdict === 'suspicious' ? 'text-suspicious' : 'text-safe'
                }`}>
                  {r.verdict === 'malicious' ? 'High-risk threat detected' :
                   r.verdict === 'suspicious' ? 'Potential security risk detected' :
                   'No threats detected'}
                </p>
              </div>
              <div className="flex items-center gap-5 shrink-0">
                <RiskScore value={r.risk_score ?? 0} size={100} />
                <div className="space-y-2.5 text-sm min-w-[160px]">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Risk</span>
                      <span className="text-white font-bold">{r.risk_score ?? 0}/100</span>
                    </div>
                    <RiskBar value={r.risk_score ?? 0} />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">Confidence</span>
                      <span className="text-white font-bold">{r.confidence_score ?? 0}%</span>
                    </div>
                    <RiskBar value={r.confidence_score ?? 0} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Key stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Risk Score', value: `${r.risk_score ?? 0}/100`, cls: getColor(r.risk_score) },
              { label: 'Confidence', value: `${r.confidence_score ?? 0}%`, cls: 'text-brand' },
              { label: 'Domain', value: r.domain || 'N/A', cls: 'text-slate-100', small: true },
              { label: 'IP Address', value: r.ip_address || 'N/A', cls: 'text-slate-100', small: true }
            ].map((s) => (
              <div key={s.label} className="card p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">{s.label}</p>
                <p className={`font-bold ${s.small ? 'text-sm truncate' : 'text-xl'} ${s.cls}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Threat details + risk breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SectionCard title="Threat Details" icon={Icons.network} subtitle="Network & connection intelligence">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">IP Address</span>
                  <span className="text-slate-100 font-mono break-all text-right">{r.ip_address || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">Domain</span>
                  <span className="text-slate-100 truncate">{r.domain || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">SSL Status</span>
                  <span className={r.ssl?.valid ? 'text-safe font-semibold' : 'text-malicious font-semibold'}>
                    {r.ssl?.valid ? `Valid${r.ssl.issuer ? ` · ${r.ssl.issuer}` : ''}` : 'Invalid'}
                  </span>
                </div>
                {r.ssl?.expires && (
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-400">SSL Expiry</span>
                    <span className="text-slate-100">{r.ssl.expires}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">Redirect Chain</span>
                  <span className="text-slate-100 text-right max-w-[240px]">
                    {r.redirect_chain?.length > 0
                      ? r.redirect_chain.map((rd, i) => (
                          <span key={i} className="block text-xs text-slate-300 break-all">{rd.code} · {rd.url}</span>
                        ))
                      : 'None'}
                  </span>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Risk Breakdown" icon={Icons.pulse} subtitle="Component-level threat scoring">
              {r.risk_breakdown ? (
                <div className="space-y-5">
                  {[
                    { label: 'Phishing Risk', value: r.risk_breakdown.phishing || 0 },
                    { label: 'Malware Risk', value: r.risk_breakdown.malware || 0 },
                    { label: 'Reputation Risk', value: r.risk_breakdown.reputation || 0 }
                  ].map((b) => (
                    <div key={b.label}>
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="text-slate-300">{b.label}</span>
                        <span className={`font-semibold ${getColor(b.value)}`}>{b.value}/100</span>
                      </div>
                      <div className="w-full bg-base rounded-full h-2 overflow-hidden">
                        <div className={`h-full rounded-full ${getBarColor(b.value)} transition-all duration-700`} style={{ width: `${Math.min(100, b.value)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">Risk breakdown not available for this scan type.</p>
              )}
            </SectionCard>
          </div>

          {/* Detection signals */}
          {((r.findings && r.findings.length > 0) || (r.trust_signals && r.trust_signals.length > 0)) && (
            <SectionCard title="Detection Signals" icon={Icons.alert} subtitle="Indicators identified by the analysis engine">
              <div className="space-y-4">
                {r.findings && r.findings.length > 0 && (
                  <ul className="space-y-2">
                    {r.findings.map((f, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm bg-base rounded-lg border border-line p-3">
                        <span className="w-5 h-5 mt-0.5 rounded-md bg-malicious/15 text-malicious flex items-center justify-center shrink-0">
                          <Icons.cross className="w-3 h-3" />
                        </span>
                        <span className="text-slate-200"><b className="text-white">{f.rule}:</b> {f.detail}</span>
                      </li>
                    ))}
                  </ul>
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

          {/* AI Copilot — explanation */}
          <SectionCard title="AI Copilot Analysis" icon={Icons.spark} subtitle="Explainable threat intelligence">
            <div className="space-y-4">
              <p className="text-slate-200 text-sm leading-relaxed">{r.insight || 'No analysis available.'}</p>

              {r.reasons && r.reasons.length > 0 && (
                <div>
                  <p className="label">Why this verdict</p>
                  <ul className="space-y-2">
                    {r.reasons.map((reason, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-200">
                        <span className="w-4 h-4 mt-0.5 rounded-full bg-safe/15 flex items-center justify-center shrink-0">
                          <Icons.check className="w-3 h-3 text-safe" />
                        </span>
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </SectionCard>

          {/* Multi-engine */}
          <SectionCard title="Multi-Engine Scan" icon={Icons.database} subtitle="Independent verification engines">
            <div className="space-y-2">
              {[
                { name: 'Safe Link Sentinel Rule Engine', status: r.verdict, icon: Icons.shieldCheck },
                ...(r.ml_analysis?.ml_verdict
                  ? [{ name: 'AI / ML Classifier', status: r.ml_analysis.ml_verdict, icon: Icons.scan }]
                  : []),
                { name: 'SSL / TLS Check', status: r.ssl?.valid ? 'safe' : 'malicious', icon: Icons.lock },
                { name: 'Header Security Analysis', status: r.header_findings?.length > 0 ? 'suspicious' : 'safe', icon: Icons.shieldCheck }
              ].map((engine, i) => (
                <div key={i} className="flex items-center justify-between bg-base rounded-lg px-4 py-3 border border-line">
                  <div className="flex items-center gap-3 min-w-0">
                    <engine.icon />
                    <span className="text-sm text-slate-200 truncate">{engine.name}</span>
                  </div>
                  <VerdictBadge verdict={engine.status} />
                </div>
              ))}
            </div>
            {r.ml_analysis?.ml_probabilities && (
              <div className="mt-4 bg-base rounded-lg p-4 border border-line space-y-2">
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">ML Confidence Breakdown</p>
                <div className="flex flex-wrap gap-4">
                  {Object.entries(r.ml_analysis.ml_probabilities).map(([key, val]) => (
                    <div key={key} className="flex items-center gap-2">
                      <span className="text-xs text-slate-400 capitalize">{key}:</span>
                      <span className={`text-xs font-bold ${getColor(val * 100)}`}>{Math.round(val * 100)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>

          {/* Recommendation */}
          {r.recommendation && (
            <SectionCard title="Security Recommendations" icon={Icons.arrowRight} subtitle="Suggested action">
              <p className="text-slate-200 text-sm leading-relaxed">{r.recommendation}</p>
            </SectionCard>
          )}

          {/* Report download */}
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
