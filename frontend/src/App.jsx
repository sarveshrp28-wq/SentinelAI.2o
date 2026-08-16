import { useState } from 'react'
import Dashboard from './components/Dashboard'
import ThreatScanner from './components/ThreatScanner'
import WebsiteAnalyzer from './components/WebsiteAnalyzer'
import PasswordTools from './components/PasswordTools'
import ScanHistory from './components/ScanHistory'
import Reports from './components/Reports'
import Alerts from './components/Alerts'
import APIAccess from './components/APIAccess'
import Settings from './components/Settings'
import Sidebar, { NAV } from './components/Sidebar'
import { ShieldLink } from './components/icons'

const TITLES = {
  dashboard: 'Security Dashboard',
  scanner: 'Threat Scanner',
  website: 'Website Analyzer',
  password: 'Password Tools',
  history: 'Scan History',
  reports: 'Security Reports',
  alerts: 'Threat Alerts',
  api: 'API Access',
  settings: 'Settings'
}

export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />
      case 'scanner':
        return <ThreatScanner />
      case 'website':
        return <WebsiteAnalyzer />
      case 'password':
        return <PasswordTools />
      case 'history':
        return <ScanHistory />
      case 'reports':
        return <Reports />
      case 'alerts':
        return <Alerts />
      case 'api':
        return <APIAccess />
      case 'settings':
        return <Settings />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="flex h-screen bg-base text-slate-200 overflow-hidden">
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 shrink-0 border-b border-line bg-panel/60 backdrop-blur-sm flex items-center justify-between px-4 lg:px-8 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden shrink-0 rounded-lg bg-brand/10 border border-brand/40 p-1 text-brand">
              <ShieldLink className="w-6 h-6" />
            </span>
            <h1 className="text-base lg:text-lg font-bold text-white tracking-tight truncate">
              {TITLES[currentPage]}
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-safe/15 border border-safe/40 px-2.5 py-0.5 text-[11px] font-semibold text-safe">
              <span className="w-1.5 h-1.5 rounded-full bg-safe animate-pulse" />
              ACTIVE
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-xs text-slate-400">
              Safe Link Sentinel · Threat Intelligence Platform
            </span>
            <span className="inline-flex items-center gap-2 text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-safe animate-pulse" />
              <span className="hidden sm:inline">System Online</span>
            </span>
          </div>
        </header>

        {/* Mobile navigation */}
        <nav className="lg:hidden shrink-0 border-b border-line bg-panel/40 px-2 py-2 flex gap-1 overflow-x-auto scrollbar-thin" aria-label="Primary">
          {NAV.flatMap((g) => g.items).map((item) => {
            const active = currentPage === item.id
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                  active
                    ? 'bg-brand/10 text-brand border border-brand/30'
                    : 'text-slate-400 border border-transparent hover:text-slate-100'
                }`}
              >
                <item.icon />
                {item.label}
                {item.id === 'alerts' && <span className="w-1.5 h-1.5 rounded-full bg-malicious" />}
              </button>
            )
          })}
        </nav>

        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {renderPage()}
        </div>
      </main>
    </div>
  )
}
