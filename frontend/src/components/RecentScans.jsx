import { relativeTime, riskTone } from '../utils/analytics'
import { EmptyState, RiskBar, SectionCard, VerdictBadge } from './ui'
import { Icons } from './icons'

const TYPE_LABEL = {
  url: 'URL', message: 'Email', qr: 'QR', website: 'Website', password: 'Password'
}

export default function RecentScans({ scans = [] }) {
  return (
    <SectionCard
      title="Recent Scans"
      icon={Icons.history}
      subtitle="Latest activity across all scanners"
      actions={<span className="badge-safe"><span className="h-1.5 w-1.5 rounded-full bg-safe" /> Live</span>}
      bodyClassName={scans.length ? 'p-0' : ''}
    >
      {scans.length === 0 ? (
        <EmptyState
          icon={Icons.scan}
          title="No scans yet"
          message="Run your first scan to start building your threat intelligence history."
        />
      ) : (
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="border-b border-line/60 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 pl-5 pr-4 text-left font-semibold">ID</th>
                <th className="px-4 py-3 text-left font-semibold">Type</th>
                <th className="px-4 py-3 text-left font-semibold">Target</th>
                <th className="px-4 py-3 text-left font-semibold">Verdict</th>
                <th className="px-4 py-3 text-left font-semibold">Risk</th>
                <th className="px-4 py-3 text-left font-semibold">Date</th>
                <th className="py-3 pl-4 pr-5 text-left font-semibold">Report</th>
              </tr>
            </thead>
            <tbody>
              {scans.slice(0, 12).map((scan) => {
                const tone = riskTone(scan.risk_score)
                return (
                  <tr key={scan.id} className="border-b border-line/40 transition-colors last:border-0 hover:bg-panel-alt/40">
                    <td className="py-3 pl-5 pr-4 font-mono text-xs text-slate-500">#{scan.id}</td>
                    <td className="px-4 py-3"><span className="badge-neutral">{TYPE_LABEL[scan.scan_type] || scan.scan_type}</span></td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-slate-300" title={scan.target}>{scan.target}</td>
                    <td className="px-4 py-3"><VerdictBadge verdict={scan.verdict} /></td>
                    <td className="px-4 py-3">
                      <div className="flex w-24 items-center gap-2">
                        <RiskBar value={scan.risk_score} className="w-14" />
                        <span className={`text-xs font-semibold ${tone.text}`}>{scan.risk_score}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{relativeTime(scan.created_at)}</td>
                    <td className="py-3 pl-4 pr-5">
                      {scan.report_path ? (
                        <a href={`/api/scan/report/${scan.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-brand transition-colors hover:text-brand-strong">
                          <Icons.download className="h-3.5 w-3.5" /> PDF
                        </a>
                      ) : <span className="text-slate-600">—</span>}
                    </td>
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
