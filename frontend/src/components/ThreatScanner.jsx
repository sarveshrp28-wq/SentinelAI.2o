import { useEffect, useRef, useState } from 'react'
import { scanUrl, scanMessage, uploadQRImage } from '../api'
import { Icons, ScannerMark } from './icons'
import { PageHeader, SectionCard, RiskScore, RiskBar, VerdictBadge } from './ui'
import { useToast } from '../toast'

const SCAN_STEPS = {
  url: [
    { id: 'collect', label: 'Collecting target data' },
    { id: 'dns', label: 'Resolving domain & IP' },
    { id: 'ssl', label: 'Validating SSL certificate' },
    { id: 'rules', label: 'Running rule-based engine' },
    { id: 'ml', label: 'AI / ML classification' },
    { id: 'done', label: 'Scan complete' }
  ],
  message: [
    { id: 'collect', label: 'Reading message content' },
    { id: 'language', label: 'Checking phishing language' },
    { id: 'links', label: 'Inspecting embedded links' },
    { id: 'rules', label: 'Running rule-based engine' },
    { id: 'ml', label: 'AI / ML classification' },
    { id: 'done', label: 'Scan complete' }
  ],
  qr: [
    { id: 'collect', label: 'Reading QR image' },
    { id: 'decode', label: 'Decoding QR payload' },
    { id: 'dns', label: 'Resolving decoded target' },
    { id: 'rules', label: 'Running rule-based engine' },
    { id: 'ml', label: 'AI / ML classification' },
    { id: 'done', label: 'Scan complete' }
  ]
}

const MAX_MESSAGE_LENGTH = 10000
const MAX_QR_BYTES = 8 * 1024 * 1024

function isValidUrl(value) {
  try {
    const candidate = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(value) ? value : `https://${value}`
    const parsed = new URL(candidate)
    const host = parsed.hostname
    const hostOk = host === 'localhost' || host.includes('.') || host.includes(':')
    return hostOk && /^https?:$/.test(parsed.protocol)
  } catch {
    return false
  }
}

function getColor(value) {
  if (value >= 60) return 'text-malicious'
  if (value >= 25) return 'text-suspicious'
  return 'text-safe'
}

const MODES = [
  { id: 'url', label: 'URL Scan', icon: Icons.link },
  { id: 'message', label: 'Message / Email', icon: Icons.scan },
  { id: 'qr', label: 'QR Code', icon: Icons.qr }
]

const MODE_LABEL = { url: 'URL Scan', message: 'Message / Email', qr: 'QR Code' }

const MODE_HELP = {
  url: 'Enter a full URL including http:// or https:// to check for phishing, malware and malicious redirects.',
  message: 'Paste the full text of a suspicious email or message to inspect links and social-engineering cues.',
  qr: 'Choose a PNG, JPG, WEBP or BMP image containing a QR code.'
}

