function timeAgo(dateStr) {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diff = Math.floor((now - then) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

const VERDICT_STYLES = {
  safe: 'bg-green-500/20 text-green-400',
  suspicious: 'bg-yellow-500/20 text-yellow-400',
  malicious: 'bg-red-500/20 text-red-400'
}

const RISK_BAR = (risk) =>
  risk > 70 ? 'bg-red-500' : risk > 30 ? 'bg-yellow-400' : 'bg-green-500'

const TYPE_LABEL = {
  url: 'URL',
  message: 'Email',
  qr: 'QR',
  website: 'Website',
  password: 'Password'
}

export default function RecentScans({ scans = [] }) {
  return (
    <div className="bg-[#111827] p-5 rounded-2xl border border-white/5">
      <div className="flex items-center gap-2 mb-4">
        <h2 className="text-lg font-semibold">Recent Scans</h2>
        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-gray-400 border-b border-white/10">
            <tr>
              <th className="text-left py-2 pr-2"></th>
              <th className="text-left py-2 pr-4">ID</th>
              <th className="text-left py-2 pr-4">Type</th>
              <th className="text-left py-2 pr-4">Target</th>
              <th className="text-left py-2 pr-4">Verdict</th>
              <th className="text-left py-2 pr-4">Risk</th>
              <th className="text-left py-2 pr-4">Date</th>
              <th className="text-left py-2">Report</th>
            </tr>
          </thead>
          <tbody>
            {scans.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-8 text-gray-500">
                  No scans yet.
                </td>
              </tr>
            ) : (
              scans.map((scan) => (
                <tr
                  key={scan.id}
                  className="border-b border-white/5 hover:bg-white/5 transition"
                >
                  <td className="py-3 pr-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full inline-block" />
                  </td>
                  <td className="py-3 pr-4 font-mono text-gray-300">#{scan.id}</td>
                  <td className="py-3 pr-4">
                    <span className="text-xs px-2 py-0.5 rounded bg-white/5 text-gray-300">
                      {TYPE_LABEL[scan.scan_type] || scan.scan_type}
                    </span>
                  </td>
                  <td className="py-3 pr-4 max-w-[140px] truncate text-gray-300">
                    {scan.target}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        VERDICT_STYLES[scan.verdict] || 'bg-white/5 text-gray-400'
                      }`}
                    >
                      {scan.verdict.charAt(0).toUpperCase() + scan.verdict.slice(1)}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="w-20 bg-white/10 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${RISK_BAR(scan.risk_score)}`}
                        style={{ width: `${scan.risk_score}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-gray-400 whitespace-nowrap">
                    {timeAgo(scan.created_at)}
                  </td>
                  <td className="py-3">
                    {scan.report_path ? (
                      <a
                        href={`/api/scan/report/${scan.id}`}
                        className="text-cyan-400 hover:underline text-xs"
                      >
                        View
                      </a>
                    ) : (
                      <span className="text-gray-600 text-xs">&mdash;</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
