import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Icons } from './icons'

const LABEL_MAP = {
  url: 'URL',
  message: 'Email',
  qr: 'QR',
  website: 'Website',
  password: 'Password'
}

const tooltipStyle = {
  backgroundColor: '#131E36',
  border: '1px solid rgba(148,163,184,0.38)',
  borderRadius: 10,
  fontSize: 12,
  color: '#E2E8F0',
  boxShadow: '0 12px 30px -12px rgba(0,0,0,0.6)'
}

export default function ScanTypes({ byType = {} }) {
  const data = Object.entries(byType).map(([key, value]) => ({
    name: LABEL_MAP[key] || key.charAt(0).toUpperCase() + key.slice(1),
    value
  }))

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-panel-alt border border-line text-slate-300">
          <Icons.scan className="w-4 h-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-white leading-tight">Scan Types</h3>
          <p className="text-[11px] text-slate-400">Breakdown by scanner</p>
        </div>
      </div>
      {data.length === 0 ? (
        <div className="h-[250px] flex items-center justify-center">
          <p className="muted">No data yet.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
            <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} allowDecimals={false} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
            <Bar dataKey="value" name="Scans" fill="#22D3EE" radius={[6, 6, 0, 0]} maxBarSize={46} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
