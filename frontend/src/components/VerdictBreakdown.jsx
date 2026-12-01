import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { ChartTooltip, SectionCard } from './ui'
import { Icons } from './icons'

const COLORS = {
  Safe: 'rgb(var(--safe))',
  Suspicious: 'rgb(var(--suspicious))',
  Malicious: 'rgb(var(--malicious))'
}

const FALLBACK = 'rgb(var(--slate-500))'

export default function VerdictBreakdown({ byVerdict = {}, total = 0 }) {
  const data = Object.entries(byVerdict)
    .filter(([, value]) => Number(value) > 0)
    .map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value: Number(value)
    }))

  return (
    <SectionCard title="Verdict Breakdown" icon={Icons.dashboard} subtitle="Safe vs. suspicious vs. malicious" className="h-full">
      {data.length === 0 ? (
        <div className="flex h-[280px] items-center justify-center">
          <p className="muted">No results yet.</p>
        </div>
      ) : (
        <>
          <div className="relative h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} innerRadius={66} outerRadius={90} dataKey="value" paddingAngle={3} cornerRadius={5} stroke="none">
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={COLORS[entry.name] || FALLBACK} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-2xl font-bold text-strong">{total || data.reduce((sum, item) => sum + item.value, 0)}</p>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">Scans</p>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {['Safe', 'Suspicious', 'Malicious'].map((name) => {
              const item = data.find((entry) => entry.name === name)
              return (
                <div key={name} className="rounded-lg border border-line/60 bg-panel-alt/40 p-2 text-center">
                  <div className="mx-auto mb-1 flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
                    <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: COLORS[name] }} />
                    {name}
                  </div>
                  <p className="text-sm font-bold text-strong">{item?.value || 0}</p>
                </div>
              )
            })}
          </div>
        </>
      )}
    </SectionCard>
  )
}
