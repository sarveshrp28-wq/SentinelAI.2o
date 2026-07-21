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
import Sidebar from './components/Sidebar'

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
    <div className="flex h-screen bg-[#0B1220] text-white">
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} />
      <main className="flex-1 overflow-auto">
        {renderPage()}
      </main>
    </div>
  )
}
