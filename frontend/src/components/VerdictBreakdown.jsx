import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

const COLORS = { safe: '#22c55e', suspicious: '#facc15', malicious: '#ef4444' }

export default function VerdictBreakdown({ byVerdict = {} }) {
  const data = Object.entries(byVerdict).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value
  }))

  return (
    <div className="bg-[#111827] p-5 rounded-2xl border border-white/5 flex flex-col items-center">
      <h2 className="text-lg font-semibold mb-4 self-start">Verdict Breakdown</h2>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={data}
            innerRadius={60}
            outerRadius={90}
            dataKey="value"
            paddingAngle={3}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={COLORS[entry.name.toLowerCase()] || '#888'} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#1e293b',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8,
              color: '#f1f5f9'
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex gap-4 mt-2 text-sm text-gray-400">
        {data.map((entry) => (
          <div key={entry.name} className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: COLORS[entry.name.toLowerCase()] || '#888' }}
            />
            {entry.name}
          </div>
        ))}
      </div>
    </div>
  )
}
