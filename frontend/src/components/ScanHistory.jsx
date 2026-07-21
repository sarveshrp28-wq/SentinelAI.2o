import { useState, useEffect } from 'react'
import { fetchHistory, getReport } from '../api'

export default function ScanHistory() {
  const [scans, setScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [filterVerdict, setFilterVerdict] = useState('all')
  const [filterType, setFilterType] = useState('all')

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const data = await fetchHistory(200)
        setScans(data)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    loadHistory()
  }, [])

  const getVerdictColor = (verdict) => {
    switch (verdict) {
      case 'malicious': return 'text-red-400'
      case 'suspicious': return 'text-yellow-400'
      case 'safe': return 'text-green-400'
      default: return 'text-gray-400'
    }
  }

  const getVerdictBg = (verdict) => {
    switch (verdict) {
      case 'malicious': return 'bg-red-500/20'
      case 'suspicious': return 'bg-yellow-500/20'
      case 'safe': return 'bg-green-500/20'
      default: return 'bg-gray-500/20'
    }
  }

  const getScanTypeEmoji = (type) => {
    const emojis = { url: '🔗', message: '💬', qr: '📱', website: '🌐', password: '🔐' }
    return emojis[type] || '📊'
  }

  const filtered = scans.filter((s) => {
    if (filterVerdict !== 'all' && s.verdict !== filterVerdict) return false
    if (filterType !== 'all' && s.scan_type !== filterType) return false
    if (search && !s.target?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const verdicts = ['all', ...new Set(scans.map((s) => s.verdict))]
  const types = ['all', ...new Set(scans.map((s) => s.scan_type))]

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Scan History</h2>

      {/* Filters */}
      <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="🔍 Search targets..."
              className="w-full bg-[#0B1220] border border-[#2D5A8C] rounded px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-green-500 text-sm"
            />
          </div>
          <select
            value={filterVerdict}
            onChange={(e) => setFilterVerdict(e.target.value)}
            className="bg-[#0B1220] border border-[#2D5A8C] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500"
          >
            {verdicts.map((v) => (
              <option key={v} value={v}>{v === 'all' ? 'All Verdicts' : v}</option>
            ))}
          </select>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-[#0B1220] border border-[#2D5A8C] rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500"
          >
            {types.map((t) => (
              <option key={t} value={t}>{t === 'all' ? 'All Types' : t}</option>
            ))}
          </select>
          <span className="text-xs text-gray-400">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      {loading && <p className="text-gray-400">Loading scan history...</p>}
      {error && <p className="text-red-400">Error: {error}</p>}

      {!loading && filtered.length === 0 && (
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 text-center text-gray-400">
          {scans.length === 0 ? 'No scans found' : 'No scans match your filters'}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#2D5A8C]">
                <th className="text-left py-3 px-4 text-gray-400 font-semibold text-xs">Type</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold text-xs">Target</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold text-xs">Verdict</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold text-xs">Risk</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold text-xs">Confidence</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold text-xs">Date</th>
                <th className="text-left py-3 px-4 text-gray-400 font-semibold text-xs">Report</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((scan, i) => (
                <tr key={scan.id || i} className="border-b border-[#1F3A5F] hover:bg-[#1F3A5F]/30 transition">
                  <td className="py-3 px-4 text-sm">
                    {getScanTypeEmoji(scan.scan_type)} {scan.scan_type}
                  </td>
                  <td className="py-3 px-4 text-gray-300 text-sm truncate max-w-[200px]" title={scan.target}>
                    {scan.target?.substring(0, 60)}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${getVerdictBg(scan.verdict)} ${getVerdictColor(scan.verdict)}`}>
                      {scan.verdict?.toUpperCase()}
                    </span>
                  </td>
                  <td className={`py-3 px-4 text-sm font-medium ${getVerdictColor(scan.verdict)}`}>
                    {scan.risk_score}
                  </td>
                  <td className="py-3 px-4 text-sm text-blue-400">
                    {scan.confidence_score}%
                  </td>
                  <td className="py-3 px-4 text-gray-400 text-xs whitespace-nowrap">
                    {new Date(scan.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    {scan.report_path && (
                      <a href={getReport(scan.id)} className="text-blue-400 hover:text-blue-300 text-xs">
                        ⬇ PDF
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}