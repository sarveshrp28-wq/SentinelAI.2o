import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Dashboard from './components/Dashboard'
import ThreatScanner from './components/ThreatScanner'
import WebsiteAnalyzer from './components/WebsiteAnalyzer'
import PasswordTools from './components/PasswordTools'
import ScanHistory from './components/ScanHistory'
import Reports from './components/Reports'
import Alerts from './components/Alerts'
import APIAccess from './components/APIAccess'
import Settings from './components/Settings'
import Devices from './components/Devices'
import NetworkActivity from './components/NetworkActivity'
import Vulnerabilities from './components/Vulnerabilities'
import HelpSupport from './components/HelpSupport'
import Sidebar, { NAV_ITEMS } from './components/Sidebar'
import { Icons } from './components/icons'
import { useTheme } from './theme'
import { useToast } from './toast'
import { fetchHealth, fetchHistory } from './api'

const TITLES = {
  dashboard: 'Security Dashboard',
  devices: 'Connected Systems',
  network: 'Network Activity',
  scanner: 'Threat Scanner',
  website: 'Website Analyzer',
  password: 'Password Tools',
  history: 'Scan History',
  alerts: 'Alerts & Incidents',
  vulnerabilities: 'Vulnerabilities',
  reports: 'Security Reports',
  api: 'API Access',
  help: 'Help & Support',
  settings: 'Settings'
}

const SECTIONS = {
  dashboard: 'Overview',
  devices: 'Overview',
  network: 'Overview',
  scanner: 'Protection',
  website: 'Protection',
  password: 'Protection',
  history: 'Intelligence',
  alerts: 'Intelligence',
  vulnerabilities: 'Intelligence',
  reports: 'Intelligence',
  api: 'Workspace',
  help: 'Workspace',
  settings: 'Workspace'
}

function formatTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function Dropdown({ open, className = '', children }) {
  if (!open) return null
  return (
    <div className={`animate-fade-up absolute right-0 top-[calc(100%+0.6rem)] z-50 ${className}`}>
      {children}
    </div>
  )
}

