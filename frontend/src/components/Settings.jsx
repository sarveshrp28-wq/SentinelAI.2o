import { useState } from 'react'

export default function Settings() {
  const [settings, setSettings] = useState({
    notifications: true,
    autoScan: false,
    darkMode: true,
    dataRetention: 30,
  })

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const handleSave = () => {
    localStorage.setItem('sentinelai_settings', JSON.stringify(settings))
    alert('Settings saved successfully!')
  }

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Settings</h2>

      <div className="space-y-6 max-w-2xl">
        {/* Notifications */}
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Notifications</h3>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.notifications}
              onChange={(e) => handleChange('notifications', e.target.checked)}
              className="w-5 h-5"
            />
            <span>Enable email notifications for high-risk detections</span>
          </label>
        </div>

        {/* Auto Scan */}
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Auto Scan</h3>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoScan}
              onChange={(e) => handleChange('autoScan', e.target.checked)}
              className="w-5 h-5"
            />
            <span>Automatically scan URLs from clipboard</span>
          </label>
        </div>

        {/* Theme */}
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Theme</h3>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.darkMode}
              onChange={(e) => handleChange('darkMode', e.target.checked)}
              className="w-5 h-5"
            />
            <span>Dark Mode (Enabled)</span>
          </label>
        </div>

        {/* Data Retention */}
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Data Retention</h3>
          <div className="space-y-3">
            <label className="block text-sm text-gray-400">Keep scan history for (days)</label>
            <input
              type="number"
              value={settings.dataRetention}
              onChange={(e) => handleChange('dataRetention', parseInt(e.target.value))}
              className="w-full bg-[#0B1220] border border-[#2D5A8C] rounded px-3 py-2 text-white focus:outline-none focus:border-green-500"
              min="1"
              max="365"
            />
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 rounded-lg transition"
        >
          Save Settings
        </button>
      </div>

      {/* API Key Section */}
      <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6 max-w-2xl">
        <h3 className="text-lg font-semibold mb-4">API Key</h3>
        <p className="text-sm text-gray-400 mb-4">Use this key for API authentication</p>
        <div className="bg-[#0B1220] rounded p-3 font-mono text-sm text-gray-300 break-all">
          sk_sentinelai_default_key_123456
        </div>
        <button className="mt-3 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm transition">
          Regenerate Key
        </button>
      </div>
    </div>
  )
}
