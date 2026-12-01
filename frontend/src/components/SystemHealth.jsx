import { Gauge, SectionCard, Skeleton, StatusPill } from './ui'
import { Icons } from './icons'

const SERVICE_ICONS = {
  database: Icons.database,
  ml_classifier: Icons.spark,
  ai_copilot: Icons.spark,
  ssl_validator: Icons.lockCheck,
  report_generator: Icons.fileCheck,
  rule_engine: Icons.shieldCheck,
  qr_decoder: Icons.qr,
  firewall: Icons.shield,
  ids: Icons.alert,
  mfa: Icons.key,
  siem: Icons.activity,
  patch: Icons.refresh
}

const CORE_IDS = ['database', 'rule_engine', 'ml_classifier', 'ai_copilot', 'ssl_validator', 'qr_decoder', 'report_generator']
const HOST_IDS = ['firewall', 'ids', 'mfa', 'siem', 'patch']

function ServiceRow({ service }) {
  const Icon = SERVICE_ICONS[service.id] || Icons.shield
  const status = service.status === 'operational' ? 'operational'
    : service.status === 'degraded' ? 'degraded'
      : 'unavailable'
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line/60 bg-panel-alt/40 px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <Icon className="h-4 w-4 shrink-0 text-slate-400" />
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-200">{service.label}</p>
          <p className="truncate text-[10px] text-slate-500" title={service.detail}>{service.detail}</p>
        </div>
      </div>
      <StatusPill status={status} text={status === 'unavailable' ? 'No telemetry' : status} />
    </div>
  )
}

export default function SystemHealth({ health, loading }) {
  if (loading || !health) {
    return (
      <SectionCard title="System Health" icon={Icons.pulse} subtitle="Live application telemetry">
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-36" />)}
        </div>
      </SectionCard>
    )
  }

  const cpu = health.cpu || {}
  const memory = health.memory || {}
  const disk = health.disk || {}
  const services = health.services || []
  const core = CORE_IDS.map((id) => services.find((item) => item.id === id)).filter(Boolean)
  const host = HOST_IDS.map((id) => services.find((item) => item.id === id)).filter(Boolean)
  const extra = services.filter((item) => !CORE_IDS.includes(item.id) && !HOST_IDS.includes(item.id))

  return (
    <SectionCard
      title="System Health"
      icon={Icons.pulse}
      subtitle="Live application telemetry"
      actions={<span className="badge-neutral">Updated {new Date(health.generated_at).toLocaleTimeString()}</span>}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Gauge
          value={cpu.available ? cpu.percent : null}
          label="CPU Usage"
          sublabel={cpu.available ? 'Application process' : 'Not available on this host'}
          icon={Icons.pulse}
          accent={(cpu.percent || 0) >= 75 ? 'malicious' : (cpu.percent || 0) >= 50 ? 'suspicious' : 'brand'}
        />
        <Gauge
          value={memory.available ? memory.system_percent : null}
          label="Memory Usage"
          sublabel={memory.system_total_mb ? `${Math.round(memory.system_total_mb)} GB total` : 'Process telemetry only'}
          icon={Icons.database}
          accent={(memory.system_percent || 0) >= 80 ? 'malicious' : (memory.system_percent || 0) >= 60 ? 'suspicious' : 'safe'}
        />
        <Gauge
          value={disk.available ? disk.percent : null}
          label="Disk Usage"
          sublabel={disk.free_gb !== null && disk.free_gb !== undefined ? `${disk.free_gb} GB free` : 'Storage telemetry unavailable'}
          icon={Icons.server}
          accent={(disk.percent || 0) >= 85 ? 'malicious' : (disk.percent || 0) >= 65 ? 'suspicious' : 'safe'}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <div>
          <p className="label">Security system status</p>
          <div className="space-y-2">{core.concat(extra).map((service) => <ServiceRow key={service.id} service={service} />)}</div>
        </div>
        <div>
          <p className="label">Host controls</p>
          <div className="space-y-2">{host.map((service) => <ServiceRow key={service.id} service={service} />)}</div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            Unmonitored host controls are reported as unavailable. This platform does not infer their status.
          </p>
        </div>
      </div>
    </SectionCard>
  )
}
