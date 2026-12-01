import { useMemo, useState } from 'react'
import { domainFromTarget, relativeTime, riskTone, summarizeSystems } from '../utils/analytics'
import { EmptyState, RiskBar, SectionCard, VerdictBadge } from './ui'
import { Icons } from './icons'

const FILTERS = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'cloud', label: 'Cloud / servers', match: (system) => system.types.includes('Cloud service') },
  { id: 'endpoints', label: 'Endpoint captures', match: (system) => system.types.includes('Endpoint capture') },
  { id: 'web', label: 'Web targets', match: (system) => system.types.includes('Web target') }
]

function findingsByDomain(scans) {
  const map = new Map()
  scans.filter((scan) => scan.scan_type === 'website').forEach((scan) => {
    const domain = domainFromTarget(scan.target)
    let findings = []
    try {
      const parsed = JSON.parse(scan.findings_json || '[]')
      findings = Array.isArray(parsed) ? parsed : []
    } catch {
      findings = []
    }
    map.set(domain, Math.max(map.get(domain) || 0, findings.length))
  })
  return map
}

export default function ConnectedSystems({ scans = [], onNavigate }) {
  const [filter, setFilter] = useState('all')
  const systems = useMemo(() => summarizeSystems(scans), [scans])
  const findings = useMemo(() => findingsByDomain(scans), [scans])
  const visible = systems.filter((system) => FILTERS.find((item) => item.id === filter)?.match(system))
  const counts = {
    cloud: systems.filter((item) => item.types.includes('Cloud service')).length,
    endpoints: systems.filter((item) => item.types.includes('Endpoint capture')).length,
    web: systems.filter((item) => item.types.includes('Web target')).length
  }

  return (
    <SectionCard
      title="Connected Systems"
      icon={Icons.server}
      subtitle="Targets derived from stored scan history"
      actions={
        <div className="flex items-center gap-1.5">
          <span className="badge-neutral">{systems.length} tracked</span>
          {onNavigate && (
            <button type="button" onClick={() => onNavigate('devices')} className="icon-btn h-8 w-8" title="Open connected systems" aria-label="Open connected systems">
              <Icons.arrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      }
    >
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: 'Cloud / servers', value: counts.cloud, icon: Icons.cloud },
          { label: 'Devices', value: counts.endpoints, icon: Icons.monitor },
          { label: 'Web targets', value: counts.web, icon: Icons.globe },
          { label: 'Hardening gaps', value: Array.from(findings.values()).reduce((a, b) => a + b, 0), icon: Icons.bug }
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2.5 rounded-xl border border-line/60 bg-panel-alt/40 p-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/10 text-brand"><item.icon className="h-4 w-4" /></span>
            <div className="min-w-0">
              <p className="text-base font-bold leading-none text-strong">{item.value}</p>
              <p className="mt-1 truncate text-[10px] text-slate-500">{item.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              filter === item.id ? 'border-brand/40 bg-brand/10 text-brand' : 'border-line/60 bg-panel-alt/40 text-slate-400 hover:text-strong'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Icons.server}
          title="No connected systems tracked"
          message="Systems appear here after a scan. This view is derived from scan targets, not device discovery."
          action={onNavigate && <button type="button" onClick={() => onNavigate('scanner')} className="btn-primary">Run a scan</button>}
        />
      ) : (
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-line/60 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 pl-2 pr-4 text-left font-semibold">System</th>
                <th className="px-4 py-3 text-left font-semibold">Type</th>
                <th className="px-4 py-3 text-left font-semibold">Scans</th>
                <th className="px-4 py-3 text-left font-semibold">Security score</th>
                <th className="px-4 py-3 text-left font-semibold">Severity</th>
                <th className="px-4 py-3 text-left font-semibold">Hardening</th>
                <th className="py-3 pl-4 pr-2 text-left font-semibold">Last seen</th>
              </tr>
            </thead>
            <tbody>
              {visible.slice(0, 10).map((system) => {
                const tone = riskTone(system.worstRisk)
                const gapCount = findings.get(system.id) || 0
                return (
                  <tr key={system.id} className="border-b border-line/40 transition-colors last:border-0 hover:bg-panel-alt/40">
                    <td className="py-3 pl-2 pr-4">
                      <p className="max-w-[220px] truncate font-semibold text-slate-200" title={system.id}>{system.id}</p>
                      <p className="text-[10px] text-slate-500">{system.safe} safe · {system.suspicious} suspicious · {system.malicious} malicious</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">{system.types.slice(0, 2).join(', ')}</td>
                    <td className="px-4 py-3 text-slate-300">{system.scans}</td>
                    <td className="px-4 py-3">
                      <div className="flex w-28 items-center gap-2">
                        <RiskBar value={system.avgRisk} className="flex-1" />
                        <span className={`text-xs font-bold ${tone.text}`}>{system.securityScore}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><VerdictBadge verdict={system.worstVerdict} /></td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {gapCount > 0 ? <span className="text-suspicious">{gapCount} finding{gapCount === 1 ? '' : 's'}</span> : 'Not tracked'}
                    </td>
                    <td className="py-3 pl-4 pr-2 text-xs text-slate-500">{relativeTime(system.lastSeen)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  )
}
