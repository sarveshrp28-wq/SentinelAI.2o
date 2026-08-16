import { useState, useEffect } from 'react'
import { fetchHistory, getReport } from '../api'
import { Icons } from './icons'
import { VerdictBadge, EmptyState, LoadingState } from './ui'

export default function Alerts() {
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('malicious')

  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const data = await fetchHistory(200)
        setAlerts(data.filter(s => s.verdict === 'malicious' || s.verdict === 'suspicious'))
      } finally {
        setLoading(false)
      }
    }
    loadAlerts()
    const int = setInterval(loadAlerts, 30000)
    return () => clearInterval(int)
  }, [])

  const filtered = filter === 'all' ? alerts : alerts.filter(a => a.verdict === filter)
  const maliciousCount = alerts.filter(a => a.verdict === 'malicious').length
  const suspiciousCount = alerts.filter(a => a.verdict === 'suspicious').length

  const FILTERS = [
    { key: 'malicious', label: `Malicious (${maliciousCount})`, cls: 'text-malicious', border: 'border-malicious/40', activeBg: 'bg-malicious/15' },
    { key: 'suspicious', label: `Suspicious (${suspiciousCount})`, cls: 'text-suspicious', border: 'border-suspicious/40', activeBg: 'bg-suspicious/15' },
    { key: 'all', label: 'All Threats', cls: 'text-slate-200', border: 'border-line-strong', activeBg: 'bg-panel-alt' }
  ]

  return (
    <div className="p-6 lg:p-8 space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">Threat Alerts</h2>
          <p className="text-sm text-slate-400 mt-1">Detected malicious and suspicious activity across all scanners.</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-panel border border-line px-3 py-2 text-xs">
          <span className="w-2 h-2 rounded-full bg-malicious animate-pulse" />
          <span className="text-malicious font-semibold">{maliciousCount} Malicious</span>
          <span className="text-slate-600">·</span>
          <span className="text-suspicious font-semibold">{suspiciousCount} Suspicious</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 border ${
              filter === f.key
                ? `${f.activeBg} ${f.cls} ${f.border}`
                : 'bg-panel border border-line text-slate-400 hover:text-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && <LoadingState label="Loading alerts…" />}

      {!loading && filtered.length === 0 && (
        <EmptyState
          icon={Icons.check}
          title="No security threats detected"
          message={filter === 'all' ? 'All scans are currently clean.' : `No ${filter} threats found.`}
          action={<span className="badge-safe"><Icons.check className="w-3 h-3" /> All Clear</span>}
        />
      )}

      {!loading && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((alert) => (
            <div
              key={alert.id}
              className={`card p-4 lg:p-5 border-l-4 ${
                alert.verdict === 'malicious' ? 'border-l-malicious' : 'border-l-suspicious'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
                  alert.verdict === 'malicious' ? 'bg-malicious/15 text-malicious' : 'bg-suspicious/15 text-suspicious'
                }`}>
                  {alert.verdict === 'malicious' ? <Icons.cross className="w-5 h-5" /> : <Icons.warn className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <VerdictBadge verdict={alert.verdict} />
                    <span className="badge-neutral">{alert.scan_type}</span>
                  </div>
                  <p className="text-slate-300 text-sm mt-2 truncate">{alert.target}</p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2.5 text-xs text-slate-400">
                    <span>
                      Risk: <b className={alert.verdict === 'malicious' ? 'text-malicious' : 'text-suspicious'}>{alert.risk_score}/100</b>
                    </span>
                    <span>Confidence: <b className="text-brand">{alert.confidence_score}%</b></span>
                    <span>{new Date(alert.created_at).toLocaleString()}</span>
                    {alert.report_path && (
                      <a href={getReport(alert.id)} className="inline-flex items-center gap-1 text-brand hover:text-brand-strong transition-colors font-medium">
                        <Icons.download className="w-3.5 h-3.5" /> PDF Report
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
