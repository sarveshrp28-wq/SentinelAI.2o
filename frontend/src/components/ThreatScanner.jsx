import { useState, useRef } from 'react'
import { scanUrl, scanMessage } from '../api'

const SCAN_STEPS = [
  { id: 'dns', label: 'Resolving domain...' },
  { id: 'ssl', label: 'Checking SSL certificate...' },
  { id: 'rules', label: 'Running rule engine...' },
  { id: 'ml', label: 'AI / ML analysis...' },
  { id: 'done', label: 'Scan complete' },
]

function ProgressBar({ value, label, color }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-gray-400">{label}</span>
        <span className={color || 'text-white'}>{value}%</span>
      </div>
      <div className="w-full bg-[#0B1220] rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${color ? color.replace('text', 'bg') : 'bg-blue-500'}`}
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
    </div>
  )
}

function getColor(value, high, mid) {
  if (value >= high) return 'text-red-400'
  if (value >= mid) return 'text-yellow-400'
  return 'text-green-400'
}

function getBg(value, high, mid) {
  if (value >= high) return 'bg-red-500'
  if (value >= mid) return 'bg-yellow-400'
  return 'bg-green-500'
}

export default function ThreatScanner() {
  const [input, setInput] = useState('')
  const [type, setType] = useState('url')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [currentStep, setCurrentStep] = useState(-1)
  const stepRef = useRef(null)

  const runScan = async (apiCall) => {
    setLoading(true)
    setError(null)
    setResult(null)
    setCurrentStep(0)

    const advanceStep = () => {
      setCurrentStep((prev) => {
        if (prev < SCAN_STEPS.length - 1) return prev + 1
        return prev
      })
    }

    const stepInt = setInterval(advanceStep, 900)
    stepRef.current = stepInt

    try {
      const res = await apiCall()
      clearInterval(stepInt)
      setCurrentStep(SCAN_STEPS.length - 1)
      setTimeout(() => setResult(res), 400)
    } catch (e) {
      clearInterval(stepInt)
      setError(e.message)
    } finally {
      setTimeout(() => {
        setLoading(false)
        setCurrentStep(-1)
      }, 1200)
    }
  }

  const handleScan = () => {
    if (!input.trim()) {
      setError('Please enter a URL or message')
      return
    }
    if (type === 'url') {
      runScan(() => scanUrl(input))
    } else {
      runScan(() => scanMessage(input))
    }
  }

  const r = result

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Threat Scanner</h2>
      <p className="text-gray-400 text-sm">Real-time URL and message phishing analysis with AI-powered detection.</p>

      {/* Input Section */}
      <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
        <div className="space-y-4">
          <div className="flex gap-4">
            {['url', 'message'].map((t) => (
              <label key={t} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value={t}
                  checked={type === t}
                  onChange={(e) => setType(e.target.value)}
                  className="w-4 h-4 accent-green-500"
                />
                <span className="text-sm font-medium">{t === 'url' ? '🔗 URL Scan' : '✉️ Message/Email'}</span>
              </label>
            ))}
          </div>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={type === 'url' ? 'https://example.com' : 'Paste suspicious message here...'}
            className="w-full bg-[#0B1220] border border-[#2D5A8C] rounded px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
            rows={3}
          />

          <button
            onClick={handleScan}
            disabled={loading}
            className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-600 text-white font-semibold py-2.5 rounded-lg transition"
          >
            {loading ? 'Scanning...' : 'Scan Now'}
          </button>

          {error && <div className="text-red-400 text-sm">{error}</div>}
        </div>
      </div>

      {/* Live Scan Progress */}
      {currentStep >= 0 && currentStep < SCAN_STEPS.length - 1 && (
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-3">
          <p className="text-sm text-gray-400 font-semibold mb-2">🔍 Live Scan Progress</p>
          {SCAN_STEPS.slice(0, -1).map((step, i) => (
            <div key={step.id} className="flex items-center gap-3">
              <span className={`text-sm ${i < currentStep ? 'text-green-400' : i === currentStep ? 'text-yellow-400' : 'text-gray-600'}`}>
                {i < currentStep ? '✅' : i === currentStep ? '⏳' : '⏺'}
              </span>
              <span className={`text-sm ${i <= currentStep ? 'text-white' : 'text-gray-600'}`}>
                {step.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Results */}
      {r && (
        <div className="space-y-6 animate-pulse" style={{ animation: 'fadeIn 0.3s ease' }}>

          {/* Verdict Banner */}
          <div className={`rounded-lg p-6 border ${
            r.verdict === 'malicious' ? 'bg-red-500/10 border-red-500/50' :
            r.verdict === 'suspicious' ? 'bg-yellow-500/20 border-yellow-500/50' :
            'bg-green-500/10 border-green-500/50'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <span className={`text-3xl font-bold ${
                  r.verdict === 'malicious' ? 'text-red-400' :
                  r.verdict === 'suspicious' ? 'text-yellow-400' :
                  'text-green-400'
                }`}>
                  {r.verdict === 'malicious' ? '🔴 ' : r.verdict === 'suspicious' ? '🟡 ' : '🟢 '}
                  {r.verdict.toUpperCase()}
                </span>
                <p className="text-gray-400 text-sm mt-1">
                  {r.verdict === 'malicious' ? 'Threat detected — high risk' :
                   r.verdict === 'suspicious' ? 'Suspicious indicators found' :
                   'No threats detected'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-white">{r.risk_score}/100</p>
                <p className="text-xs text-gray-400">Risk Score</p>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
              <p className="text-gray-400 text-xs mb-1">Risk Score</p>
              <p className={`text-xl font-bold ${getColor(r.risk_score, 60, 25)}`}>{r.risk_score}/100</p>
            </div>
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
              <p className="text-gray-400 text-xs mb-1">Confidence</p>
              <p className="text-xl font-bold text-blue-400">{r.confidence_score}%</p>
            </div>
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
              <p className="text-gray-400 text-xs mb-1">Domain</p>
              <p className="text-sm font-bold text-white truncate">{r.domain || 'N/A'}</p>
            </div>
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
              <p className="text-gray-400 text-xs mb-1">IP Address</p>
              <p className="text-sm font-bold text-white">{r.ip_address || 'N/A'}</p>
            </div>
          </div>

          {/* Threat Details & Risk Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Threat Details */}
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-4">
              <h3 className="text-lg font-bold">🛡 Threat Details</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">IP Address</span>
                  <span className="text-white font-mono">{r.ip_address || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Domain</span>
                  <span className="text-white">{r.domain || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">SSL Status</span>
                  <span className={r.ssl?.valid ? 'text-green-400' : 'text-red-400'}>
                    {r.ssl?.valid ? `✅ Valid (${r.ssl.issuer || 'Unknown'})` : '❌ Invalid'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">SSL Expiry</span>
                  <span className="text-white">{r.ssl?.expires || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Redirect Chain</span>
                  <span className="text-white text-right max-w-[200px] truncate">
                    {r.redirect_chain?.length > 0
                      ? r.redirect_chain.map((rd, i) => (
                          <span key={i} className="block text-xs text-gray-300">
                            {rd.code} {rd.url.substring(0, 50)}
                          </span>
                        ))
                      : 'None'}
                  </span>
                </div>
              </div>
            </div>

            {/* Risk Breakdown Bars */}
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-5">
              <h3 className="text-lg font-bold">📊 Risk Breakdown</h3>
              {r.risk_breakdown ? (
                <>
                  <ProgressBar
                    label="Phishing Risk"
                    value={r.risk_breakdown.phishing || 0}
                    color={getColor(r.risk_breakdown.phishing, 60, 25)}
                  />
                  <ProgressBar
                    label="Malware Risk"
                    value={r.risk_breakdown.malware || 0}
                    color={getColor(r.risk_breakdown.malware, 60, 25)}
                  />
                  <ProgressBar
                    label="Reputation Risk"
                    value={r.risk_breakdown.reputation || 0}
                    color={getColor(r.risk_breakdown.reputation, 60, 25)}
                  />
                </>
              ) : (
                <p className="text-gray-400 text-sm">Risk breakdown not available for this scan type.</p>
              )}
            </div>
          </div>

          {/* Explainable AI */}
          <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-4">
            <h3 className="text-lg font-bold">🧠 AI Copilot Analysis</h3>
            <div className="bg-[#0B1220] rounded-lg p-4">
              <p className="text-white text-sm leading-relaxed">{r.insight || 'No analysis available.'}</p>
            </div>

            {/* Why Safe Reasons */}
            {r.reasons && r.reasons.length > 0 && (
              <div>
                <p className="text-sm text-gray-400 mb-2">Why Safe:</p>
                <ul className="space-y-1.5">
                  {r.reasons.map((reason, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-green-400">
                      <span>✓</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Trust Signals */}
            {r.trust_signals && r.trust_signals.length > 0 && (
              <div>
                <p className="text-sm text-gray-400 mb-2">🔒 Security Signals:</p>
                <div className="flex flex-wrap gap-2">
                  {r.trust_signals.map((s, i) => (
                    <span key={i} className="bg-green-500/10 border border-green-500/30 text-green-400 text-xs px-3 py-1 rounded-full">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Multi-Engine Results */}
          <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-4">
            <h3 className="text-lg font-bold">⚡ Multi-Engine Scan</h3>
            <div className="space-y-2">
              {[
                { name: 'SentinelAI Rule Engine', status: r.verdict, icon: '🛡' },
                ...(r.ml_analysis?.ml_verdict
                  ? [{ name: 'AI / ML Classifier', status: r.ml_analysis.ml_verdict, icon: '🤖' }]
                  : []),
                { name: 'SSL / TLS Check', status: r.ssl?.valid ? 'safe' : 'malicious', icon: '🔒' },
                { name: 'Header Security Analysis', status: r.header_findings?.length > 0 ? 'suspicious' : 'safe', icon: '📋' },
              ].map((engine, i) => (
                <div key={i} className="flex items-center justify-between bg-[#0B1220] rounded-lg px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span>{engine.icon}</span>
                    <span className="text-sm text-white">{engine.name}</span>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    engine.status === 'malicious' ? 'bg-red-500/20 text-red-400' :
                    engine.status === 'suspicious' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-green-500/20 text-green-400'
                  }`}>
                    {engine.status === 'malicious' ? 'Malicious' :
                     engine.status === 'suspicious' ? 'Suspicious' : 'Safe'}
                  </span>
                </div>
              ))}
            </div>
            {r.ml_analysis?.ml_probabilities && (
              <div className="bg-[#0B1220] rounded-lg p-4 space-y-2">
                <p className="text-xs text-gray-400 font-semibold">ML Confidence Breakdown:</p>
                <div className="flex gap-4">
                  {Object.entries(r.ml_analysis.ml_probabilities).map(([key, val]) => (
                    <div key={key} className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">{key}:</span>
                      <span className={`text-xs font-bold ${getColor(val * 100, 60, 25)}`}>
                        {Math.round(val * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Recommendation */}
          {r.recommendation && (
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
              <h3 className="text-lg font-bold mb-2">📌 Recommendation</h3>
              <p className="text-white text-sm">{r.recommendation}</p>
            </div>
          )}

          {/* Findings */}
          {r.findings && r.findings.length > 0 && (
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-3">
              <h3 className="text-lg font-bold">⚠ Detailed Findings</h3>
              <ul className="space-y-2">
                {r.findings.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-300 bg-[#0B1220] rounded-lg p-3">
                    <span className="text-red-400 mt-0.5">•</span>
                    <span><b className="text-white">{f.rule}:</b> {f.detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Report Download */}
          {r.report_url && (
            <div className="flex justify-end">
              <a
                href={r.report_url}
                className="inline-flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg transition text-sm"
              >
                ⬇ Download Full Report
              </a>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}