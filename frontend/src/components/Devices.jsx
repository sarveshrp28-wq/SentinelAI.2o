import { useEffect, useState } from 'react'
import { fetchHistory } from '../api'
import ConnectedSystems from './ConnectedSystems'
import { ErrorState, PageHeader, Skeleton } from './ui'
import { Icons } from './icons'
import { summarizeSystems } from '../utils/analytics'

export default function Devices({ onNavigate }) {
  const [scans, setScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const data = await fetchHistory(200)
        if (active) setScans(data)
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

  const systems = summarizeSystems(scans)
  const endpoints = systems.filter((item) => item.types.includes('Endpoint capture'))
  const services = systems.filter((item) => item.types.includes('Cloud service'))
  const atRisk = systems.filter((item) => item.worstVerdict === 'malicious')

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Asset View"
        title="Connected Systems"
        description="Workloads, web targets and endpoint captures inferred from existing scan targets."
        icon={Icons.server}
        actions={onNavigate && <button type="button" onClick={() => onNavigate('scanner')} className="btn-primary"><Icons.scan className="h-4 w-4" /> Scan target</button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Tracked systems', value: systems.length, icon: Icons.server },
          { label: 'Endpoint captures', value: endpoints.length, icon: Icons.monitor },
          { label: 'Cloud / web services', value: services.length, icon: Icons.cloud },
          { label: 'Systems at risk', value: atRisk.length, icon: Icons.alert }
        ].map((item) => (
          <div key={item.label} className="card flex items-center gap-3 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/10 text-brand"><item.icon className="h-4 w-4" /></span>
            <div>
              <p className="text-xl font-bold text-strong">{loading ? <Skeleton className="h-6 w-10" /> : item.value}</p>
              <p className="text-[11px] text-slate-500">{item.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-brand/25 bg-brand/10 p-4 text-xs leading-relaxed text-slate-300">
        <Icons.help className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <p>
          This view does not perform device discovery. Each row is a unique target already present in scan history,
          with its score derived from that target's own scans. Unavailable fields are never inferred.
        </p>
      </div>

      {loading ? <Skeleton className="h-96" /> : <ConnectedSystems scans={scans} onNavigate={onNavigate} />}
    </div>
  )
}
