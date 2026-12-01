import { useCallback, useEffect, useState } from 'react'
import { fetchHistory, getReport } from '../api'
import { domainFromTarget, relativeTime, riskTone } from '../utils/analytics'
import { EmptyState, ErrorState, LoadingState, PageHeader, RiskBar, VerdictBadge } from './ui'
import { Icons } from './icons'

const VERDICT_FILTERS = [
  { id: 'all', label: 'All verdicts' },
  { id: 'malicious', label: 'Malicious' },
  { id: 'suspicious', label: 'Suspicious' },
  { id: 'safe', label: 'Safe' }
]

export default function Reports() {
  const [scans, setScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [filterVerdict, setFilterVerdict] = useState('all')

  const loadReports = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchHistory(50)
      setScans(data.filter((scan) => scan.report_path))
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadReports() }, [loadReports])

  const filtered = scans.filter((scan) => {
    if (filterVerdict !== 'all' && scan.verdict !== filterVerdict) return false
    if (search && !`${scan.scan_type} ${scan.target} ${domainFromTarget(scan.target)}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const clearFilters = () => {
    setSearch('')
    setFilterVerdict('all')
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Assurance"
        title="Security Reports"
        description="Downloadable PDF incident reports for scans with generated evidence files."
        icon={Icons.report}
      />

      {error && <ErrorState message={error} onRetry={loadReports} />}

      <div className="card p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Icons.search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reports by type, target or domain…"
              className="input pl-9"
              aria-label="Search reports"
            />
          </div>
          <select
            value={filterVerdict}
            onChange={(event) => setFilterVerdict(event.target.value)}
            className="select sm:w-auto"
            aria-label="Filter reports by verdict"
          >
            {VERDICT_FILTERS.map((filter) => <option key={filter.id} value={filter.id}>{filter.label}</option>)}
          </select>
          <button type="button" onClick={clearFilters} className="btn-ghost" disabled={!search && filterVerdict === 'all'}>
            <Icons.filter className="h-4 w-4" /> Reset
          </button>
        </div>
        <p className="mt-3 text-[11px] text-slate-500">{filtered.length} of {scans.length} reports</p>
      </div>

      {loading && <LoadingState label="Loading reports…" />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          icon={Icons.report}
          title={scans.length === 0 ? 'No reports available' : 'No matching reports'}
          message={scans.length === 0 ? 'Run a scan and a detailed PDF report will be generated and available here.' : 'Try a different search or verdict filter.'}
          action={scans.length > 0 && <button type="button" onClick={clearFilters} className="btn-ghost">Reset filters</button>}
        />
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="grid gap-4">
          {filtered.map((scan) => {
            const tone = riskTone(scan.risk_score)
            return (
              <article key={scan.id} className="card card-hover p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line/60 bg-panel-alt text-brand sm:flex">
                      <Icons.report className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="badge-neutral">{scan.scan_type}</span>
                        <VerdictBadge verdict={scan.verdict} />
                      </div>
                      <p className="mt-2 truncate text-sm font-semibold text-strong" title={scan.target}>{domainFromTarget(scan.target)}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-400" title={scan.target}>{scan.target}</p>
                      <p className="mt-1 text-[11px] text-slate-500" title={new Date(scan.created_at).toLocaleString()}>
                        Generated {relativeTime(scan.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex w-full flex-wrap items-end justify-between gap-4 sm:w-auto sm:min-w-[260px] sm:justify-end">
                    <div className="w-32 shrink-0">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Risk</span>
                        <span className={`text-sm font-bold ${tone.text}`}>{scan.risk_score}/100</span>
                      </div>
                      <RiskBar value={scan.risk_score} />
                    </div>
                    <a href={getReport(scan.id)} className="btn-primary shrink-0">
                      <Icons.download className="h-4 w-4" /> Download PDF
                    </a>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
