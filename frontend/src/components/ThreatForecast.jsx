import { useMemo, useState } from 'react'
import {
  CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from 'recharts'
import { buildForecast, trendSummary } from '../utils/analytics'
import { ChartTooltip, SectionCard } from './ui'
import { Icons } from './icons'

const RANGES = [
  { days: 7, label: '7 days' },
  { days: 14, label: '14 days' }
]

function ForecastLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
      <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-brand" />Total scans</span>
      <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-malicious" />Malicious</span>
      <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded border-t border-dashed" style={{ borderColor: 'rgb(var(--suspicious))' }} />Forecast</span>
    </div>
  )
}

export default function ThreatForecast({ byDay = [], onRefresh, refreshing }) {
  const [days, setDays] = useState(14)
  const window = useMemo(() => byDay.slice(-days), [byDay, days])
  const forecast = useMemo(() => buildForecast(window, 3), [window])
  const trend = useMemo(() => trendSummary(window), [window])
  const data = useMemo(() => [...forecast.actual, ...forecast.projected], [forecast])
  const firstProjected = forecast.projected[0]?.label
  const totalThreats = window.reduce((sum, item) => sum + (Number(item.malicious) || 0), 0)
  const peak = window.reduce((best, item) => (
    (Number(item.malicious) || 0) > (Number(best?.malicious) || 0) ? item : best
  ), null)

  const insightTitle = !forecast.enoughData
    ? 'Building forecast baseline'
    : trend?.direction === 'up'
      ? 'Threat activity is rising'
      : trend?.direction === 'down'
        ? 'Threat activity is easing'
        : 'Threat activity is stable'

  const insight = !forecast.enoughData
    ? 'At least four days of local scan history are required before a trend projection can be calculated.'
    : `${totalThreats} malicious result${totalThreats === 1 ? '' : 's'} recorded in the selected window. ${
      trend && trend.change !== 0
        ? `Threat volume is ${trend.direction} by ${Math.abs(trend.change)}% versus the first half of the window.`
        : 'Threat volume is consistent across the window.'
    } ${forecast.projected[0]?.threatForecast !== null && forecast.projected[0]?.threatForecast !== undefined
      ? `Projected malicious results for ${forecast.projected[0].label}: ${forecast.projected[0].threatForecast}.`
      : ''}`

  return (
    <SectionCard
      title="AI Threat Forecast"
      icon={Icons.spark}
      subtitle="Trend projection from local scan history"
      actions={
        <div className="flex items-center gap-2">
          <div className="hidden items-center rounded-lg border border-line/60 bg-panel-alt/60 p-0.5 sm:flex">
            {RANGES.map((range) => (
              <button
                key={range.days}
                type="button"
                onClick={() => setDays(range.days)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  days === range.days ? 'bg-brand/15 text-brand' : 'text-slate-400 hover:text-strong'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onRefresh} disabled={refreshing} className="icon-btn h-8 w-8" title="Refresh dashboard data" aria-label="Refresh dashboard data">
            <Icons.refresh className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      }
    >
      {data.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-line/60 bg-panel-alt text-slate-500">
            <Icons.pulse className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-strong">No dated scan activity yet</p>
          <p className="muted mt-1">Forecasts appear after your first scan.</p>
        </div>
      ) : (
        <>
          <ForecastLegend />
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 4" stroke="rgb(var(--line) / 0.18)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'rgb(var(--slate-400))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'rgb(var(--slate-400))' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(var(--line) / 0.5)', strokeDasharray: '3 3' }} />
                {firstProjected && <ReferenceLine x={firstProjected} stroke="rgb(var(--suspicious) / 0.5)" strokeDasharray="4 4" />}
                <Line type="monotone" dataKey="scans" name="Total scans" stroke="rgb(var(--brand))" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                <Line type="monotone" dataKey="threats" name="Malicious" stroke="rgb(var(--malicious))" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                <Line type="monotone" dataKey="scanForecast" name="Scan forecast" stroke="rgb(var(--brand))" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
                <Line type="monotone" dataKey="threatForecast" name="Threat forecast" stroke="rgb(var(--suspicious))" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-brand/25 bg-brand/10 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-brand">AI insight</p>
              <p className="mt-1 text-sm font-semibold text-strong">{insightTitle}</p>
            </div>
            <div className="rounded-xl border border-line/60 bg-panel-alt/40 p-3 sm:col-span-2">
              <p className="text-xs leading-relaxed text-slate-300">{insight}</p>
              <p className="mt-1 text-[10px] text-slate-500">
                {peak ? `Peak threat day: ${peak.day}. ` : ''}Projection uses a least-squares trend over stored scan results only.
              </p>
            </div>
          </div>
        </>
      )}
    </SectionCard>
  )
}
