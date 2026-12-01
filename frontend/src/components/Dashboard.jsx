import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchHealth, fetchHistory, fetchStats } from '../api'
import { DashboardSkeleton, ErrorState, PageHeader, StatCard } from './ui'
import { Icons } from './icons'
import SystemHealth from './SystemHealth'
import ThreatForecast from './ThreatForecast'
import ConnectedSystems from './ConnectedSystems'
import NetworkActivityPanel from './NetworkActivityPanel'
import ScansOverTime from './ScansOverTime'
import VerdictBreakdown from './VerdictBreakdown'
import ScanTypes from './ScanTypes'
import RecentScans from './RecentScans'

const REFRESH_INTERVAL = 30000

export default function Dashboard({ onNavigate }) {
  const [stats, setStats] = useState(null)
  const [scans, setScans] = useState([])
  const [health, setHealth] = useState(null)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const loadedRef = useRef(false)

  const loadData = useCallback(async () => {
    setRefreshing(true)
    try {
      const [statsResult, historyResult] = await Promise.allSettled([fetchStats(), fetchHistory(100)])
      if (statsResult.status === 'fulfilled') {
        setStats(statsResult.value)
        loadedRef.current = true
        setError(null)
      } else if (!loadedRef.current) {
        setError(statsResult.reason?.message || 'Failed to load dashboard data')
      }
      if (historyResult.status === 'fulfilled') setScans(historyResult.value)
    } finally {
      setRefreshing(false)
    }
  }, [])

  const loadHealth = useCallback(async () => {
    try {
      setHealth(await fetchHealth())
    } catch {
      setHealth((current) => current || { services: [], overall: 'degraded' })
    }
  }, [])

  useEffect(() => {
    loadData()
    loadHealth()
    const dataInterval = window.setInterval(loadData, REFRESH_INTERVAL)
    const healthInterval = window.setInterval(loadHealth, 60000)
    return () => {
      window.clearInterval(dataInterval)
      window.clearInterval(healthInterval)
    }
  }, [loadData, loadHealth])

  if (error && !stats) {
    return <div className="p-6 lg:p-8"><ErrorState message={error} onRetry={loadData} /></div>
  }
  if (!stats) return <DashboardSkeleton />

  const byVerdict = stats.by_verdict || {}
  const totalScans = stats.total_scans || 0
  const malicious = byVerdict.malicious || 0
  const suspicious = byVerdict.suspicious || 0
  const safe = byVerdict.safe || 0
  const avgRisk = Number(stats.avg_risk_score) || 0
  const securityScore = Math.max(0, Math.round(100 - avgRisk))
  const critical = Number(stats.critical_count) || scans.filter((scan) => scan.verdict === 'malicious' && scan.risk_score >= 80).length
  const vulnerabilities = Number(stats.vulnerability_findings) || 0
  const activeTargets = Number(stats.distinct_targets) || new Set(scans.map((scan) => scan.target)).size

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Security Operations"
        title="Command Center"
        description="Live posture overview from local Safe Link Sentinel scan telemetry."
        icon={Icons.dashboard}
        actions={
          <>
            <button type="button" onClick={loadData} disabled={refreshing} className="btn-ghost" title="Refresh dashboard data">
              <Icons.refresh className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{refreshing ? 'Refreshing' : 'Refresh'}</span>
            </button>
            {onNavigate && (
              <button type="button" onClick={() => onNavigate('scanner')} className="btn-primary">
                <Icons.scan className="h-4 w-4" /> New scan
              </button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total scans" value={totalScans} icon={Icons.scan} accent="brand" sub={<span className="badge-safe">Local</span>} />
        <StatCard label="Threats detected" value={malicious} icon={Icons.cross} accent="malicious" />
        <StatCard label="Critical detections" value={critical} icon={Icons.alert} accent="malicious" />
        <StatCard label="Vulnerability findings" value={vulnerabilities} icon={Icons.bug} accent="suspicious" />
        <StatCard label="Active targets" value={activeTargets} icon={Icons.server} accent="brand" />
        <StatCard label="Security score" value={`${securityScore}/100`} icon={Icons.shieldCheck} accent={securityScore >= 70 ? 'safe' : securityScore >= 40 ? 'suspicious' : 'malicious'} />
      </div>

      <SystemHealth health={health} loading={!health} />

      <ThreatForecast byDay={stats.by_day || []} onRefresh={loadData} refreshing={refreshing} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2"><ConnectedSystems scans={scans} onNavigate={onNavigate} /></div>
        <VerdictBreakdown byVerdict={byVerdict} total={totalScans} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <NetworkActivityPanel byDay={stats.by_day || []} scans={scans} onNavigate={onNavigate} />
        </div>
        <div className="space-y-6">
          <ScanTypes byType={stats.by_type || {}} />
          <ScansOverTime byDay={stats.by_day || []} compact />
        </div>
      </div>

      <RecentScans scans={scans} />

      <p className="text-center text-[11px] text-slate-500">
        All figures are computed from this installation's stored scan results. No external threat feed is used.
      </p>

      <div className="sr-only">
        Safe results: {safe} · Suspicious results: {suspicious} · Malicious results: {malicious}
      </div>
    </div>
  )
}
