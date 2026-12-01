import { useEffect, useMemo, useState } from 'react'
import { fetchHistory } from '../api'
import { domainFromTarget, relativeTime } from '../utils/analytics'
import { EmptyState, ErrorState, PageHeader, SectionCard, Skeleton, VerdictBadge } from './ui'
import { Icons } from './icons'

function normalizeFindings(scan) {
  let findings = []
  try {
    const parsed = JSON.parse(scan.findings_json || '[]')
    findings = Array.isArray(parsed) ? parsed : []
  } catch {
    findings = []
  }
  return findings.map((finding) => ({
    rule: finding.rule || 'finding',
    detail: finding.detail || 'No detail recorded',
    weight: Number(finding.weight) || 0
  }))
}

export default function Vulnerabilities({ onNavigate }) {
  const [scans, setScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const data = await fetchHistory(200)
        if (active) setScans(data.filter((scan) => scan.scan_type === 'website'))
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [])

  const findings = useMemo(() => scans.map((scan) => ({
    scan,
    domain: domainFromTarget(scan.target),
    items: normalizeFindings(scan)
  })).filter((item) => item.items.length > 0), [scans])

  const total = findings.reduce((sum, item) => sum + item.items.length, 0)
  const highWeight = findings.reduce((sum, item) => sum + item.items.filter((finding) => finding.weight >= 20).length, 0)

  if (error) return <div className="p-6 lg:p-8"><ErrorState message={error} /></div>

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Exposure Management"
        title="Vulnerabilities"
        description="Configuration findings captured by the website security analyzer."
        icon={Icons.bug}
        actions={onNavigate && <button type="button" onClick={() => onNavigate('website')} className="btn-primary"><Icons.globe className="h-4 w-4" /> Analyze website</button>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Website analyses', value: scans.length, icon: Icons.globe },
          { label: 'Total findings', value: total, icon: Icons.bug },
          { label: 'High-weight findings', value: highWeight, icon: Icons.alert }
        ].map((item) => (
          <div key={item.label} className="card flex items-center gap-3 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-suspicious/10 text-suspicious"><item.icon className="h-4 w-4" /></span>
            <div>
              <p className="text-xl font-bold text-strong">{loading ? <Skeleton className="h-6 w-10" /> : item.value}</p>
              <p className="text-[11px] text-slate-500">{item.label}</p>
            </div>
          </div>
        ))}
      </div>

      {loading ? <Skeleton className="h-80" /> : findings.length === 0 ? (
        <EmptyState
          icon={Icons.shieldCheck}
          title="No vulnerability findings stored"
          message="Website analyses with missing security headers or other findings will appear here."
          action={onNavigate && <button type="button" onClick={() => onNavigate('website')} className="btn-primary">Analyze a website</button>}
        />
      ) : (
        <div className="space-y-4">
          {findings.map((item) => (
            <SectionCard
              key={item.scan.id}
              title={item.domain}
              icon={Icons.globe}
              subtitle={`${item.items.length} finding${item.items.length === 1 ? '' : 's'} · ${relativeTime(item.scan.created_at)}`}
              actions={<><VerdictBadge verdict={item.scan.verdict} /><a href={`/api/scan/report/${item.scan.id}`} className="btn-ghost h-8 px-3 py-1 text-xs"><Icons.download className="h-3.5 w-3.5" /> PDF</a></>}
            >
              <ul className="space-y-2">
                {item.items.map((finding, index) => (
                  <li key={`${finding.rule}-${index}`} className="flex items-start gap-3 rounded-xl border border-line/60 bg-panel-alt/40 p-3">
                    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${finding.weight >= 20 ? 'bg-malicious/15 text-malicious' : 'bg-suspicious/15 text-suspicious'}`}>
                      <Icons.warn className="h-3 w-3" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-200">{finding.rule}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{finding.detail}</p>
                    </div>
                    <span className="badge-neutral">weight {finding.weight}</span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  )
}
