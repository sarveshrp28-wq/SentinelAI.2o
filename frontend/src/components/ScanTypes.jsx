import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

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
    value
  }))

  return (
    <div className="bg-[#111827] p-5 rounded-2xl border border-white/5">
      <h2 className="text-lg font-semibold mb-4">Scan Types</h2>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data}>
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
          />
          <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