export default function ThreatScanner() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState('url')
  const [scanMode, setScanMode] = useState('url')
  const [qrFile, setQrFile] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [currentStep, setCurrentStep] = useState(-1)
  const { toast } = useToast()
  const fileRef = useRef(null)
  const inputRef = useRef(null)
  const stepRef = useRef(null)
  const timersRef = useRef([])
  const scanningRef = useRef(false)
  const lastCallRef = useRef(null)

  const clearPendingTimers = () => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }

  const addTimer = (callback, delay) => {
    const id = setTimeout(callback, delay)
    timersRef.current.push(id)
    return id
  }

  useEffect(() => () => {
    if (stepRef.current) clearInterval(stepRef.current)
    clearPendingTimers()
  }, [])

  const showValidationError = (message) => {
    lastCallRef.current = null
    setError(message)
    toast(message, 'error')
  }

  const runScan = async (apiCall, activeMode = mode) => {
    if (scanningRef.current) return
    scanningRef.current = true
    lastCallRef.current = { apiCall, mode: activeMode }
    clearPendingTimers()
    setScanMode(activeMode)
    setLoading(true)
    setError(null)
    setResult(null)
    setCurrentStep(0)

    const steps = SCAN_STEPS[activeMode] || SCAN_STEPS.url
    const advanceStep = () => {
      setCurrentStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev))
    }
    const stepInt = setInterval(advanceStep, 750)
    stepRef.current = stepInt

    try {
      const res = await apiCall()
      clearInterval(stepInt)
      stepRef.current = null
      setCurrentStep(steps.length - 1)
      addTimer(() => setResult(res), 200)
      const verdict = res?.verdict
      if (!verdict && res?.decoded) {
        toast('QR code decoded successfully', 'info')
      } else {
        const label = (verdict || 'unknown').replace(/^./, (char) => char.toUpperCase())
        toast(`Scan complete: ${label}`, verdict === 'safe' ? 'success' : 'info')
      }
    } catch (e) {
      clearInterval(stepInt)
      stepRef.current = null
      setError(e?.message || 'The scan could not be completed. Please try again.')
      toast('Scan failed — see details below', 'error')
    } finally {
      addTimer(() => {
        setLoading(false)
        setCurrentStep(-1)
        scanningRef.current = false
      }, 300)
    }
  }

  const handleScan = () => {
    if (loading || scanningRef.current) return

    if (mode === 'qr') {
      if (!qrFile) {
        showValidationError('Please choose a QR code image')
        return
      }
      if (!/\.(png|jpe?g|webp|bmp)$/i.test(qrFile.name)) {
        showValidationError('Choose a PNG, JPG, WEBP or BMP image')
        return
      }
      if (qrFile.size > MAX_QR_BYTES) {
        showValidationError('The QR image must be smaller than 8 MB')
        return
      }
      setScanMode('qr')
      const file = qrFile
      runScan(() => uploadQRImage(file), 'qr')
      return
    }

    const value = input.trim()
    if (!value) {
      showValidationError('Please enter the content to scan')
      return
    }
    if (mode === 'url' && !isValidUrl(value)) {
      showValidationError('Enter a valid URL, for example https://example.com/login')
      return
    }
    if (mode === 'message' && (value.length < 10 || value.length > MAX_MESSAGE_LENGTH)) {
      showValidationError(`Message content must be between 10 and ${MAX_MESSAGE_LENGTH} characters`)
      return
    }
    setScanMode(mode)
    if (mode === 'url') runScan(() => scanUrl(value), 'url')
    else runScan(() => scanMessage(value), 'message')
  }

  const handleRetry = () => {
    if (loading || scanningRef.current || !lastCallRef.current) return
    runScan(lastCallRef.current.apiCall, lastCallRef.current.mode)
  }

  const handleClear = () => {
    clearPendingTimers()
    setInput('')
    setQrFile(null)
    setError(null)
    lastCallRef.current = null
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleNewScan = () => {
    handleClear()
    setResult(null)
    setCurrentStep(-1)
    setMode('url')
    setScanMode('url')
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const switchMode = (id) => {
    if (loading || scanningRef.current) return
    handleClear()
    setResult(null)
    setCurrentStep(-1)
    setMode(id)
    setScanMode(id)
  }

  const r = result
  const steps = SCAN_STEPS[scanMode] || SCAN_STEPS.url
  const progress = Math.round(((currentStep + 1) / (steps.length - 1)) * 100)

  return (
    <div className="space-y-6 p-6 animate-fade-up lg:p-8">
      <PageHeader
        eyebrow="Threat Analysis"
        title="Threat Scanner"
        description="Analyze URLs, messages and QR codes with hybrid rule-based and AI detection."
        icon={ScannerMark}
        actions={
          <button type="button" onClick={handleNewScan} disabled={loading} className="btn-ghost">
            <Icons.refresh className="h-4 w-4" /> New scan
          </button>
        }
      />

      <section className="card overflow-hidden" aria-label="Scan input">
        <div className="flex flex-wrap gap-1 border-b border-line/60 bg-panel-alt/60 px-3 pt-3 sm:px-4" role="tablist" aria-label="Scan type">
          {MODES.map((m) => {
            const active = mode === m.id
            return (
              <button
                key={m.id}
                type="button"
                id={`tab-${m.id}`}
                role="tab"
                aria-selected={active}
                onClick={() => switchMode(m.id)}
                className={`inline-flex items-center gap-2 rounded-t-xl px-3 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 sm:px-4 ${
                  active
                    ? 'border border-b-0 border-line/70 bg-panel text-strong shadow-card ring-1 ring-inset ring-brand/40'
                    : 'border border-transparent text-slate-400 hover:bg-panel/50 hover:text-strong'
                }`}
              >
                <m.icon className="h-4 w-4" />
                {m.label}
              </button>
            )
          })}
        </div>

        <div className="p-5 sm:p-6" id={`panel-${mode}`} role="tabpanel" aria-labelledby={`tab-${mode}`}>
          {mode === 'url' && (
            <div>
              <label className="label" htmlFor="scan-url">Target URL</label>
              <input
                ref={inputRef}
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
              <p className="mt-2 text-xs text-slate-400">{MODE_HELP.url}</p>
            </div>
          )}

          {mode === 'message' && (
            <div>
              <label className="label" htmlFor="scan-msg">Message or email content</label>
              <textarea
                ref={inputRef}
                id="scan-msg"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste the suspicious email or message text here…"
                className="input min-h-[140px] resize-y leading-relaxed"
                rows={6}
              />
              <p className="mt-2 text-xs text-slate-400">{MODE_HELP.message}</p>
            </div>
          )}

          {mode === 'qr' && (
            <div>
              <p className="label" id="qr-label">QR code image</p>
              <div className="surface overflow-hidden">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/bmp"
                  aria-labelledby="qr-label"
                  className="hidden"
                  onChange={(e) => { setQrFile(e.target.files[0] || null); setError(null) }}
                />
                <button
                  type="button"
                  ref={inputRef}
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-3 px-4 py-10 text-center transition-colors hover:bg-brand/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/60"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line/70 bg-panel-alt text-brand">
                    <Icons.qr className="h-6 w-6" />
                  </span>
                  <span className="max-w-full break-all text-sm font-semibold text-strong">
                    {qrFile ? qrFile.name : 'Click to choose a QR code image'}
                  </span>
                  <span className="text-xs text-slate-400">PNG, JPG, WEBP or BMP</span>
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-400">{MODE_HELP.qr}</p>
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleScan}
              disabled={loading}
              className="btn-primary px-6 py-3 text-[15px] sm:min-w-[220px] sm:flex-none"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-strong/25 border-t-strong" />
                  Scanning…
                </>
              ) : (
                <>
                  <Icons.scan className="h-4 w-4" /> Scan Now
                </>
              )}
            </button>
            {mode !== 'qr' && (
              <button type="button" onClick={handleClear} disabled={loading || !input.trim()} className="btn-ghost">
                Clear
              </button>
            )}
            {mode === 'qr' && qrFile && (
              <button type="button" onClick={handleClear} disabled={loading} className="btn-ghost">
                Remove file
              </button>
            )}
          </div>

          {error && (
            <div role="alert" className="mt-4 flex flex-col gap-3 rounded-xl border border-malicious/40 bg-malicious/15 px-4 py-3 text-sm sm:flex-row sm:items-start">
              <Icons.warn className="mt-0.5 h-4 w-4 shrink-0 text-malicious" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-malicious">Scan could not be completed</p>
                <p className="mt-0.5 break-words text-slate-200">{error}</p>
              </div>
              {lastCallRef.current && !loading && (
                <button type="button" onClick={handleRetry} className="btn-ghost shrink-0">
                  <Icons.refresh className="h-4 w-4" /> Retry
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {currentStep >= 0 && currentStep < steps.length - 1 && (
        <section className="card p-5 sm:p-6" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-strong">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand/25 border-t-brand" />
              Running deep analysis
            </p>
            <span className="font-mono text-xs text-slate-400">{progress}%</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-line/25">
            <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {steps.slice(0, -1).map((step, i) => {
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

      {r && !r.verdict && (
        <div className="animate-fade-up card p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <VerdictBadge verdict="unknown" size="lg" />
            <span className="badge-neutral">QR Code</span>
          </div>
          <h3 className="mt-3 text-lg font-bold tracking-tight text-strong">QR code decoded successfully</h3>
          <p className="mt-1 text-sm text-slate-400">
            This QR code does not contain a URL, so URL threat analysis was not performed.
          </p>
          <div className="mt-4 rounded-xl border border-line/60 bg-panel-alt/40 p-4">
            <p className="label">Decoded content</p>
            <p className="break-words font-mono text-sm text-slate-200">{r.decoded || 'No readable content'}</p>
          </div>
          <button type="button" onClick={handleNewScan} className="btn-ghost mt-4">
            <Icons.refresh className="h-4 w-4" /> Scan another QR
          </button>
        </div>
      )}

      {r && r.verdict && (
        <div className="animate-fade-up space-y-5">
          <div className={`card card-hover overflow-hidden border-l-4 ${
            r.verdict === 'malicious' ? 'border-l-malicious' : r.verdict === 'suspicious' ? 'border-l-suspicious' : 'border-l-safe'
          }`}>
            <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1">
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <VerdictBadge verdict={r.verdict} size="lg" />
                  <span className="badge-neutral">{MODE_LABEL[scanMode] || scanMode}</span>
                  {r.severity && <span className="badge-neutral capitalize">Severity: {r.severity}</span>}
                  {r.threat_classification && <span className="badge-neutral">{r.threat_classification}</span>}
                </div>
                <p className="break-words text-lg font-bold tracking-tight text-strong" title={r.target || r.domain || input}>
                  {r.target || r.domain || input}
                </p>
                <p className={`mt-1.5 text-sm font-semibold ${
                  r.verdict === 'malicious' ? 'text-malicious' : r.verdict === 'suspicious' ? 'text-suspicious' : 'text-safe'
                }`}>
                  {r.verdict === 'malicious' ? 'High-risk threat detected' :
                   r.verdict === 'suspicious' ? 'Potential security risk detected' :
                   'No threats detected'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                <RiskScore value={r.risk_score ?? 0} size={100} />
                <div className="min-w-[140px] space-y-2.5 text-sm sm:min-w-[160px]">
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-400">Risk</span>
                      <span className="font-bold text-strong">{r.risk_score ?? 0}/100</span>
                    </div>
                    <RiskBar value={r.risk_score ?? 0} />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-400">Confidence</span>
                      <span className="font-bold text-strong">{r.confidence_score ?? 0}%</span>
                    </div>
                    <RiskBar value={r.confidence_score ?? 0} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {(scanMode === 'message' ? [
              { label: 'Risk Score', value: `${r.risk_score ?? 0}/100`, cls: getColor(r.risk_score), icon: Icons.pulse },
              { label: 'Confidence', value: `${r.confidence_score ?? 0}%`, cls: 'text-brand', icon: Icons.activity },
              { label: 'Severity', value: r.severity || 'N/A', cls: 'text-slate-200 capitalize', icon: Icons.alert, small: true },
              { label: 'Embedded Links', value: `${r.embedded_url_count ?? r.embedded_urls?.length ?? 0}`, cls: 'text-slate-200', icon: Icons.link }
            ] : [
              { label: 'Risk Score', value: `${r.risk_score ?? 0}/100`, cls: getColor(r.risk_score), icon: Icons.pulse },
              { label: 'Confidence', value: `${r.confidence_score ?? 0}%`, cls: 'text-brand', icon: Icons.activity },
              { label: 'Domain', value: r.domain || 'N/A', cls: 'text-slate-200', icon: Icons.globe, small: true },
              { label: 'IP Address', value: r.ip_address || 'N/A', cls: 'text-slate-200', icon: Icons.server, small: true }
            ]).map((s) => (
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

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {scanMode === 'message' ? (
              <SectionCard title="Message Analysis" icon={Icons.scan} subtitle="Content and embedded-link intelligence">
                <div className="space-y-3 text-sm">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="shrink-0 text-slate-400">Content Length</span>
                    <span className="min-w-0 break-words text-slate-200 sm:text-right">
                      {r.content_length ?? r.target?.length ?? 0} characters
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="shrink-0 text-slate-400">Embedded Links</span>
                    <span className="min-w-0 break-words text-slate-200 sm:text-right">
                      {r.embedded_url_count ?? r.embedded_urls?.length ?? 0}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="shrink-0 text-slate-400">Classification</span>
                    <span className="min-w-0 break-words text-slate-200 sm:text-right">
                      {r.threat_classification || 'Not classified'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="shrink-0 text-slate-400">Severity</span>
                    <span className="min-w-0 break-words capitalize text-slate-200 sm:text-right">
                      {r.severity || 'Not available'}
                    </span>
                  </div>
                </div>
              </SectionCard>
            ) : (
              <SectionCard title="Threat Details" icon={Icons.network} subtitle="Network & connection intelligence">
                <div className="space-y-3 text-sm">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="shrink-0 text-slate-400">IP Address</span>
                    <span className="min-w-0 break-all font-mono text-slate-200 sm:text-right">{r.ip_address || 'N/A'}</span>
                  </div>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="shrink-0 text-slate-400">Domain</span>
                    <span className="min-w-0 break-all text-slate-200 sm:text-right" title={r.domain || 'N/A'}>{r.domain || 'N/A'}</span>
                  </div>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="shrink-0 text-slate-400">SSL Status</span>
                    <span className={`min-w-0 break-words font-semibold sm:text-right ${r.ssl?.valid ? 'text-safe' : 'text-suspicious'}`}>
                      {r.ssl?.valid ? `Valid${r.ssl.issuer ? ` · ${r.ssl.issuer}` : ''}` : 'Not verified'}
                    </span>
                  </div>
                  {r.ssl?.expires && (
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                      <span className="shrink-0 text-slate-400">SSL Expiry</span>
                      <span className="min-w-0 break-words text-slate-200 sm:text-right">{r.ssl.expires}</span>
                    </div>
                  )}
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <span className="shrink-0 text-slate-400">Redirect Chain</span>
                    <span className="min-w-0 text-right text-slate-200">
                      {r.redirect_chain?.length > 0
                        ? r.redirect_chain.map((rd, i) => (
                            <span key={i} className="block break-all text-xs text-slate-300">{rd.code} · {rd.url}</span>
                          ))
                        : 'None'}
                    </span>
                  </div>
                </div>
              </SectionCard>
            )}

            <SectionCard title="Risk Breakdown" icon={Icons.pulse} subtitle="Component-level threat scoring">
              {r.risk_breakdown ? (
                <div className="space-y-5">
                  {[
                    { label: 'Phishing Risk', value: r.risk_breakdown.phishing || 0 },
                    { label: 'Malware Risk', value: r.risk_breakdown.malware || 0 },
                    { label: 'Reputation Risk', value: r.risk_breakdown.reputation || 0 }
                  ].map((b) => (
                    <div key={b.label}>
                      <div className="mb-1.5 flex justify-between text-sm">
                        <span className="text-slate-300">{b.label}</span>
                        <span className={`font-semibold ${getColor(b.value)}`}>{b.value}/100</span>
                      </div>
                      <RiskBar value={b.value} height="h-2" />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">Risk breakdown not available for this scan type.</p>
              )}
            </SectionCard>
          </div>

          {((r.findings && r.findings.length > 0) || (r.trust_signals && r.trust_signals.length > 0)) && (
            <SectionCard title="Detection Signals" icon={Icons.alert} subtitle="Indicators identified by the analysis engine">
              <div className="space-y-4">
                {r.findings && r.findings.length > 0 && (
                  <ul className="space-y-2">
                    {r.findings.map((f, i) => (
                      <li key={i} className="flex items-start gap-3 rounded-xl border border-line/60 bg-panel-alt/40 p-3 text-sm">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-malicious/15 text-malicious">
                          <Icons.cross className="h-3 w-3" />
                        </span>
                        <span className="min-w-0 break-words text-slate-200"><b className="text-strong">{f.rule}:</b> {f.detail}</span>
                      </li>
                    ))}
                  </ul>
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

          <SectionCard title="AI Copilot Analysis" icon={Icons.spark} subtitle="Explainable threat intelligence">
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-slate-200">{r.insight || 'No analysis available.'}</p>

              {r.reasons && r.reasons.length > 0 && (
                <div>
                  <p className="label">Why this verdict</p>
                  <ul className="space-y-2">
                    {r.reasons.map((reason, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-200">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-safe/15">
                          <Icons.check className="h-3 w-3 text-safe" />
                        </span>
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Multi-Engine Scan" icon={Icons.database} subtitle="Independent verification engines">
            <div className="space-y-2">
              {[
                { name: 'Safe Link Sentinel Rule Engine', status: r.verdict, icon: Icons.shieldCheck },
                ...(r.ml_analysis?.ml_verdict
                  ? [{ name: 'AI / ML Classifier', status: r.ml_analysis.ml_verdict, icon: Icons.scan }]
                  : []),
                ...(r.ssl
                  ? [{ name: 'SSL / TLS Check', status: r.ssl.valid ? 'safe' : 'suspicious', icon: Icons.lock }]
                  : []),
                ...(r.redirect_chain
                  ? [{ name: 'Redirect Chain Analysis', status: r.redirect_chain.length > 1 ? 'suspicious' : 'safe', icon: Icons.link }]
                  : []),
                ...(r.header_findings || r.security_score !== undefined
                  ? [{ name: 'Header Security Analysis', status: r.header_findings?.length > 0 ? 'suspicious' : 'safe', icon: Icons.shieldCheck }]
                  : [])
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
            {r.ml_analysis?.ml_probabilities && (
              <div className="mt-4 space-y-2 rounded-xl border border-line/60 bg-panel-alt/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">ML Confidence Breakdown</p>
                <div className="flex flex-wrap gap-4">
                  {Object.entries(r.ml_analysis.ml_probabilities).map(([key, val]) => (
                    <div key={key} className="flex items-center gap-2">
                      <span className="text-xs capitalize text-slate-400">{key}:</span>
                      <span className={`text-xs font-bold ${getColor(val)}`}>{Math.round(val)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>

          {r.recommendation && (
            <SectionCard title="Security Recommendations" icon={Icons.arrowRight} subtitle="Suggested action">
              <p className="text-sm leading-relaxed text-slate-200">{r.recommendation}</p>
            </SectionCard>
          )}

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
