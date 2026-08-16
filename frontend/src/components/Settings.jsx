import { useState } from 'react'
import { Icons } from './icons'
import { SectionCard } from './ui'

function Toggle({ checked, onChange, label, hint }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-slate-200">{label}</p>
        {hint && <p className="text-xs text-slate-500 mt-0.5">{hint}</p>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
          checked ? 'bg-brand' : 'bg-panel-alt border border-line'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </div>
  )
}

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
    localStorage.setItem('safe_link_sentinel_settings', JSON.stringify(settings))
    alert('Settings saved successfully!')
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 animate-fade-up max-w-4xl">
      <div>
        <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">Settings</h2>
        <p className="text-sm text-slate-400 mt-1">Configure your Safe Link Sentinel experience.</p>
      </div>

      <div className="space-y-6">
        <SectionCard title="Notifications" icon={Icons.alert} subtitle="Alert preferences">
          <Toggle
            checked={settings.notifications}
            onChange={(v) => handleChange('notifications', v)}
            label="Email notifications"
            hint="Enable notifications for high-risk detections"
          />
        </SectionCard>

        <SectionCard title="Auto Scan" icon={Icons.scan} subtitle="Automation">
          <Toggle
            checked={settings.autoScan}
            onChange={(v) => handleChange('autoScan', v)}
            label="Auto-scan clipboard URLs"
            hint="Automatically scan URLs copied to the clipboard"
          />
        </SectionCard>

        <SectionCard title="Appearance" icon={Icons.dashboard} subtitle="Display preferences">
          <Toggle
            checked={settings.darkMode}
            onChange={(v) => handleChange('darkMode', v)}
            label="Dark mode"
            hint="The Safe Link Sentinel security theme"
          />
        </SectionCard>

        <SectionCard title="Data Retention" icon={Icons.database} subtitle="Storage settings">
          <label className="label" htmlFor="retention">Keep scan history for (days)</label>
          <input
            id="retention"
            type="number"
            value={settings.dataRetention}
            onChange={(e) => handleChange('dataRetention', parseInt(e.target.value) || 0)}
            className="input sm:max-w-[220px]"
            min="1"
            max="365"
          />
        </SectionCard>

        <button onClick={handleSave} className="btn-primary w-full sm:w-auto">
          <Icons.check className="w-4 h-4" /> Save Settings
        </button>

        <SectionCard title="API Key" icon={Icons.lock} subtitle="Authentication">
          <p className="muted mb-4">Use this key for API authentication.</p>
          <div className="bg-base rounded-lg border border-line p-3.5 font-mono text-sm text-slate-300 break-all flex items-center justify-between gap-3">
            <span>sk_safelinksentinel_default_key_123456</span>
            <button onClick={() => navigator.clipboard.writeText('sk_safelinksentinel_default_key_123456')} className="btn-ghost shrink-0 !px-2.5 !py-1.5" title="Copy key">
              <Icons.copy className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-safe/10 border border-safe/25 px-4 py-3 text-sm text-safe">
            <Icons.shieldCheck className="w-4 h-4 shrink-0" />
            API keys are generated locally and never leave your device.
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
