import { Icons, StatusDot } from './icons'

export const VERDICT_META = {
  safe: {
    label: 'Safe',
    text: 'text-safe',
    bg: 'bg-safe/10',
    border: 'border-safe/40',
    icon: Icons.check,
    blurb: 'No threats detected'
  },
  suspicious: {
    label: 'Suspicious',
    text: 'text-suspicious',
    bg: 'bg-suspicious/10',
    border: 'border-suspicious/40',
    icon: Icons.warn,
    blurb: 'Potential security risk detected'
  },
  malicious: {
    label: 'Malicious',
    text: 'text-malicious',
    bg: 'bg-malicious/10',
    border: 'border-malicious/40',
    icon: Icons.cross,
    blurb: 'High-risk threat detected'
  }
}

export function verdictMeta(verdict) {
  return VERDICT_META[verdict] || {
    label: 'Unknown', text: 'text-slate-300', bg: 'bg-panel-alt', border: 'border-line-strong', icon: Icons.shield, blurb: 'No classification'
  }
}

export function VerdictBadge({ verdict, size = 'sm' }) {
  const m = verdictMeta(verdict)
  const Icon = m.icon
  const pad = size === 'lg' ? 'px-3 py-1.5 text-sm' : 'px-2.5 py-1 text-xs'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${m.bg} ${m.border} ${m.text} ${pad}`}>
      <Icon className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      {m.label}
    </span>
  )
}

export function StatCard({ label, value, icon: Icon, accent = 'brand', sub, valueClass }) {
  const tone = {
    brand: { icon: 'text-brand', chip: 'bg-brand/10 border-brand/30', glow: 'hover:shadow-glow' },
    safe: { icon: 'text-safe', chip: 'bg-safe/10 border-safe/30', glow: 'hover:shadow-glow-green' },
    suspicious: { icon: 'text-suspicious', chip: 'bg-suspicious/10 border-suspicious/30', glow: 'hover:shadow-glow-amber' },
    malicious: { icon: 'text-malicious', chip: 'bg-malicious/10 border-malicious/30', glow: 'hover:shadow-glow-red' }
  }[accent]

  return (
    <div className={`card card-hover group p-5 ${tone.glow}`}>
      <div className="flex items-center justify-between mb-3">
        <span className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border ${tone.chip} ${tone.icon}`}>
          <Icon className="w-4.5 h-4.5" />
        </span>
        {sub}
      </div>
      <p className={`text-2xl lg:text-3xl font-bold text-white tracking-tight ${valueClass || ''}`}>{value}</p>
      <p className="text-xs text-slate-400 mt-1 font-medium">{label}</p>
    </div>
  )
}

export function RiskBar({ value = 0, className = '', height = 'h-1.5' }) {
  const color = value >= 60 ? 'bg-malicious' : value >= 25 ? 'bg-suspicious' : 'bg-safe'
  return (
    <div className={`w-full bg-base rounded-full ${height} overflow-hidden ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}

export function RiskScore({ value = 0, size = 80 }) {
  const pct = Math.min(100, Math.max(0, value))
  const color = pct >= 60 ? '#F87171' : pct >= 25 ? '#FBBF24' : '#34D399'
  const r = (size - 10) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(148,163,184,0.2)" strokeWidth="8" fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="8" fill="none"
          strokeLinecap="round" strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1), stroke 0.4s' }}
        />
      </svg>
      <div className="absolute text-center">
        <p className="font-bold text-white leading-none" style={{ fontSize: size / 4 }}>{value}</p>
        <p className="text-[10px] text-slate-400 mt-0.5 tracking-wide font-semibold">RISK</p>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon = Icons.shieldCheck, title, message, action }) {
  return (
    <div className="card p-10 text-center">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-panel-alt border border-line-strong flex items-center justify-center text-slate-400 mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="muted mt-1.5 max-w-md mx-auto">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="card p-8 flex flex-col items-center justify-center">
      <div className="w-9 h-9 rounded-full border-2 border-line border-t-brand animate-spin mb-3" />
      <p className="text-sm text-slate-300">{label}</p>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card p-8 text-center border-malicious/40">
      <div className="mx-auto w-12 h-12 rounded-xl bg-malicious/15 border border-malicious/40 flex items-center justify-center text-malicious mb-3">
        <Icons.warn className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-white">Something went wrong</h3>
      <p className="muted mt-1.5">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-ghost mt-4">
          <Icons.refresh className="w-4 h-4" /> Retry
        </button>
      )}
    </div>
  )
}

export function SectionCard({ title, icon: Icon, subtitle, children, actions, className = '' }) {
  return (
    <section className={`card ${className}`}>
      <header className="flex items-center justify-between gap-4 px-5 py-4 border-b border-line">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-panel-alt border border-line-strong text-slate-300">
              <Icon className="w-4 h-4" />
            </span>
          )}
          <div>
            <h3 className="text-sm font-semibold text-white leading-tight">{title}</h3>
            {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
          </div>
        </div>
        {actions}
      </header>
      <div className="p-5">{children}</div>
    </section>
  )
}

export function StatusPill({ status, text }) {
  const cls = {
    safe: 'bg-safe/15 text-safe border-safe/40',
    suspicious: 'bg-suspicious/15 text-suspicious border-suspicious/40',
    malicious: 'bg-malicious/15 text-malicious border-malicious/40'
  }[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${cls}`}>
      <StatusDot status={status} />
      {text || status}
    </span>
  )
}
