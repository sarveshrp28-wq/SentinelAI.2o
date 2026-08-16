import { useState, useEffect } from 'react'
import { fetchHistory, getReport } from '../api'
import { Icons } from './icons'
import { VerdictBadge, EmptyState, LoadingState, ErrorState } from './ui'

const TYPE_ICON = {
  url: Icons.link, message: Icons.scan, qr: Icons.qr, website: Icons.globe, password: Icons.key
}

export default function ScanHistory() {
  const [scans, setScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [filterVerdict, setFilterVerdict] = useState('all')
  const [filterType, setFilterType] = useState('all')

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const data = await fetchHistory(200)
        setScans(data)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    loadHistory()
  }, [])

  const filtered = scans.filter((s) => {
    if (filterVerdict !== 'all' && s.verdict !== filterVerdict) return false
    if (filterType !== 'all' && s.scan_type !== filterType) return false
    if (search && !s.target?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const verdicts = ['all', ...new Set(scans.map((s) => s.verdict))]
  const types = ['all', ...new Set(scans.map((s) => s.scan_type))]

  return (
    <div className="p-6 lg:p-8 space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">Scan History</h2>
        <p className="text-sm text-slate-400 mt-1">Complete audit trail of every scan performed.</p>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Icons.scan className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search targets…"
              className="input pl-9"
            />
          </div>
          <select value={filterVerdict} onChange={(e) => setFilterVerdict(e.target.value)} className="select sm:w-auto">
            {verdicts.map((v) => (
              <option key={v} value={v}>{v === 'all' ? 'All Verdicts' : v.charAt(0).toUpperCase() + v.slice(1)}</option>
            ))}
          </select>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="select sm:w-auto">
            {types.map((t) => (
              <option key={t} value={t}>{t === 'all' ? 'All Types' : t}</option>
            ))}
          </select>
          <span className="text-xs text-slate-500 ml-auto">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {loading && <LoadingState label="Loading scan history…" />}
      {error && <ErrorState message={error} />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          icon={Icons.history}
          title={scans.length === 0 ? 'No scans yet' : 'No matches'}
          message={scans.length === 0 ? 'Your scanned URLs, messages, QR codes and websites will appear here.' : 'Try adjusting your search or filters.'}
        />
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm min-w-[760px]">
              <thead className="text-slate-400 border-b border-line text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="text-left py-3 pl-5 pr-4 font-semibold">Type</th>
                  <th className="text-left py-3 pr-4 font-semibold">Target</th>
                  <th className="text-left py-3 pr-4 font-semibold">Verdict</th>
                  <th className="text-left py-3 pr-4 font-semibold">Risk</th>
                  <th className="text-left py-3 pr-4 font-semibold">Confidence</th>
                  <th className="text-left py-3 pr-4 font-semibold">Date</th>
                  <th className="text-left py-3 pr-5 font-semibold">Report</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((scan) => {
                  const Icon = TYPE_ICON[scan.scan_type] || Icons.scan
                  return (
                    <tr key={scan.id} className="border-b border-line/60 last:border-0 hover:bg-panel-alt/50 transition-colors">
                      <td className="py-3 pl-5 pr-4">
                        <span className="inline-flex items-center gap-2 text-slate-300">
                          <Icon className="w-4 h-4 text-slate-500" /> {scan.scan_type}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-300 text-xs truncate max-w-[220px]" title={scan.target}>
                        {scan.target?.substring(0, 60)}
                      </td>
                      <td className="py-3 pr-4"><VerdictBadge verdict={scan.verdict} /></td>
                      <td className={`py-3 pr-4 text-sm font-medium ${
                        scan.risk_score >= 60 ? 'text-malicious' : scan.risk_score >= 25 ? 'text-suspicious' : 'text-safe'
                      }`}>{scan.risk_score}</td>
                      <td className="py-3 pr-4 text-sm text-brand">{scan.confidence_score}%</td>
                      <td className="py-3 pr-4 text-slate-400 text-xs whitespace-nowrap">
                        {new Date(scan.created_at).toLocaleString()}
                      </td>
                      <td className="py-3 pr-5">
                        {scan.report_path ? (
                          <a href={getReport(scan.id)} className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-strong transition-colors">
                            <Icons.download className="w-3.5 h-3.5" /> PDF
                          </a>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
