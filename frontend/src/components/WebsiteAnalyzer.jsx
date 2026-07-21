import { useState } from 'react'
import { scanWebsite } from '../api'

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

const DETAILS_STEPS = [
  { id: 'ssl', label: 'Checking SSL certificate...' },
  { id: 'headers', label: 'Analyzing security headers...' },
  { id: 'reputation', label: 'Checking domain reputation...' },
  { id: 'done', label: 'Analysis complete' },
]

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
      setCurrentStep((prev) => {
        if (prev < DETAILS_STEPS.length - 1) return prev + 1
        return prev
      })
    }, 800)

    try {
      const res = await scanWebsite(url)
      clearInterval(stepInt)
      setCurrentStep(DETAILS_STEPS.length - 1)
      setTimeout(() => setResult(res), 300)
    } catch (e) {
      clearInterval(stepInt)
      setError(e.message)
    } finally {
      setTimeout(() => {
        setLoading(false)
        setCurrentStep(-1)
      }, 1000)
    }
  }

  const r = result
  const riskScore = r ? 100 - (r.security_score || 0) : 0
  const verdict = r?.verdict || (riskScore >= 60 ? 'malicious' : riskScore >= 25 ? 'suspicious' : 'safe')

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Website Analyzer</h2>
      <p className="text-gray-400 text-sm">
        Scan any website for SSL validity, missing security headers, domain reputation, and AI risk analysis.
      </p>

      <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
        <div className="space-y-4">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            className="w-full bg-[#0B1220] border border-[#2D5A8C] rounded px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
          />

          <button
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-600 text-white font-semibold py-2.5 rounded-lg transition"
          >
            {loading ? 'Analyzing...' : 'Analyze Website'}
          </button>

          {error && <div className="text-red-400 text-sm">{error}</div>}
        </div>
      </div>

      {/* Live Progress */}
      {currentStep >= 0 && currentStep < DETAILS_STEPS.length - 1 && (
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-3">
          <p className="text-sm text-gray-400 font-semibold mb-2">🔍 Live Analysis</p>
          {DETAILS_STEPS.slice(0, -1).map((step, i) => (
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

      {r && (
        <div className="space-y-6">

          {/* Verdict */}
          <div className={`rounded-lg p-6 border ${
            verdict === 'malicious' ? 'bg-red-500/10 border-red-500/50' :
            verdict === 'suspicious' ? 'bg-yellow-500/20 border-yellow-500/50' :
            'bg-green-500/10 border-green-500/50'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <span className={`text-3xl font-bold ${
                  verdict === 'malicious' ? 'text-red-400' :
                  verdict === 'suspicious' ? 'text-yellow-400' :
                  'text-green-400'
                }`}>
                  {verdict === 'malicious' ? '🔴 ' : verdict === 'suspicious' ? '🟡 ' : '🟢 '}
                  {verdict.toUpperCase()}
                </span>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-white">{r.security_score || 0}/100</p>
                <p className="text-xs text-gray-400">Security Score</p>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
              <p className="text-gray-400 text-xs mb-1">Domain</p>
              <p className="text-sm font-bold text-white truncate">{r.domain || 'N/A'}</p>
            </div>
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
              <p className="text-gray-400 text-xs mb-1">Security Score</p>
              <p className={`text-xl font-bold ${getColor(r.security_score, 60, 25)}`}>{r.security_score}/100</p>
            </div>
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
              <p className="text-gray-400 text-xs mb-1">Reputation</p>
              <p className={`text-xl font-bold ${getColor(r.reputation_score, 60, 25)}`}>{r.reputation_score}/100</p>
            </div>
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
              <p className="text-gray-400 text-xs mb-1">SSL</p>
              <p className={r.ssl?.valid ? 'text-green-400 text-sm font-bold' : 'text-red-400 text-sm font-bold'}>
                {r.ssl?.valid ? '✅ Valid' : '❌ Invalid'}
              </p>
            </div>
          </div>

          {/* SSL Details */}
          {r.ssl && (
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-3">
              <h3 className="text-lg font-bold">🔒 SSL / TLS Details</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-400">Status:</span>{' '}
                  <span className={r.ssl.valid ? 'text-green-400' : 'text-red-400'}>
                    {r.ssl.valid ? 'Valid' : 'Invalid'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Issuer:</span>{' '}
                  <span className="text-white">{r.ssl.issuer || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-400">Expires:</span>{' '}
                  <span className="text-white">{r.ssl.expires || 'N/A'}</span>
                </div>
                {r.ssl.days_until_expiry !== undefined && (
                  <div>
                    <span className="text-gray-400">Days Left:</span>{' '}
                    <span className={r.ssl.days_until_expiry < 30 ? 'text-yellow-400' : 'text-green-400'}>
                      {r.ssl.days_until_expiry}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Risk Breakdown */}
          <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-4">
            <h3 className="text-lg font-bold">📊 Risk Breakdown</h3>
            <ProgressBar
              label="SSL Risk"
              value={r.ssl?.valid ? 0 : 100}
              color={r.ssl?.valid ? 'text-green-400' : 'text-red-400'}
            />
            <ProgressBar
              label="Header Risk"
              value={r.header_findings?.length > 0 ? Math.min(100, r.header_findings.length * 25) : 0}
              color={r.header_findings?.length > 0 ? 'text-yellow-400' : 'text-green-400'}
            />
            <ProgressBar
              label="Reputation Risk"
              value={100 - (r.reputation_score || 100)}
              color={getColor(100 - (r.reputation_score || 100), 60, 25)}
            />
          </div>

          {/* AI Insight */}
          {r.insight && (
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
              <h3 className="text-lg font-bold mb-3">🧠 AI Analysis</h3>
              <div className="bg-[#0B1220] rounded-lg p-4">
                <p className="text-white text-sm">{r.insight}</p>
              </div>
              {r.recommendation && (
                <div className="mt-3">
                  <p className="text-sm text-gray-400 mb-1">📌 Recommendation</p>
                  <p className="text-white text-sm">{r.recommendation}</p>
                </div>
              )}
              {r.trust_signals && r.trust_signals.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.trust_signals.map((s, i) => (
                    <span key={i} className="bg-green-500/10 border border-green-500/30 text-green-400 text-xs px-3 py-1 rounded-full">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Missing Headers */}
          {r.header_findings && r.header_findings.length > 0 && (
            <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-3">
              <h3 className="text-lg font-bold">⚠ Missing Security Headers</h3>
              <ul className="space-y-2">
                {r.header_findings.map((h, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-300 bg-[#0B1220] rounded-lg p-3">
                    <span className="text-orange-400 mt-0.5">•</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Multi-Engine */}
          <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 space-y-3">
            <h3 className="text-lg font-bold">⚡ Multi-Engine Scan</h3>
            <div className="space-y-2">
              {[
                { name: 'SSL / TLS Validation', status: r.ssl?.valid ? 'safe' : 'malicious', icon: '🔒' },
                { name: 'Security Headers Check', status: r.header_findings?.length > 0 ? 'suspicious' : 'safe', icon: '🔐' },
                { name: 'Domain Reputation', status: (r.reputation_score || 0) >= 60 ? 'safe' : (r.reputation_score || 0) >= 30 ? 'suspicious' : 'malicious', icon: '📋' },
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
          </div>

          {/* Report */}
          {r.report_url && (
            <div className="flex justify-end">
              <a href={r.report_url} className="inline-flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg transition text-sm">
                ⬇ Download Full Report
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}