export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sls-sidebar') === 'collapsed'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [alerts, setAlerts] = useState([])
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('safe_link_sentinel_settings') || '{}').notifications !== false
    } catch {
      return true
    }
  })
  const [systemStatus, setSystemStatus] = useState('operational')
  const [historySearch, setHistorySearch] = useState('')
  const [historySearchToken, setHistorySearchToken] = useState(0)
  const searchRef = useRef(null)
  const searchBoxRef = useRef(null)
  const notificationsRef = useRef(null)
  const profileRef = useRef(null)
  const { theme, toggle } = useTheme()
  const { toast } = useToast()

  const loadShellData = useCallback(async () => {
    try {
      const [health, history] = await Promise.allSettled([fetchHealth(), fetchHistory(50)])
      if (health.status === 'fulfilled') {
        setSystemStatus(health.value?.overall === 'operational' ? 'operational' : 'degraded')
      } else {
        setSystemStatus('degraded')
      }
      if (history.status === 'fulfilled') {
        setAlerts(history.value.filter((scan) => scan.verdict === 'malicious' || scan.verdict === 'suspicious'))
      }
    } catch {
      setSystemStatus('degraded')
    }
  }, [])

  useEffect(() => {
    loadShellData()
    const interval = window.setInterval(loadShellData, 30000)
    return () => window.clearInterval(interval)
  }, [loadShellData])

  useEffect(() => {
    try {
      localStorage.setItem('sls-sidebar', collapsed ? 'collapsed' : 'expanded')
    } catch {}
  }, [collapsed])

  useEffect(() => {
    const syncSettings = () => {
      try {
        setNotificationsEnabled(JSON.parse(localStorage.getItem('safe_link_sentinel_settings') || '{}').notifications !== false)
      } catch {
        setNotificationsEnabled(true)
      }
    }
    window.addEventListener('sls-settings', syncSettings)
    return () => window.removeEventListener('sls-settings', syncSettings)
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
        setSearchOpen(true)
      }
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setNotificationsOpen(false)
        setProfileOpen(false)
        setMobileOpen(false)
        searchRef.current?.blur()
      }
    }
    const onPointerDown = (event) => {
      if (!searchBoxRef.current?.contains(event.target)) setSearchOpen(false)
      if (!notificationsRef.current?.contains(event.target)) setNotificationsOpen(false)
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

  const navigate = useCallback((page) => {
    setCurrentPage(page)
    setMobileOpen(false)
    setSearchOpen(false)
    setNotificationsOpen(false)
    setProfileOpen(false)
    setSearchQuery('')
  }, [])

  const navigateToSearch = useCallback((target) => {
    setHistorySearch(target)
    setHistorySearchToken((value) => value + 1)
    navigate('history')
  }, [navigate])

  const shortcut = useMemo(() => (
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'
  ), [])

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return { pages: NAV_ITEMS.slice(0, 5), scans: [] }
    return {
      pages: NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(query) || item.id.includes(query)).slice(0, 5),
      scans: alerts.filter((item) => item.target?.toLowerCase().includes(query)).slice(0, 4)
    }
  }, [searchQuery, alerts])

  const renderPage = () => {
    switch (currentPage) {
      case 'scanner': return <ThreatScanner />
      case 'website': return <WebsiteAnalyzer />
      case 'password': return <PasswordTools />
      case 'history': return <ScanHistory searchTerm={historySearch} searchToken={historySearchToken} />
      case 'reports': return <Reports />
      case 'alerts': return <Alerts />
      case 'api': return <APIAccess />
      case 'settings': return <Settings />
      case 'devices': return <Devices onNavigate={navigate} />
      case 'network': return <NetworkActivity onNavigate={navigate} />
      case 'vulnerabilities': return <Vulnerabilities onNavigate={navigate} />
      case 'help': return <HelpSupport onNavigate={navigate} />
      default: return <Dashboard onNavigate={navigate} />
    }
  }

  const title = TITLES[currentPage] || 'Dashboard'
  const section = SECTIONS[currentPage] || 'Overview'
  const criticalCount = alerts.filter((item) => item.verdict === 'malicious').length

  const copyBaseUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/api`)
      toast('API base URL copied to clipboard')
    } catch {
      toast('Clipboard access was blocked by your browser', 'error')
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-base text-slate-200">
      <Sidebar
        currentPage={currentPage}
        onNavigate={navigate}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        alertCount={notificationsEnabled ? alerts.length : 0}
        systemStatus={systemStatus}
      />

      <main className="app-backdrop flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line/60 bg-panel/70 px-3 backdrop-blur-xl sm:px-5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="icon-btn lg:hidden"
            aria-label="Open navigation"
          >
            <Icons.menu className="h-5 w-5" />
          </button>

          <div className="hidden min-w-0 shrink-0 items-center gap-2 md:flex">
            <span className="text-xs font-medium text-slate-500">{section}</span>
            <Icons.chevronRight className="h-3.5 w-3.5 text-slate-600" />
            <h1 className="truncate text-sm font-bold text-strong">{title}</h1>
          </div>
          <h1 className="truncate text-sm font-bold text-strong md:hidden">{title}</h1>

          <div ref={searchBoxRef} className="relative ml-auto hidden w-full max-w-xs sm:block lg:max-w-sm">
            <Icons.search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              ref={searchRef}
              type="search"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value)
                setSearchOpen(true)
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && searchResults.pages[0]) navigate(searchResults.pages[0].id)
              }}
              placeholder="Search platform…"
              aria-label="Search platform"
              className="input h-9 py-1.5 pl-9 pr-16 text-xs"
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-line/70 bg-panel px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
              {shortcut}
            </kbd>
            <Dropdown open={searchOpen} className="w-full min-w-[280px]">
              <div className="card overflow-hidden p-1.5">
                <p className="px-2.5 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">Pages</p>
                {searchResults.pages.length === 0 && <p className="px-2.5 py-2 text-xs text-slate-500">No matching pages</p>}
                {searchResults.pages.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-slate-300 transition-colors hover:bg-panel-alt hover:text-strong"
                  >
                    <item.icon className="h-4 w-4 text-brand" />
                    <span className="flex-1">{item.label}</span>
                    <Icons.chevronRight className="h-3.5 w-3.5 text-slate-600" />
                  </button>
                ))}
                {searchResults.scans.length > 0 && (
                  <>
                    <p className="mt-1 border-t border-line/60 px-2.5 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Recent targets</p>
                    {searchResults.scans.map((scan) => (
                      <button
                        key={scan.id}
                        type="button"
                        onClick={() => navigateToSearch(scan.target)}
                        className="block w-full truncate rounded-lg px-2.5 py-2 text-left text-xs text-slate-300 transition-colors hover:bg-panel-alt hover:text-strong"
                      >
                        {scan.target}
                      </button>
                    ))}
                  </>
                )}
              </div>
            </Dropdown>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="mr-1 hidden items-center gap-2 rounded-full border border-line/60 bg-panel-alt/60 px-2.5 py-1.5 xl:flex">
              <span className={`h-1.5 w-1.5 rounded-full ${systemStatus === 'operational' ? 'animate-pulse bg-safe' : 'bg-suspicious'}`} />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {systemStatus === 'operational' ? 'System online' : 'System check'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate('scanner')}
              className="hidden items-center gap-2 rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand/20 sm:inline-flex"
              title="Open AI Copilot through Threat Scanner"
            >
              <Icons.spark className="h-4 w-4" />
              <span className="hidden lg:inline">AI Copilot</span>
            </button>

            <button type="button" onClick={toggle} className="icon-btn" title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} aria-label="Toggle theme">
              {theme === 'dark' ? <Icons.sun className="h-4 w-4" /> : <Icons.moon className="h-4 w-4" />}
            </button>

            <div ref={notificationsRef} className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((value) => !value)}
                className="icon-btn relative"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
              >
                <Icons.bell className="h-4 w-4" />
                {notificationsEnabled && alerts.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-malicious px-1 text-[9px] font-bold text-strong">
                    {alerts.length > 99 ? '99+' : alerts.length}
                  </span>
                )}
              </button>
              <Dropdown open={notificationsOpen} className="w-[min(22rem,calc(100vw-2rem))]">
                <div className="card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-line/60 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-strong">Notifications</p>
                      <p className="text-[11px] text-slate-500">{criticalCount} critical · {alerts.length} total</p>
                    </div>
                    <span className="badge-malicious">Live</span>
                  </div>
                  <div className="scrollbar-thin max-h-80 overflow-y-auto p-1.5">
                    {alerts.length === 0 && <p className="px-3 py-8 text-center text-xs text-slate-500">No threat notifications yet.</p>}
                    {alerts.slice(0, 6).map((alert) => (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => navigate('alerts')}
                        className="flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-panel-alt"
                      >
                        <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${alert.verdict === 'malicious' ? 'bg-malicious' : 'bg-suspicious'}`} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium text-slate-200">{alert.target}</span>
                          <span className="block text-[10px] text-slate-500">{alert.verdict} · risk {alert.risk_score} · {formatTime(alert.created_at)}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => navigate('alerts')} className="w-full border-t border-line/60 px-4 py-3 text-center text-xs font-semibold text-brand transition-colors hover:bg-panel-alt">
                    View all incidents
                  </button>
                </div>
              </Dropdown>
            </div>

            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex items-center gap-2 rounded-xl border border-line/60 bg-panel-alt/60 py-1.5 pl-1.5 pr-2 transition-colors hover:border-brand/30"
                aria-label="Account menu"
                aria-expanded={profileOpen}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/15 text-brand">
                  <Icons.user className="h-4 w-4" />
                </span>
                <span className="hidden text-left lg:block">
                  <span className="block text-[11px] font-semibold leading-tight text-strong">Local Analyst</span>
                  <span className="block text-[10px] leading-tight text-slate-500">Offline workspace</span>
                </span>
                <Icons.chevronDown className="hidden h-3.5 w-3.5 text-slate-500 sm:block" />
              </button>
              <Dropdown open={profileOpen} className="w-56">
                <div className="card p-1.5">
                  <div className="border-b border-line/60 px-3 py-2.5">
                    <p className="text-xs font-semibold text-strong">Local Analyst</p>
                    <p className="text-[10px] text-slate-500">No account required</p>
                  </div>
                  <button type="button" onClick={() => navigate('settings')} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-panel-alt hover:text-strong">
                    <Icons.settings className="h-4 w-4" /> Settings
                  </button>
                  <button type="button" onClick={() => navigate('help')} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-panel-alt hover:text-strong">
                    <Icons.help className="h-4 w-4" /> Help & Support
                  </button>
                  <button type="button" onClick={copyBaseUrl} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-slate-300 hover:bg-panel-alt hover:text-strong">
                    <Icons.copy className="h-4 w-4" /> Copy API base URL
                  </button>
                </div>
              </Dropdown>
            </div>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          <div key={currentPage} className="animate-fade-up">
            {renderPage()}
          </div>
        </div>
      </main>
    </div>
  )
}
