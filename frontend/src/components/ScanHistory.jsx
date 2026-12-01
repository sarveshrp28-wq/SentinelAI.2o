import { useCallback, useEffect, useState } from 'react'
import { fetchHistory, getReport } from '../api'
import { domainFromTarget, relativeTime, riskTone } from '../utils/analytics'
import { EmptyState, ErrorState, LoadingState, PageHeader, VerdictBadge } from './ui'
import { Icons } from './icons'

const TYPE_ICON = {
  url: Icons.link, message: Icons.scan, qr: Icons.qr, website: Icons.globe, password: Icons.key
}

const VERDICT_FILTERS = [
  { id: 'all', label: 'All verdicts' },
  { id: 'malicious', label: 'Malicious' },
  { id: 'suspicious', label: 'Suspicious' },
  { id: 'safe', label: 'Safe' }
]

export default function ScanHistory({ searchTerm = '', searchToken = 0 }) {
  const [scans, setScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState(searchTerm)
  const [filterVerdict, setFilterVerdict] = useState('all')
  const [filterType, setFilterType] = useState('all')

  const loadHistory = useCallback(async () => {
    setLoading(true)
    try {
      setScans(await fetchHistory(200))
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadHistory() }, [loadHistory])

  useEffect(() => {
    setSearch(searchTerm)
  }, [searchTerm, searchToken])

  const filtered = scans.filter((scan) => {
    if (filterVerdict !== 'all' && scan.verdict !== filterVerdict) return false
    if (filterType !== 'all' && scan.scan_type !== filterType) return false
    if (search && !`${scan.target} ${domainFromTarget(scan.target)}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const types = ['all', ...new Set(scans.map((scan) => scan.scan_type))]

  const clearFilters = () => {
    setSearch('')
    setFilterVerdict('all')
    setFilterType('all')
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Audit Trail"
        title="Scan History"
        description="Every scan recorded by this installation, with filters and report downloads."
        icon={Icons.history}
      />

      {error && <ErrorState message={error} onRetry={loadHistory} />}

      <div className="card p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Icons.search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search targets or domains…"
              className="input pl-9"
              aria-label="Search scan history"
            />
          </div>
          <select value={filterVerdict} onChange={(event) => setFilterVerdict(event.target.value)} className="select sm:w-auto" aria-label="Filter by verdict">
            {VERDICT_FILTERS.map((filter) => <option key={filter.id} value={filter.id}>{filter.label}</option>)}
          </select>
          <select value={filterType} onChange={(event) => setFilterType(event.target.value)} className="select sm:w-auto" aria-label="Filter by scan type">
            {types.map((type) => <option key={type} value={type}>{type === 'all' ? 'All types' : type}</option>)}
          </select>
          <button type="button" onClick={clearFilters} className="btn-ghost" disabled={!search && filterVerdict === 'all' && filterType === 'all'}>
            <Icons.filter className="h-4 w-4" /> Reset
          </button>
        </div>
        <p className="mt-3 text-[11px] text-slate-500">{filtered.length} of {scans.length} results</p>
      </div>

      {loading && <LoadingState label="Loading scan history…" />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          icon={Icons.history}
          title={scans.length === 0 ? 'No scans yet' : 'No matches'}
          message={scans.length === 0 ? 'Scanned URLs, messages, QR codes and websites will appear here.' : 'Try a different search or reset the filters.'}
          action={scans.length > 0 && <button type="button" onClick={clearFilters} className="btn-ghost">Reset filters</button>}
        />
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-line/60 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 pl-5 pr-4 text-left font-semibold">Type</th>
                  <th className="px-4 py-3 text-left font-semibold">Target</th>
                  <th className="px-4 py-3 text-left font-semibold">Verdict</th>
                  <th className="px-4 py-3 text-left font-semibold">Risk</th>
                  <th className="px-4 py-3 text-left font-semibold">Confidence</th>
                  <th className="px-4 py-3 text-left font-semibold">Date</th>
                  <th className="py-3 pl-4 pr-5 text-left font-semibold">Report</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((scan) => {
                  const Icon = TYPE_ICON[scan.scan_type] || Icons.scan
                  const tone = riskTone(scan.risk_score)
                  return (
                    <tr key={scan.id} className="border-b border-line/40 transition-colors last:border-0 hover:bg-panel-alt/40">
                      <td className="py-3 pl-5 pr-4">
                        <span className="inline-flex items-center gap-2 text-slate-300"><Icon className="h-4 w-4 text-slate-500" /> {scan.scan_type}</span>
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3 text-xs text-slate-300" title={scan.target}>{scan.target}</td>
                      <td className="px-4 py-3"><VerdictBadge verdict={scan.verdict} /></td>
                      <td className={`px-4 py-3 text-sm font-semibold ${tone.text}`}>{scan.risk_score}</td>
                      <td className="px-4 py-3 text-sm text-brand">{scan.confidence_score}%</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{relativeTime(scan.created_at)}</td>
                      <td className="py-3 pl-4 pr-5">
                        {scan.report_path ? (
                          <a href={getReport(scan.id)} className="inline-flex items-center gap-1 text-xs font-semibold text-brand transition-colors hover:text-brand-strong">
                            <Icons.download className="h-3.5 w-3.5" /> PDF
                          </a>
                        ) : <span className="text-slate-600">—</span>}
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
