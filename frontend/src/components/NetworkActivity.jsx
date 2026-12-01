import { useEffect, useState } from 'react'
import { fetchHistory, fetchStats } from '../api'
import NetworkActivityPanel from './NetworkActivityPanel'
import { EmptyState, ErrorState, PageHeader, Skeleton, VerdictBadge } from './ui'
import { Icons } from './icons'
import { relativeTime } from '../utils/analytics'

export default function NetworkActivity({ onNavigate }) {
  const [scans, setScans] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const [history, aggregate] = await Promise.all([fetchHistory(200), fetchStats()])
        if (active) {
          setScans(history)
          setStats(aggregate)
        }
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [])

  if (error) return <div className="p-6 lg:p-8"><ErrorState message={error} /></div>

  const threatEvents = scans.filter((scan) => scan.verdict !== 'safe')

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Telemetry"
        title="Network Activity"
        description="Daily verdict activity and recent threat events from local scan records."
        icon={Icons.wifi}
        actions={onNavigate && <button type="button" onClick={() => onNavigate('alerts')} className="btn-ghost"><Icons.alert className="h-4 w-4" /> View alerts</button>}
      />

      {loading ? <Skeleton className="h-96" /> : (
        <NetworkActivityPanel byDay={stats?.by_day || []} scans={scans} />
      )}

      <section className="card overflow-hidden">
        <header className="flex items-center justify-between border-b border-line/60 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-strong">Threat event stream</h3>
            <p className="text-[11px] text-slate-500">Most recent non-safe results</p>
          </div>
          <span className="badge-malicious">{threatEvents.length} events</span>
        </header>
        {threatEvents.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Icons.check} title="No threat events" message="All stored results are currently classified as safe." />
          </div>
        ) : (
          <div className="divide-y divide-line/40">
            {threatEvents.slice(0, 20).map((scan) => (
              <div key={scan.id} className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-panel-alt/40">
                <span className={`h-2 w-2 shrink-0 rounded-full ${scan.verdict === 'malicious' ? 'bg-malicious' : 'bg-suspicious'}`} />
                <span className="min-w-0 flex-1 truncate text-sm text-slate-300" title={scan.target}>{scan.target}</span>
                <span className="hidden text-xs text-slate-500 sm:block">{scan.scan_type} · risk {scan.risk_score}</span>
                <VerdictBadge verdict={scan.verdict} />
                <span className="hidden w-20 text-right text-xs text-slate-500 md:block">{relativeTime(scan.created_at)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="text-center text-[11px] text-slate-500">
        IP addresses, login attempts and geographic locations are not stored by this application and are not shown.
      </p>
    </div>
  )
}
