import { useEffect, useState } from 'react'
import { useTheme } from '../theme'
import { useToast } from '../toast'
import { ConfirmDialog, PageHeader, SectionCard, StatusPill } from './ui'
import { Icons } from './icons'

const STORAGE_KEY = 'safe_link_sentinel_settings'
const DEFAULTS = {
  notifications: true,
  autoScan: false,
  dataRetention: 30
}

function readSettings() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    return {
      notifications: stored.notifications !== false,
      autoScan: Boolean(stored.autoScan),
      dataRetention: Number(stored.dataRetention) || DEFAULTS.dataRetention
    }
  } catch {
    return { ...DEFAULTS }
  }
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-strong">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
          checked ? 'bg-brand' : 'border border-line/70 bg-panel-alt'
        }`}
      >
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  )
}

export default function Settings() {
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()
  const [settings, setSettings] = useState(readSettings)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    const sync = () => setSettings(readSettings())
    window.addEventListener('sls-settings', sync)
    return () => window.removeEventListener('sls-settings', sync)
  }, [])

  const handleChange = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  const persist = (values) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(values))
      window.dispatchEvent(new Event('sls-settings'))
      return true
    } catch {
      return false
    }
  }

  const handleSave = () => {
    const saved = persist(settings)
    toast(saved ? 'Preferences saved on this device' : 'Could not save preferences', saved ? 'success' : 'error')
  }

  const handleReset = () => {
    const values = { ...DEFAULTS }
    const saved = persist(values)
    setSettings(values)
    setTheme('dark')
    setConfirmReset(false)
    toast(saved ? 'Preferences restored to defaults' : 'Could not reset preferences', saved ? 'success' : 'error')
  }

  const copyBaseUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/api`)
      toast('API base URL copied to clipboard')
    } catch {
      toast('Clipboard access was blocked by your browser', 'error')
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Preferences are stored locally on this device. No account or server-side profile is used."
        icon={Icons.settings}
        actions={<button type="button" onClick={handleSave} className="btn-primary"><Icons.check className="h-4 w-4" /> Save preferences</button>}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <SectionCard title="Alerts" icon={Icons.bell} subtitle="Workspace notification preferences">
            <div className="space-y-5">
              <Toggle
                checked={settings.notifications}
                onChange={(value) => handleChange('notifications', value)}
                label="Threat notification badge"
                hint="Show detected malicious and suspicious results in the top navigation."
              />
              <div className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${settings.notifications ? 'border-safe/30 bg-safe/10' : 'border-line/60 bg-panel-alt/40'}`}>
                <span className="text-xs text-slate-400">Current state</span>
                <StatusPill status={settings.notifications ? 'operational' : 'unavailable'} text={settings.notifications ? 'Enabled' : 'Hidden'} />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Appearance" icon={Icons.dashboard} subtitle="Display preferences">
            <div className="space-y-5">
              <Toggle
                checked={theme === 'dark'}
                onChange={(value) => setTheme(value ? 'dark' : 'light')}
                label="Dark mode"
                hint="Dark mode is the default. Your choice is applied immediately and saved locally."
              />
              <div className="flex items-center gap-2 rounded-xl border border-line/60 bg-panel-alt/40 px-3 py-2.5 text-xs text-slate-400">
                <Icons.sun className="h-4 w-4 text-brand" />
                Active theme: <span className="font-semibold text-strong">{theme === 'dark' ? 'Dark' : 'Light'}</span>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Automation" icon={Icons.scan} subtitle="Local preference">
            <Toggle
              checked={settings.autoScan}
              onChange={(value) => handleChange('autoScan', value)}
              label="Prefer clipboard quick scans"
              hint="Stored as a preference. Browser permissions do not allow a passive background clipboard watcher."
            />
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Data retention" icon={Icons.database} subtitle="History preference">
            <label className="label" htmlFor="retention">Keep scan history for (days)</label>
            <input
              id="retention"
              type="number"
              value={settings.dataRetention}
              onChange={(event) => handleChange('dataRetention', Math.max(1, Math.min(365, Number(event.target.value) || 1)))}
              className="input max-w-[220px]"
              min="1"
              max="365"
            />
            <p className="mt-3 text-xs text-slate-500">
              This value is stored locally. The current build keeps all scan records and does not run a cleanup job.
            </p>
          </SectionCard>

          <SectionCard title="API access" icon={Icons.lock} subtitle="Local integration">
            <p className="muted">No API key is required for this local installation.</p>
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-line/60 bg-panel-deep p-4 sm:flex-row sm:items-center sm:justify-between">
              <code className="break-all font-mono text-sm text-brand">{window.location.origin}/api</code>
              <button type="button" onClick={copyBaseUrl} className="btn-ghost shrink-0"><Icons.copy className="h-4 w-4" /> Copy URL</button>
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-safe/25 bg-safe/10 px-4 py-3 text-xs text-slate-300">
              <Icons.shieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-safe" />
              Requests stay on this host unless you deliberately expose the service on your network.
            </div>
          </SectionCard>

          <SectionCard title="Reset preferences" icon={Icons.refresh} subtitle="Local data only">
            <p className="muted">Restore theme and workspace preferences to their defaults. Stored scan history is not affected.</p>
            <button type="button" onClick={() => setConfirmReset(true)} className="btn-danger mt-4">
              <Icons.refresh className="h-4 w-4" /> Reset preferences
            </button>
          </SectionCard>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset local preferences?"
        message="Theme, alert badge and automation preferences will return to defaults. Scan history and reports will remain."
        confirmLabel="Reset preferences"
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  )
}
