import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import { Icons } from './icons'

const tooltipStyle = {
  backgroundColor: '#131E36',
  border: '1px solid rgba(148,163,184,0.38)',
  borderRadius: 10,
  fontSize: 12,
  color: '#E2E8F0',
  boxShadow: '0 12px 30px -12px rgba(0,0,0,0.6)'
}

export default function ScansOverTime({ byDay = [] }) {
  const data = byDay.map((d) => ({
    name: d.day,
    scans: d.count,
    threats: d.malicious ?? 0
  }))

  return (
    <div className="card p-5 h-full">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-panel-alt border border-line text-slate-300">
          <Icons.pulse className="w-4 h-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-white leading-tight">Scans Over Time</h3>
          <p className="text-[11px] text-slate-400">Total scans and threats · last 14 days</p>
        </div>
      </div>
      {data.length === 0 ? (
        <div className="h-[250px] flex items-center justify-center">
          <p className="muted">No scan data yet.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={data} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
            <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} allowDecimals={false} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} labelFormatter={(l) => `📅 ${l}`} cursor={{ stroke: 'rgba(148,163,184,0.3)' }} />
            <Line
              type="monotone" dataKey="scans" name="Scans" stroke="#22D3EE" strokeWidth={2.5}
              dot={{ fill: '#131E36', stroke: '#22D3EE', strokeWidth: 2, r: 3 }}
              activeDot={{ r: 5, fill: '#22D3EE', stroke: '#fff' }}
            />
            <Line
              type="monotone" dataKey="threats" name="Threats" stroke="#F87171" strokeWidth={2} strokeDasharray="5 3"
              dot={{ fill: '#131E36', stroke: '#F87171', strokeWidth: 2, r: 3 }}
              activeDot={{ r: 5, fill: '#F87171', stroke: '#fff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
