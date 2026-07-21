import { useState, useEffect } from 'react'
import { fetchHistory, getReport } from '../api'

export default function Alerts() {
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('malicious')

  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const data = await fetchHistory(200)
        const threatScans = data.filter(s => s.verdict === 'malicious' || s.verdict === 'suspicious')
        setAlerts(threatScans)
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

  const getVerdictBg = (v) => v === 'malicious' ? 'bg-red-500/20' : 'bg-yellow-500/20'
  const getVerdictColor = (v) => v === 'malicious' ? 'text-red-400' : 'text-yellow-400'

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold">Security Alerts</h2>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
          <span className="text-sm text-red-400">{maliciousCount} Malicious</span>
          <span className="text-gray-600">|</span>
          <span className="text-sm text-yellow-400">{suspiciousCount} Suspicious</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {[
          { key: 'malicious', label: '🔴 Malicious' },
          { key: 'suspicious', label: '🟡 Suspicious' },
          { key: 'all', label: 'All Threats' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === f.key
                ? 'bg-red-500/20 text-red-400 border border-red-500/50'
                : 'bg-[#1F3A5F] text-gray-300 hover:bg-[#2D5A8C] border border-[#2D5A8C]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-gray-400">Loading alerts...</p>}

      {!loading && filtered.length === 0 && (
        <div className="bg-[#1F3A5F] border border-green-500/50 bg-green-500/10 rounded-lg p-8 text-center">
          <p className="text-4xl mb-3">🛡</p>
          <p className="text-green-400 font-semibold text-lg">No security threats detected</p>
          <p className="text-gray-400 text-sm mt-2">
            {filter === 'all' ? 'All scans are clean and safe to proceed' : `No ${filter} threats found`}
          </p>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((alert, i) => (
            <div
              key={alert.id || i}
              className={`border rounded-lg p-4 ${getVerdictBg(alert.verdict)} ${
                alert.verdict === 'malicious' ? 'border-red-500/50' : 'border-yellow-500/50'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="text-2xl mt-1">{alert.verdict === 'malicious' ? '🔴' : '🟡'}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <h3 className={`font-semibold ${getVerdictColor(alert.verdict)}`}>
                      {alert.verdict.toUpperCase()}
                    </h3>
                    <span className="text-xs text-gray-500 bg-[#0B1220] px-2 py-0.5 rounded">
                      {alert.scan_type}
                    </span>
                  </div>
                  <p className="text-gray-300 text-sm mt-1 truncate">{alert.target}</p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 text-xs text-gray-400">
                    <span>Risk: <span className={`font-semibold ${getVerdictColor(alert.verdict)}`}>{alert.risk_score}/100</span></span>
                    <span>Confidence: <span className="text-blue-400 font-semibold">{alert.confidence_score}%</span></span>
                    <span>{new Date(alert.created_at).toLocaleString()}</span>
                    {alert.report_path && (
                      <a href={getReport(alert.id)} className="text-blue-400 hover:text-blue-300 underline">
                        ⬇ PDF Report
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