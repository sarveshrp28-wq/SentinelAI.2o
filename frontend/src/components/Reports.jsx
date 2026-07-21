import { useState, useEffect } from 'react'
import { fetchHistory, getReport } from '../api'

export default function Reports() {
  const [scans, setScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadReports = async () => {
      try {
        const data = await fetchHistory(50)
        const withReports = data.filter(s => s.report_path)
        setScans(withReports)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    loadReports()
  }, [])

  const getVerdictColor = (verdict) => {
    switch (verdict) {
      case 'malicious':
        return 'bg-red-500/20 border-red-500/50'
      case 'suspicious':
        return 'bg-yellow-500/20 border-yellow-500/50'
      case 'safe':
        return 'bg-green-500/20 border-green-500/50'
      default:
        return 'bg-gray-500/20 border-gray-500/50'
    }
  }

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Reports</h2>

      {loading && <p className="text-gray-400">Loading reports...</p>}
      {error && <p className="text-red-400">Error: {error}</p>}

      {!loading && scans.length === 0 && (
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 text-center text-gray-400">
          No reports available
        </div>
      )}

      {!loading && scans.length > 0 && (
        <div className="grid gap-4">
          {scans.map((scan, i) => (
            <div key={i} className={`border rounded-lg p-4 ${getVerdictColor(scan.verdict)}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-white">{scan.scan_type.toUpperCase()} - {scan.verdict.toUpperCase()}</h3>
                  <p className="text-sm text-gray-300 mt-1 truncate">{scan.target}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(scan.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-4 items-center">
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Risk Score</p>
                    <p className="text-lg font-bold text-orange-400">{scan.risk_score}</p>
                  </div>
                  <a
                    href={getReport(scan.id)}
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded text-sm font-semibold transition"
                  >
                    Download PDF
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
