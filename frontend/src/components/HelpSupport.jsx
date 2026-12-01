import { useToast } from '../toast'
import { PageHeader, SectionCard } from './ui'
import { Icons } from './icons'

const GUIDES = [
  {
    id: 'url',
    title: 'Scan a URL',
    icon: Icons.link,
    steps: ['Open Threat Scanner and keep URL Scan selected.', 'Paste the full URL, including the scheme.', 'Select Scan Now and review the verdict, risk score and detection signals.']
  },
  {
    id: 'message',
    title: 'Check an email or message',
    icon: Icons.scan,
    steps: ['Open Threat Scanner and select Message / Email.', 'Paste the message body or headers.', 'Select Scan Now to inspect phishing indicators.']
  },
  {
    id: 'qr',
    title: 'Analyze a QR code',
    icon: Icons.qr,
    steps: ['Open Threat Scanner and select QR Code.', 'Choose a PNG, JPG, WEBP or BMP image.', 'The decoded URL is analyzed with the same URL engine.']
  },
  {
    id: 'website',
    title: 'Audit website security',
    icon: Icons.globe,
    steps: ['Open Website Analyzer.', 'Enter the website URL.', 'Review SSL, response headers, reputation and the composite security score.']
  }
]

export default function HelpSupport({ onNavigate }) {
  const { toast } = useToast()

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
        eyebrow="Documentation"
        title="Help & Support"
        description="Practical guidance for using the local Safe Link Sentinel analysis workspace."
        icon={Icons.help}
        actions={onNavigate && <button type="button" onClick={() => onNavigate('api')} className="btn-ghost"><Icons.terminal className="h-4 w-4" /> API reference</button>}
      />

      <div className="grid gap-4 md:grid-cols-2">
        {GUIDES.map((guide) => (
          <SectionCard key={guide.id} title={guide.title} icon={guide.icon}>
            <ol className="space-y-3">
              {guide.steps.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm text-slate-300">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-[11px] font-bold text-brand">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            {onNavigate && (
              <button type="button" onClick={() => onNavigate(guide.id === 'website' ? 'website' : 'scanner')} className="btn-ghost mt-5">
                Open tool <Icons.arrowRight className="h-4 w-4" />
              </button>
            )}
          </SectionCard>
        ))}
      </div>

      <SectionCard title="Reading results" icon={Icons.shieldCheck} subtitle="Verdicts and scores">
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-xl border border-safe/30 bg-safe/10 p-4">
            <p className="font-semibold text-safe">Safe</p>
            <p className="mt-1 text-xs text-slate-400">No significant indicators were found by the engines that ran for this scan.</p>
          </div>
          <div className="rounded-xl border border-suspicious/30 bg-suspicious/10 p-4">
            <p className="font-semibold text-suspicious">Suspicious</p>
            <p className="mt-1 text-xs text-slate-400">One or more indicators warrant manual review before trusting the target.</p>
          </div>
          <div className="rounded-xl border border-malicious/30 bg-malicious/10 p-4">
            <p className="font-semibold text-malicious">Malicious</p>
            <p className="mt-1 text-xs text-slate-400">High-risk indicators were detected. Avoid the target and review the PDF report.</p>
          </div>
        </div>
        <p className="muted mt-4 text-xs">Risk is scored from 0 to 100. Confidence reflects the strength of the rule and ML signals, not an external intelligence feed.</p>
      </SectionCard>

      <SectionCard title="Privacy and availability" icon={Icons.lock} subtitle="How local data is handled">
        <ul className="space-y-2 text-sm text-slate-300">
          <li className="flex items-start gap-2"><Icons.check className="mt-0.5 h-4 w-4 shrink-0 text-safe" /> Password checks run in memory and are never saved.</li>
          <li className="flex items-start gap-2"><Icons.check className="mt-0.5 h-4 w-4 shrink-0 text-safe" /> Uploaded QR images are deleted immediately after decoding.</li>
          <li className="flex items-start gap-2"><Icons.check className="mt-0.5 h-4 w-4 shrink-0 text-safe" /> Detection runs locally with rule engines and a bundled ML model.</li>
          <li className="flex items-start gap-2"><Icons.warn className="mt-0.5 h-4 w-4 shrink-0 text-suspicious" /> Host status indicators such as firewall, IDS, MFA, SIEM and patching are unavailable because the app has no telemetry source for them.</li>
        </ul>
      </SectionCard>

      <SectionCard title="Troubleshooting" icon={Icons.help} subtitle="Common issues">
        <div className="space-y-3 text-sm">
          <div className="rounded-xl border border-line/60 bg-panel-alt/40 p-4">
            <p className="font-semibold text-strong">A scan reports a connection error</p>
            <p className="mt-1 text-xs text-slate-400">Website analysis performs a live request. Confirm network access and that the target responds, then retry.</p>
          </div>
          <div className="rounded-xl border border-line/60 bg-panel-alt/40 p-4">
            <p className="font-semibold text-strong">Charts stay empty</p>
            <p className="mt-1 text-xs text-slate-400">Charts use stored scan records. Run a scan and refresh the dashboard. Forecasts need at least four days of dated activity.</p>
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-line/60 bg-panel-alt/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-strong">Integrating another application?</p>
              <p className="mt-1 text-xs text-slate-400">Copy the local API base URL for REST integration.</p>
            </div>
            <button type="button" onClick={copyBaseUrl} className="btn-ghost shrink-0"><Icons.copy className="h-4 w-4" /> Copy base URL</button>
          </div>
        </div>
      </SectionCard>
    </div>
  )
}
