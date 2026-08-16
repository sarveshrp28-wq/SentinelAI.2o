import { Icons } from './icons'
import { VerdictBadge, EmptyState } from './ui'

function timeAgo(dateStr) {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diff = Math.floor((now - then) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

const RISK_BAR = (risk) =>
  risk >= 60 ? 'bg-malicious' : risk >= 25 ? 'bg-suspicious' : 'bg-safe'

const TYPE_LABEL = {
  url: 'URL', message: 'Email', qr: 'QR', website: 'Website', password: 'Password'
}

export default function RecentScans({ scans = [] }) {
  return (
    <div className="card overflow-hidden">
      <header className="flex items-center justify-between px-5 py-4 border-b border-line">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-panel-alt border border-line text-slate-300">
            <Icons.history className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-white leading-tight">Recent Scans</h3>
            <p className="text-[11px] text-slate-400">Latest activity across all scanners</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-safe font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-safe animate-pulse" /> LIVE
        </span>
      </header>

      {scans.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={Icons.scan}
            title="No scans yet"
            message="Run your first scan to start building your threat intelligence history."
          />
        </div>
      ) : (
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm min-w-[680px]">
            <thead className="text-slate-400 border-b border-line text-[11px] uppercase tracking-wider">
              <tr>
                <th className="text-left py-3 pl-5 pr-4 font-semibold">ID</th>
                <th className="text-left py-3 pr-4 font-semibold">Type</th>
                <th className="text-left py-3 pr-4 font-semibold">Target</th>
                <th className="text-left py-3 pr-4 font-semibold">Verdict</th>
                <th className="text-left py-3 pr-4 font-semibold">Risk</th>
                <th className="text-left py-3 pr-4 font-semibold">Date</th>
                <th className="text-left py-3 pr-5 font-semibold">Report</th>
              </tr>
            </thead>
            <tbody>
              {scans.map((scan) => (
                <tr key={scan.id} className="border-b border-line/60 last:border-0 hover:bg-panel-alt/50 transition-colors">
                  <td className="py-3 pl-5 pr-4 font-mono text-slate-400">#{scan.id}</td>
                  <td className="py-3 pr-4">
                    <span className="badge-neutral">{TYPE_LABEL[scan.scan_type] || scan.scan_type}</span>
                  </td>
                  <td className="py-3 pr-4 max-w-[180px] truncate text-slate-300">{scan.target}</td>
                  <td className="py-3 pr-4"><VerdictBadge verdict={scan.verdict} /></td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2 w-24">
                      <div className="w-14 bg-base rounded-full h-1.5 overflow-hidden">
                        <div className={`h-full rounded-full ${RISK_BAR(scan.risk_score)}`} style={{ width: `${scan.risk_score}%` }} />
                      </div>
                      <span className="text-xs text-slate-400">{scan.risk_score}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-slate-400 whitespace-nowrap">{timeAgo(scan.created_at)}</td>
                  <td className="py-3 pr-5">
                    {scan.report_path ? (
                      <a href={`/api/scan/report/${scan.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-strong transition-colors">
                        <Icons.download className="w-3.5 h-3.5" /> PDF
                      </a>
                    ) : (
                      <span className="text-slate-500">—</span>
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
