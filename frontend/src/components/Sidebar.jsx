import { ShieldLink, Icons } from './icons'
import { useTheme } from '../theme'

export const NAV = [
  {
    section: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: Icons.dashboard },
      { id: 'devices', label: 'Devices', icon: Icons.monitor },
      { id: 'network', label: 'Network', icon: Icons.wifi }
    ]
  },
  {
    section: 'Protection',
    items: [
      { id: 'scanner', label: 'Threats', icon: Icons.scan },
      { id: 'website', label: 'Website Analyzer', icon: Icons.globe },
      { id: 'password', label: 'Password Tools', icon: Icons.key }
    ]
  },
  {
    section: 'Intelligence',
    items: [
      { id: 'history', label: 'Scan History', icon: Icons.history },
      { id: 'alerts', label: 'Alerts & Incidents', icon: Icons.alert, badge: true },
      { id: 'vulnerabilities', label: 'Vulnerabilities', icon: Icons.bug },
      { id: 'reports', label: 'Reports', icon: Icons.report }
    ]
  },
  {
    section: 'Workspace',
    items: [
      { id: 'api', label: 'API Access', icon: Icons.plug },
      { id: 'help', label: 'Help & Support', icon: Icons.help },
      { id: 'settings', label: 'Settings', icon: Icons.settings }
    ]
  }
]

export const NAV_ITEMS = NAV.flatMap((group) => group.items)

function SidebarContent({ currentPage, onNavigate, collapsed, onToggleCollapse, alertCount, systemStatus }) {
  const { theme, toggle } = useTheme()

  return (
    <>
      <div className={`flex h-16 shrink-0 items-center border-b border-line/60 px-4 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex min-w-0 items-center gap-3 text-left"
          aria-label="Safe Link Sentinel dashboard"
        >
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-strong text-slate-950 shadow-glow">
            <ShieldLink className="h-5 w-5" />
          </span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-strong">Safe Link Sentinel</span>
              <span className="block truncate text-[10px] uppercase tracking-[0.16em] text-slate-500">Threat Intelligence</span>
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="icon-btn hidden h-8 w-8 lg:inline-flex"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <Icons.chevronRight className={`h-4 w-4 transition-transform ${collapsed ? '' : 'rotate-180'}`} />
        </button>
      </div>

      <nav className="scrollbar-thin min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="Primary">
        {NAV.map((group) => (
          <div key={group.section}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                {group.section}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = currentPage === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed ? item.label : undefined}
                    onClick={() => onNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                      collapsed ? 'justify-center px-0' : ''
                    } ${
                      active
                        ? 'bg-brand/10 text-brand ring-1 ring-brand/20'
                        : 'text-slate-400 hover:bg-panel-alt/80 hover:text-strong'
                    }`}
                  >
                    {active && <span className="absolute -left-3 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-r bg-brand" />}
                    <item.icon className="h-[18px] w-[18px] shrink-0" />
                    {!collapsed && <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>}
                    {!collapsed && item.badge && alertCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-malicious/20 px-1.5 text-[10px] font-bold text-malicious">
                        {alertCount > 99 ? '99+' : alertCount}
                      </span>
                    )}
                    {collapsed && item.badge && alertCount > 0 && (
                      <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-malicious" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-2 border-t border-line/60 p-3">
        <button
          type="button"
          onClick={toggle}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-panel-alt/80 hover:text-strong ${collapsed ? 'justify-center px-0' : ''}`}
        >
          {theme === 'dark' ? <Icons.sun className="h-[18px] w-[18px]" /> : <Icons.moon className="h-[18px] w-[18px]" />}
          {!collapsed && <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>}
        </button>
        <div className={`flex items-center gap-2.5 rounded-xl border border-line/60 bg-panel-alt/50 px-3 py-2.5 ${collapsed ? 'justify-center px-0' : ''}`}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${systemStatus === 'operational' ? 'bg-safe' : 'bg-suspicious'}`} />
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-[11px] font-semibold text-slate-200">
                {systemStatus === 'operational' ? 'Systems operational' : 'Checking systems'}
              </span>
              <span className="block truncate text-[10px] text-slate-500">Local detection engine</span>
            </span>
          )}
        </div>
      </div>
    </>
  )
}

export default function Sidebar({ currentPage, onNavigate, collapsed, onToggleCollapse, mobileOpen, onCloseMobile, alertCount, systemStatus }) {
  return (
    <>
      <aside className={`hidden shrink-0 flex-col border-r border-line/60 bg-base-deep transition-[width] duration-300 lg:flex ${collapsed ? 'w-[76px]' : 'w-[252px]'}`}>
        <SidebarContent
          currentPage={currentPage}
          onNavigate={onNavigate}
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
          alertCount={alertCount}
          systemStatus={systemStatus}
        />
      </aside>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 cursor-default bg-slate-950/70 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-line/60 bg-base-deep transition-transform duration-300 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-hidden={!mobileOpen}
      >
        <SidebarContent
          currentPage={currentPage}
          onNavigate={onNavigate}
          collapsed={false}
          onToggleCollapse={onCloseMobile}
          alertCount={alertCount}
          systemStatus={systemStatus}
        />
      </aside>
    </>
  )
}
