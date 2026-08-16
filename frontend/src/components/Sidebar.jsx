import { ShieldLink, Icons } from './icons'

export const NAV = [
  { section: 'Overview', items: [
    { id: 'dashboard', label: 'Dashboard', icon: Icons.dashboard }
  ]},
  { section: 'Analysis', items: [
    { id: 'scanner', label: 'Threat Scanner', icon: Icons.scan },
    { id: 'website', label: 'Website Analyzer', icon: Icons.globe },
    { id: 'password', label: 'Password Tools', icon: Icons.key }
  ]},
  { section: 'Intelligence', items: [
    { id: 'history', label: 'Scan History', icon: Icons.history },
    { id: 'reports', label: 'Reports', icon: Icons.report },
    { id: 'alerts', label: 'Alerts', icon: Icons.alert }
  ]},
  { section: 'Developer', items: [
    { id: 'api', label: 'API Access', icon: Icons.plug },
    { id: 'settings', label: 'Settings', icon: Icons.settings }
  ]}
]

export default function Sidebar({ currentPage, onNavigate }) {
  return (
    <aside className="hidden lg:flex w-60 lg:w-64 shrink-0 bg-base-deep border-r border-line flex-col">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-line flex items-center gap-3">
        <div className="shrink-0 rounded-xl bg-brand/10 border border-brand/40 p-1.5 text-brand">
          <ShieldLink className="w-8 h-8" />
        </div>
        <div className="min-w-0">
          <h1 className="text-[15px] font-bold text-white leading-tight tracking-tight">
            Safe Link Sentinel
          </h1>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
            Threat Intelligence Platform
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin py-4 px-3 space-y-5" aria-label="Primary">
        {NAV.map((group) => (
          <div key={group.section}>
            <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              {group.section}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = currentPage === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                      active
                        ? 'bg-brand/10 text-brand border border-brand/30'
                        : 'text-slate-400 hover:bg-panel hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                    {item.id === 'alerts' && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-malicious animate-pulse" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-line">
        <div className="flex items-center gap-2.5 rounded-lg bg-panel border border-line px-3 py-2.5">
          <span className="w-2 h-2 rounded-full bg-safe shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-200">All Systems Operational</p>
            <p className="text-[10px] text-slate-400">Fully offline · Free</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
