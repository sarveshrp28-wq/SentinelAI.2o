import { useEffect } from 'react'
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
    label: 'Unknown', text: 'text-slate-300', bg: 'bg-panel-alt', border: 'border-line/70', icon: Icons.shield, blurb: 'No classification'
  }
}

export function VerdictBadge({ verdict, size = 'sm' }) {
  const meta = verdictMeta(verdict)
  const Icon = meta.icon
  const pad = size === 'lg' ? 'px-3 py-1.5 text-sm' : 'px-2.5 py-1 text-xs'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${meta.bg} ${meta.border} ${meta.text} ${pad}`}>
      <Icon className={size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
      {meta.label}
    </span>
  )
}

export function StatCard({ label, value, icon: Icon = Icons.shield, accent = 'brand', sub, valueClass }) {
  const tone = {
    brand: { icon: 'text-brand', chip: 'bg-brand/10 border-brand/30', glow: 'hover:shadow-glow' },
    safe: { icon: 'text-safe', chip: 'bg-safe/10 border-safe/30', glow: 'hover:shadow-glow-green' },
    suspicious: { icon: 'text-suspicious', chip: 'bg-suspicious/10 border-suspicious/30', glow: 'hover:shadow-glow-amber' },
    malicious: { icon: 'text-malicious', chip: 'bg-malicious/10 border-malicious/30', glow: 'hover:shadow-glow-red' }
  }[accent]

  return (
    <div className={`card card-hover group p-5 ${tone.glow}`}>
      <div className="flex items-start justify-between gap-3">
        <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${tone.chip} ${tone.icon}`}>
          <Icon className="h-4 w-4" />
        </span>
        {sub}
      </div>
      <p className={`mt-4 text-2xl font-bold tracking-tight text-strong lg:text-3xl ${valueClass || ''}`}>{value}</p>
      <p className="mt-1 text-xs font-medium text-slate-400">{label}</p>
    </div>
  )
}

export function RiskBar({ value = 0, className = '', height = 'h-1.5' }) {
  const numeric = Number(value) || 0
  const color = numeric >= 60 ? 'bg-malicious' : numeric >= 25 ? 'bg-suspicious' : 'bg-safe'
  return (
    <div className={`w-full overflow-hidden rounded-full bg-line/25 ${height} ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${Math.min(100, Math.max(0, numeric))}%` }}
      />
    </div>
  )
}

export function Gauge({ value, label, sublabel, icon: Icon, accent = 'brand', size = 112 }) {
  const numeric = value === null || value === undefined || Number.isNaN(Number(value)) ? null : Number(value)
  const pct = numeric === null ? 0 : Math.min(100, Math.max(0, numeric))
  const radius = (size - 14) / 2
  const circumference = Math.PI * radius
  const tone = {
    brand: 'text-brand',
    safe: 'text-safe',
    suspicious: 'text-suspicious',
    malicious: 'text-malicious'
  }[accent]

  return (
    <div className="flex flex-col items-center rounded-xl border border-line/60 bg-panel-alt/40 p-3 text-center">
      <div className="relative" style={{ width: size, height: size / 2 + 12 }}>
        <svg viewBox={`0 0 ${size} ${size / 2 + 12}`} className="h-full w-full" aria-hidden="true">
          <path
            d={`M 7 ${size / 2 + 6} A ${radius} ${radius} 0 0 1 ${size - 7} ${size / 2 + 6}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="9"
            strokeLinecap="round"
            className="text-line/25"
          />
          <path
            d={`M 7 ${size / 2 + 6} A ${radius} ${radius} 0 0 1 ${size - 7} ${size / 2 + 6}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="9"
            strokeLinecap="round"
            className={`${tone} transition-all duration-700`}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - pct / 100)}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <p className="text-xl font-bold leading-none text-strong">{numeric === null ? '—' : `${Math.round(numeric)}%`}</p>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </div>
      {sublabel && <p className="mt-0.5 text-[10px] text-slate-500">{sublabel}</p>}
    </div>
  )
}

