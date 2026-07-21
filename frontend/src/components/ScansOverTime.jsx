import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'

export default function ScansOverTime({ byDay = [] }) {
  const data = byDay.map((d) => ({
    name: d.day,
    scans: d.count,
    threats: d.malicious ?? 0
  }))

  return (
    <div className="bg-[#111827] p-5 rounded-2xl border border-white/5">
      <h2 className="text-lg font-semibold mb-4">Scans Over Time</h2>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="name" stroke="#888" tick={{ fontSize: 12 }} />
          <YAxis stroke="#888" tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1e293b',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8,
              color: '#f1f5f9'
            }}
            labelFormatter={(label) => `📅 ${label}`}
          />
          <Line
            type="monotone"
            dataKey="scans"
            stroke="#22d3ee"
            strokeWidth={2}
            dot={{ fill: '#22d3ee', strokeWidth: 2 }}
            activeDot={{ r: 6, stroke: '#22d3ee', strokeWidth: 2, fill: '#fff' }}
          />
          <Line
            type="monotone"
            dataKey="threats"
            stroke="#ef4444"
            strokeWidth={2}
            strokeDasharray="5 3"
            dot={{ fill: '#ef4444', strokeWidth: 2 }}
            activeDot={{ r: 6, stroke: '#ef4444', strokeWidth: 2, fill: '#fff' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
