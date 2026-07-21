export default function Sidebar({ currentPage, onNavigate }) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊', section: 'INSIGHTS' },
    { id: 'scanner', label: 'Threat Scanner', icon: '🔍', section: 'ANALYSIS' },
    { id: 'website', label: 'Website Analyzer', icon: '🌐', section: 'ANALYSIS' },
    { id: 'password', label: 'Password Tools', icon: '🔐', section: 'ANALYSIS' },
    { id: 'history', label: 'Scan History', icon: '📜', section: 'MANAGEMENT' },
    { id: 'reports', label: 'Reports', icon: '📄', section: 'MANAGEMENT' },
    { id: 'alerts', label: 'Alerts', icon: '⚠️', section: 'MANAGEMENT' },
    { id: 'api', label: 'API Access', icon: '⚙️', section: 'DEVELOPER' },
    { id: 'settings', label: 'Settings', icon: '⚙️', section: 'DEVELOPER' },
  ]

  const sections = ['ANALYSIS', 'INSIGHTS', 'MANAGEMENT', 'DEVELOPER']
  const grouped = {}
  sections.forEach(s => grouped[s] = [])
  menuItems.forEach(item => grouped[item.section].push(item))

  return (
    <div className="w-64 bg-[#111827] border-r border-[#1F3A5F] overflow-y-auto">
      {/* Logo */}
      <div className="p-6 border-b border-[#1F3A5F]">
        <h1 className="text-2xl font-bold text-green-400">SentinelAI</h1>
        <p className="text-xs text-gray-500 mt-1">Security Platform</p>
      </div>

      {/* Menu */}
      <nav className="p-4 space-y-8">
        {sections.map(section => (
          <div key={section}>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 mb-3">
              {section}
            </p>
            <div className="space-y-2">
              {grouped[section].map(item => (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === item.id
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                      : 'text-gray-300 hover:bg-[#1F3A5F] hover:text-white'
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </div>
  )
}