export function RiskScore({ value = 0, size = 80 }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0))
  const r = (size - 10) / 2
  const c = 2 * Math.PI * r
  const stroke = pct >= 60 ? 'rgb(var(--malicious))' : pct >= 25 ? 'rgb(var(--suspicious))' : 'rgb(var(--safe))'
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgb(var(--line) / 0.25)" strokeWidth="8" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={stroke}
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1), stroke 0.4s' }}
        />
      </svg>
      <div className="absolute text-center">
        <p className="font-bold leading-none text-strong" style={{ fontSize: size / 4 }}>{value}</p>
        <p className="mt-0.5 text-[10px] font-semibold tracking-wide text-slate-400">RISK</p>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon = Icons.shieldCheck, title, message, action }) {
  return (
    <div className="card p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-line/70 bg-panel-alt text-slate-400">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-base font-semibold text-strong">{title}</h3>
      <p className="muted mx-auto mt-1.5 max-w-md">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="card flex flex-col items-center justify-center p-8">
      <div className="mb-3 h-9 w-9 animate-spin rounded-full border-2 border-line border-t-brand" />
      <p className="text-sm text-slate-300">{label}</p>
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 p-6 lg:p-8" aria-busy="true">
      <div className="space-y-3">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-32" />)}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card border-malicious/40 p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-malicious/40 bg-malicious/15 text-malicious">
        <Icons.warn className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-strong">Something went wrong</h3>
      <p className="muted mt-1.5">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-ghost mt-4">
          <Icons.refresh className="h-4 w-4" /> Retry
        </button>
      )}
    </div>
  )
}

export function SectionCard({ title, icon: Icon, subtitle, children, actions, className = '', bodyClassName = '' }) {
  return (
    <section className={`card ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line/70 bg-panel-alt text-slate-300">
              <Icon className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-strong">{title}</h3>
            {subtitle && <p className="truncate text-[11px] text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {actions}
      </header>
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </section>
  )
}

export function PageHeader({ eyebrow, title, description, actions, icon: Icon }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-start gap-4">
        {Icon && (
          <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand/30 bg-brand/10 text-brand sm:flex">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0">
          {eyebrow && <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">{eyebrow}</p>}
          <h2 className="text-2xl font-bold tracking-tight text-strong lg:text-3xl">{title}</h2>
          {description && <p className="muted mt-1 max-w-3xl text-balance">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function StatusPill({ status, text }) {
  const cls = {
    safe: 'bg-safe/15 text-safe border-safe/40',
    operational: 'bg-safe/15 text-safe border-safe/40',
    suspicious: 'bg-suspicious/15 text-suspicious border-suspicious/40',
    degraded: 'bg-suspicious/15 text-suspicious border-suspicious/40',
    malicious: 'bg-malicious/15 text-malicious border-malicious/40',
    unavailable: 'bg-panel-alt text-slate-400 border-line/70'
  }[status] || 'bg-panel-alt text-slate-300 border-line/70'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${cls}`}>
      <StatusDot status={status} />
      {text || status}
    </span>
  )
}

export function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-line/70 bg-panel-deep/95 px-3 py-2 text-xs shadow-card backdrop-blur-xl">
      {label && <p className="mb-1.5 font-semibold text-strong">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color || entry.stroke }} />
              {entry.name}
            </span>
            <span className="font-semibold text-strong">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, tone = 'danger' }) {
  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onCancel])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <button type="button" aria-label="Close dialog" className="absolute inset-0 cursor-default bg-slate-950/70 backdrop-blur-sm" onClick={onCancel} />
      <div className="card animate-fade-up relative w-full max-w-md p-6">
        <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl border ${tone === 'danger' ? 'border-malicious/40 bg-malicious/15 text-malicious' : 'border-brand/40 bg-brand/15 text-brand'}`}>
          {tone === 'danger' ? <Icons.warn className="h-5 w-5" /> : <Icons.help className="h-5 w-5" />}
        </div>
        <h3 id="confirm-title" className="text-lg font-bold text-strong">{title}</h3>
        <p className="muted mt-2">{message}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
          <button type="button" onClick={onConfirm} className={tone === 'danger' ? 'btn-danger' : 'btn-primary'}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
