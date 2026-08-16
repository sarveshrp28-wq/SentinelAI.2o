import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { Icons } from './icons'

const COLORS = { safe: '#34D399', suspicious: '#FBBF24', malicious: '#F87171' }

const tooltipStyle = {
  backgroundColor: '#131E36',
  border: '1px solid rgba(148,163,184,0.38)',
  borderRadius: 10,
  fontSize: 12,
  color: '#E2E8F0',
  boxShadow: '0 12px 30px -12px rgba(0,0,0,0.6)'
}

export default function VerdictBreakdown({ byVerdict = {} }) {
  const data = Object.entries(byVerdict).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value
  }))

  return (
    <div className="card p-5 flex flex-col items-center h-full">
      <div className="flex items-center gap-2.5 mb-4 self-start">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-panel-alt border border-line text-slate-300">
          <Icons.dashboard className="w-4 h-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-white leading-tight">Verdict Breakdown</h3>
          <p className="text-[11px] text-slate-400">Safe vs. suspicious vs. malicious</p>
        </div>
      </div>
      {data.length === 0 ? (
        <div className="h-[250px] flex items-center justify-center">
          <p className="muted">No data yet.</p>
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={data} innerRadius={62} outerRadius={88} dataKey="value" paddingAngle={3} cornerRadius={4}>
                {data.map((entry) => (
                  <Cell key={entry.name} fill={COLORS[entry.name.toLowerCase()] || '#94a3b8'} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 mt-2 text-xs text-slate-400">
            {data.map((entry) => (
              <div key={entry.name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS[entry.name.toLowerCase()] || '#94a3b8' }} />
                {entry.name} <span className="text-slate-200 font-semibold">{entry.value}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
