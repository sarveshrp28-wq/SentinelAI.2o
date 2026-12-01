import { useMemo, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts'
import { formatDay, relativeTime } from '../utils/analytics'
import { ChartTooltip, SectionCard } from './ui'
import { Icons } from './icons'

const WINDOWS = [
  { days: 7, label: '7d' },
  { days: 14, label: '14d' }
]

export default function NetworkActivityPanel({ byDay = [], scans = [], onNavigate }) {
  const [days, setDays] = useState(14)
  const chartData = useMemo(() => byDay.slice(-days).map((item) => ({
    date: formatDay(item.day),
    safe: Number(item.safe) || 0,
    suspicious: Number(item.suspicious) || 0,
    malicious: Number(item.malicious) || 0
  })), [byDay, days])

  const recentThreats = useMemo(() => scans.filter((scan) => scan.verdict !== 'safe').slice(0, 4), [scans])
  const totalEvents = chartData.reduce((sum, item) => sum + item.safe + item.suspicious + item.malicious, 0)

  return (
    <SectionCard
      title="Network Activity"
      icon={Icons.wifi}
      subtitle="Verdict activity from stored scan telemetry"
      actions={
        <div className="flex items-center gap-2">
          <span className="badge-neutral">{totalEvents} events</span>
          {onNavigate && (
            <button type="button" onClick={() => onNavigate('network')} className="icon-btn h-8 w-8" title="Open network view" aria-label="Open network view">
              <Icons.arrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      }
    >
      {chartData.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-line/60 bg-panel-alt text-slate-500">
            <Icons.activity className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-strong">No activity recorded</p>
          <p className="muted mt-1">Run a scan to populate the activity timeline.</p>
        </div>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-1">
            {WINDOWS.map((window) => (
              <button
                key={window.days}
                type="button"
                onClick={() => setDays(window.days)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  days === window.days ? 'bg-brand/10 text-brand' : 'text-slate-500 hover:text-strong'
                }`}
              >
                {window.label}
              </button>
            ))}
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barCategoryGap="28%">
                <CartesianGrid strokeDasharray="3 4" stroke="rgb(var(--line) / 0.18)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'rgb(var(--slate-400))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'rgb(var(--slate-400))' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(var(--line) / 0.08)' }} />
                <Legend wrapperStyle={{ fontSize: 10, color: 'rgb(var(--slate-400))' }} iconType="circle" iconSize={7} />
                <Bar dataKey="safe" name="Safe" stackId="verdict" fill="rgb(var(--safe))" radius={[0, 0, 4, 4]} />
                <Bar dataKey="suspicious" name="Suspicious" stackId="verdict" fill="rgb(var(--suspicious))" />
                <Bar dataKey="malicious" name="Malicious" stackId="verdict" fill="rgb(var(--malicious))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-line/60 bg-panel-alt/40 p-3">
          <div className="flex items-center gap-2">
            <Icons.clock className="h-4 w-4 text-suspicious" />
            <p className="text-xs font-semibold text-strong">Recent suspicious indicators</p>
          </div>
          <div className="mt-2 space-y-1.5">
            {recentThreats.length === 0 && <p className="text-[11px] text-slate-500">No suspicious results recorded.</p>}
            {recentThreats.map((scan) => (
              <div key={scan.id} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="max-w-[180px] truncate text-slate-300" title={scan.target}>{scan.target}</span>
                <span className={scan.verdict === 'malicious' ? 'text-malicious' : 'text-suspicious'}>
                  {scan.verdict} · {relativeTime(scan.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-line/60 bg-panel-alt/40 p-3">
          <div className="flex items-center gap-2">
            <Icons.network className="h-4 w-4 text-brand" />
            <p className="text-xs font-semibold text-strong">Signals not collected</p>
          </div>
          <ul className="mt-2 space-y-1.5 text-[11px] text-slate-500">
            <li>IP activity: no structured IP field is stored in scan history.</li>
            <li>Suspicious logins: this application has no authentication telemetry.</li>
            <li>Geo map: not rendered because no location data is available.</li>
          </ul>
        </div>
      </div>
    </SectionCard>
  )
}
