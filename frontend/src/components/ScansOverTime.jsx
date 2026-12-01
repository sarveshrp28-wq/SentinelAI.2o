import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts'
import { formatDay } from '../utils/analytics'
import { ChartTooltip, SectionCard } from './ui'
import { Icons } from './icons'

export default function ScansOverTime({ byDay = [], compact = false }) {
  const data = byDay.map((item) => ({
    date: formatDay(item.day),
    scans: Number(item.count) || 0,
    threats: Number(item.malicious) || 0
  }))
  const height = compact ? 170 : 230

  return (
    <SectionCard
      title="Scan Volume"
      icon={Icons.pulse}
      subtitle="Total scans and malicious findings by day"
      className="h-full"
    >
      {data.length === 0 ? (
        <div className={`flex items-center justify-center ${compact ? 'h-40' : 'h-[230px]'}`}>
          <p className="muted">No scan history yet.</p>
        </div>
      ) : (
        <div className="w-full" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 8, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 4" stroke="rgb(var(--line) / 0.18)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'rgb(var(--slate-400))' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'rgb(var(--slate-400))' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(var(--line) / 0.5)', strokeDasharray: '3 3' }} />
              <Line
                type="monotone" dataKey="scans" name="Scans" stroke="rgb(var(--brand))" strokeWidth={2.5}
                dot={{ fill: 'rgb(var(--panel))', stroke: 'rgb(var(--brand))', strokeWidth: 2, r: 3 }}
                activeDot={{ r: 5, fill: 'rgb(var(--brand))', stroke: 'rgb(var(--strong))' }}
              />
              <Line
                type="monotone" dataKey="threats" name="Threats" stroke="rgb(var(--malicious))" strokeWidth={2} strokeDasharray="5 3"
                dot={{ fill: 'rgb(var(--panel))', stroke: 'rgb(var(--malicious))', strokeWidth: 2, r: 3 }}
                activeDot={{ r: 5, fill: 'rgb(var(--malicious))', stroke: 'rgb(var(--strong))' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </SectionCard>
  )
}
