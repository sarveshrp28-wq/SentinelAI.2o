import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip, SectionCard } from './ui'
import { Icons } from './icons'

const LABEL_MAP = {
  url: 'URL',
  message: 'Email',
  qr: 'QR',
  website: 'Website',
  password: 'Password'
}

export default function ScanTypes({ byType = {} }) {
  const data = Object.entries(byType).map(([key, value]) => ({
    name: LABEL_MAP[key] || key.charAt(0).toUpperCase() + key.slice(1),
    value: Number(value) || 0
  }))

  return (
    <SectionCard title="Scan Coverage" icon={Icons.layers} subtitle="Breakdown by scanner">
      {data.length === 0 ? (
        <div className="flex h-48 items-center justify-center">
          <p className="muted">No scan types recorded.</p>
        </div>
      ) : (
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 4" stroke="rgb(var(--line) / 0.18)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'rgb(var(--slate-400))' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'rgb(var(--slate-400))' }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(var(--line) / 0.08)' }} />
              <Bar dataKey="value" name="Scans" fill="rgb(var(--brand))" radius={[6, 6, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </SectionCard>
  )
}
