import { useState, useEffect, useRef, useCallback } from 'react'
import { fetchStats, fetchHistory } from '../api'
import { Icons } from './icons'
import { StatCard, ErrorState, LoadingState, RiskBar, EmptyState } from './ui'
import ScansOverTime from './ScansOverTime'
import VerdictBreakdown from './VerdictBreakdown'
import ScanTypes from './ScanTypes'
import RecentScans from './RecentScans'

const POLL_INTERVAL = 15000

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [scans, setScans] = useState([])
  const [error, setError] = useState(null)
  const intervalRef = useRef(null)

  const loadData = useCallback(async () => {
    try {
      const [s, h] = await Promise.all([fetchStats(), fetchHistory()])
      setStats(s)
      setScans(h)
      setError(null)
    } catch (e) {
      if (!stats) setError(e.message)
    }
  }, [stats])

  useEffect(() => {
    loadData()
    intervalRef.current = setInterval(loadData, POLL_INTERVAL)
    return () => clearInterval(intervalRef.current)
  }, [loadData])

  if (error) return <div className="p-6 lg:p-8"><ErrorState message={error} onRetry={loadData} /></div>
  if (!stats) return <div className="p-6 lg:p-8"><LoadingState label="Loading dashboard…" /></div>

  const totalScans = stats.total_scans || 0
  const threatsDetected = stats.by_verdict?.malicious || 0
  const suspiciousCount = stats.by_verdict?.suspicious || 0
  const safeCount = stats.by_verdict?.safe || 0
  const avgRisk = stats.avg_risk_score || 0

  const riskDist = scans.reduce((acc, s) => {
    const v = s.risk_score || 0
    const bucket = v >= 60 ? 'high' : v >= 25 ? 'medium' : 'low'
    acc[bucket] = (acc[bucket] || 0) + 1
    return acc
  }, { low: 0, medium: 0, high: 0 })
  const riskTotal = scans.length || 1

  return (
    <div className="p-6 lg:p-8 space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">Security Dashboard</h2>
          <p className="text-sm text-slate-400 mt-1">Live threat intelligence across all Safe Link Sentinel scanners.</p>
        </div>
        <div className="flex items-center gap-3 rounded-lg bg-panel border border-line-strong px-4 py-2.5">
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-slate-400">Avg Risk Score</p>
            <p className={`text-base font-bold ${avgRisk >= 60 ? 'text-malicious' : avgRisk >= 25 ? 'text-suspicious' : 'text-safe'}`}>
              {avgRisk}/100
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Scans" value={totalScans} accent="brand" icon={Icons.scan}
          sub={<span className="inline-flex items-center gap-1.5 text-[11px] text-safe font-medium"><span className="w-1.5 h-1.5 rounded-full bg-safe animate-pulse" />LIVE</span>}
        />
        <StatCard label="Threats Detected" value={threatsDetected} accent="malicious" icon={Icons.cross} />
        <StatCard label="Suspicious Results" value={suspiciousCount} accent="suspicious" icon={Icons.warn} />
        <StatCard label="Safe Results" value={safeCount} accent="safe" icon={Icons.check} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2"><ScansOverTime byDay={stats.by_day} /></div>
        <VerdictBreakdown byVerdict={stats.by_verdict} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ScanTypes byType={stats.by_type} />

        {/* Risk Distribution */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-panel-alt border border-line text-slate-300">
              <Icons.pulse className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-white leading-tight">Risk Distribution</h3>
              <p className="text-[11px] text-slate-500">Recent scans by risk band</p>
            </div>
          </div>
          {riskTotal > 1 ? (
            <div className="space-y-5">
              {[
                { key: 'low', label: 'Low Risk', color: 'bg-safe', count: riskDist.low },
                { key: 'medium', label: 'Medium Risk', color: 'bg-suspicious', count: riskDist.medium },
                { key: 'high', label: 'High Risk', color: 'bg-malicious', count: riskDist.high }
              ].map((b) => (
                <div key={b.key}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-slate-200 font-medium">{b.label}</span>
                    <span className="text-slate-300">
                      {b.count} <span className="text-slate-500">· {Math.round((b.count / riskTotal) * 100)}%</span>
                    </span>
                  </div>
                  <div className="w-full bg-base rounded-full h-2 overflow-hidden">
                    <div className={`h-full rounded-full ${b.color}`} style={{ width: `${(b.count / riskTotal) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted text-center py-6">Run scans to see the risk distribution.</p>
          )}
        </div>
      </div>

      {/* Recent scans */}
      <RecentScans scans={scans} />
    </div>
  )
}
