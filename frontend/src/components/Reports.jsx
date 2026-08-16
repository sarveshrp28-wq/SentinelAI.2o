import { useState, useEffect } from 'react'
import { fetchHistory, getReport } from '../api'
import { Icons } from './icons'
import { VerdictBadge, EmptyState, LoadingState, ErrorState } from './ui'

export default function Reports() {
  const [scans, setScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadReports = async () => {
      try {
        const data = await fetchHistory(50)
        setScans(data.filter(s => s.report_path))
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    loadReports()
  }, [])

  return (
    <div className="p-6 lg:p-8 space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">Security Reports</h2>
        <p className="text-sm text-slate-400 mt-1">Downloadable PDF incident reports for all scans.</p>
      </div>

      {loading && <LoadingState label="Loading reports…" />}
      {error && <ErrorState message={error} />}

      {!loading && !error && scans.length === 0 && (
        <EmptyState
          icon={Icons.report}
          title="No reports available"
          message="Run a scan and a detailed PDF report will be generated and available here."
        />
      )}

      {!loading && !error && scans.length > 0 && (
        <div className="grid gap-4">
          {scans.map((scan) => (
            <div key={scan.id} className="card p-5 hover:border-line-strong transition-colors">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="shrink-0 w-11 h-11 rounded-xl bg-panel-alt border border-line flex items-center justify-center text-brand">
                    <Icons.report className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-semibold text-white text-sm">{scan.scan_type.toUpperCase()}</h3>
                      <VerdictBadge verdict={scan.verdict} />
                    </div>
                    <p className="text-sm text-slate-400 mt-1 truncate max-w-md">{scan.target}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{new Date(scan.created_at).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-5 shrink-0">
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">Risk Score</p>
                    <p className={`text-lg font-bold ${
                      scan.risk_score >= 60 ? 'text-malicious' : scan.risk_score >= 25 ? 'text-suspicious' : 'text-safe'
                    }`}>{scan.risk_score}</p>
                  </div>
                  <a href={getReport(scan.id)} className="btn-primary">
                    <Icons.download className="w-4 h-4" /> Download PDF
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
