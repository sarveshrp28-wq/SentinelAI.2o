import { useState, useEffect, useRef, useCallback } from 'react'
import { fetchStats, fetchHistory } from '../api'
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

  if (error) {
    return (
      <div className="p-6 min-h-screen bg-[#0B1220] text-red-400 flex items-center justify-center">
        <p>Failed to load dashboard data: {error}</p>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="p-6 min-h-screen bg-[#0B1220] text-gray-400 flex items-center justify-center">
        <p>Loading dashboard...</p>
      </div>
    )
  }

  const totalScans = stats.total_scans || 0
  const threatsDetected = stats.by_verdict?.malicious || 0
  const safeCount = stats.by_verdict?.safe || 0
  const suspiciousCount = stats.by_verdict?.suspicious || 0
  const avgRisk = stats.avg_risk_score || 0

  const statCards = [
    { label: 'Total Scans', value: totalScans, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/50' },
    { label: 'Threats Detected', value: threatsDetected, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/50' },
    { label: 'Suspicious', value: suspiciousCount, color: 'text-yellow-400', bg: 'bg-yellow-500/20', border: 'border-yellow-500/50' },
    { label: 'Safe', value: safeCount, color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/50' },
  ]

  return (
    <div className="p-6 space-y-6 bg-[#0B1220] min-h-screen text-white">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse" />
          <span className="text-xs text-gray-400 font-mono">LIVE · updating every 15s</span>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Average Risk Score</p>
          <p className={`text-lg font-bold ${avgRisk >= 60 ? 'text-red-400' : avgRisk >= 25 ? 'text-yellow-400' : 'text-green-400'}`}>
            {avgRisk}/100
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className={`${card.bg} ${card.border} border rounded-lg p-5 text-center`}>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
            <p className="text-xs text-gray-400 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ScansOverTime byDay={stats.by_day} />
        <VerdictBreakdown byVerdict={stats.by_verdict} />
        <ScanTypes byType={stats.by_type} />
      </div>

      {/* Recent Scans Table */}
      <RecentScans scans={scans} />
    </div>
  )
}