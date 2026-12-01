import { useCallback, useEffect, useState } from 'react'
import { fetchHistory, getReport } from '../api'
import { domainFromTarget, relativeTime, riskTone } from '../utils/analytics'
import { EmptyState, ErrorState, LoadingState, PageHeader, VerdictBadge } from './ui'
import { Icons } from './icons'

const FILTERS = [
  { key: 'malicious', label: 'Malicious' },
  { key: 'suspicious', label: 'Suspicious' },
  { key: 'all', label: 'All threats' }
]

const FILTER_CLASS = {
  malicious: 'border-malicious/40 bg-malicious/15 text-malicious hover:bg-malicious/25 hover:text-malicious',
  suspicious: 'border-suspicious/40 bg-suspicious/15 text-suspicious hover:bg-suspicious/25 hover:text-suspicious',
  all: 'border-brand/40 bg-brand/15 text-brand hover:bg-brand/25 hover:text-brand'
}

export default function Alerts() {
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('malicious')
  const [search, setSearch] = useState('')

  const loadAlerts = useCallback(async () => {
    try {
      const data = await fetchHistory(200)
      setAlerts(data.filter((scan) => scan.verdict === 'malicious' || scan.verdict === 'suspicious'))
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAlerts()
    const interval = setInterval(loadAlerts, 30000)
    return () => clearInterval(interval)
  }, [loadAlerts])

  const maliciousCount = alerts.filter((alert) => alert.verdict === 'malicious').length
  const suspiciousCount = alerts.filter((alert) => alert.verdict === 'suspicious').length
  const counts = { malicious: maliciousCount, suspicious: suspiciousCount, all: alerts.length }

  const filtered = alerts.filter((alert) => {
    if (filter !== 'all' && alert.verdict !== filter) return false
    if (search && !`${alert.target} ${domainFromTarget(alert.target)} ${alert.rule || ''} ${alert.scan_type || ''}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const clearFilters = () => {
    setSearch('')
    setFilter('all')
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Monitoring"
        title="Threat Alerts"
        description="Detected malicious and suspicious activity across all scanners."
        icon={Icons.alert}
        actions={
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line/60 bg-panel-alt px-3 py-2 text-xs">
            <span className="h-2 w-2 rounded-full bg-safe animate-pulse" />
            <span className="font-semibold text-safe">Live</span>
            <span className="text-slate-600">·</span>
            <span className="font-semibold text-malicious">{maliciousCount} malicious</span>
            <span className="text-slate-600">·</span>
            <span className="font-semibold text-suspicious">{suspiciousCount} suspicious</span>
          </div>
        }
      />

      {error && <ErrorState message={error} onRetry={loadAlerts} />}

      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`btn-ghost ${filter === item.key ? FILTER_CLASS[item.key] : ''}`}
            >
              {item.label} ({counts[item.key]})
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Icons.search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search target, domain or rule…"
              className="input pl-9"
              aria-label="Search alerts"
            />
          </div>
          <button type="button" onClick={clearFilters} className="btn-ghost" disabled={!search && filter === 'all'}>
            <Icons.filter className="h-4 w-4" /> Reset
          </button>
        </div>
        <p className="mt-3 text-[11px] text-slate-500">{filtered.length} of {alerts.length} alerts shown</p>
      </div>

      {loading && <LoadingState label="Loading alerts…" />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          icon={alerts.length === 0 ? Icons.check : Icons.filter}
          title={alerts.length === 0 ? 'No security threats detected' : 'No matching alerts'}
          message={alerts.length === 0 ? 'All scans are currently clean.' : 'Try a different verdict filter or search term.'}
          action={
            alerts.length === 0
              ? <span className="badge-safe"><Icons.check className="h-3 w-3" /> All Clear</span>
              : <button type="button" onClick={clearFilters} className="btn-ghost">Reset filters</button>
          }
        />
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((alert) => {
            const tone = riskTone(alert.risk_score)
            const isMalicious = alert.verdict === 'malicious'
            return (
              <article
                key={alert.id}
                className={`card card-hover border-l-4 p-4 lg:p-5 ${isMalicious ? 'border-l-malicious' : 'border-l-suspicious'}`}
              >
                <div className="flex flex-wrap items-start gap-4">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    isMalicious ? 'bg-malicious/15 text-malicious' : 'bg-suspicious/15 text-suspicious'
                  }`}>
                    {isMalicious ? <Icons.cross className="h-5 w-5" /> : <Icons.warn className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <VerdictBadge verdict={alert.verdict} />
                      <span className="badge-neutral">{alert.scan_type}</span>
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold text-strong" title={alert.target}>{domainFromTarget(alert.target)}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-400" title={alert.target}>{alert.target}</p>
                    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
                      <span>Risk: <b className={tone.text}>{alert.risk_score}/100 · {tone.label}</b></span>
                      <span>Confidence: <b className="text-brand">{alert.confidence_score}%</b></span>
                      <span title={new Date(alert.created_at).toLocaleString()}>{relativeTime(alert.created_at)}</span>
                      {alert.report_path && (
                        <a href={getReport(alert.id)} className="inline-flex items-center gap-1 font-semibold text-brand transition-colors hover:text-brand-strong">
                          <Icons.download className="h-3.5 w-3.5" /> PDF report
                        </a>
                      )}
                    </div>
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
