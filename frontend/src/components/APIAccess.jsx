import { useToast } from '../toast'
import { Icons } from './icons'
import { PageHeader, SectionCard } from './ui'

const endpoints = [
  { method: 'POST', path: '/api/scan/url', desc: 'Scan a URL for phishing threats', body: '{"url": "https://example.com"}' },
  { method: 'POST', path: '/api/scan/message', desc: 'Analyze email/message text', body: '{"text": "Suspicious message..."}' },
  { method: 'POST', path: '/api/scan/website', desc: 'Analyze website security', body: '{"url": "https://example.com"}' },
  { method: 'POST', path: '/api/scan/password', desc: 'Check password strength', body: '{"password": "MyPassword123"}' },
  { method: 'POST', path: '/api/scan/qr', desc: 'Decode and analyze QR code', body: 'multipart/form-data (image)' },
  { method: 'GET', path: '/api/scan/password/generate', desc: 'Generate secure password', body: 'N/A' },
  { method: 'GET', path: '/api/dashboard/stats', desc: 'Get dashboard statistics', body: 'N/A' },
  { method: 'GET', path: '/api/dashboard/history', desc: 'Get scan history', body: 'N/A' }
]

export default function APIAccess() {
  const { toast } = useToast()
  const baseUrl = `${window.location.origin}/api`
  const curlExample = `curl -X POST ${baseUrl}/scan/url \\
  -H "Content-Type: application/json" \\
  -d '{"url": "https://example.com"}'`

  const copyText = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value)
      toast(`${label} copied to clipboard`)
    } catch {
      toast('Clipboard access was blocked by your browser', 'error')
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Integration"
        title="API Access"
        description="Integrate Safe Link Sentinel threat scanning into your own applications."
        icon={Icons.plug}
      />

      <SectionCard
        title="Base URL"
        icon={Icons.globe}
        subtitle="Local service endpoint"
        actions={
          <button type="button" onClick={() => copyText(baseUrl, 'Base URL')} className="btn-ghost shrink-0">
            <Icons.copy className="h-4 w-4" /> Copy base URL
          </button>
        }
      >
        <code className="block overflow-x-auto whitespace-nowrap font-mono text-sm text-brand scrollbar-thin">{baseUrl}</code>
      </SectionCard>

      <SectionCard title="Endpoints" icon={Icons.plug} subtitle="REST API reference">
        <div className="space-y-3">
          {endpoints.map((ep) => (
            <div key={ep.path} className="rounded-xl border border-line/60 bg-panel-alt/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`badge shrink-0 ${
                    ep.method === 'GET' ? 'border-brand/30 bg-brand/10 text-brand' : 'border-safe/30 bg-safe/10 text-safe'
                  }`}>
                    {ep.method}
                  </span>
                  <code className="break-all font-mono text-sm text-strong">{ep.path}</code>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(`${baseUrl}${ep.path}`, ep.path)}
                  className="icon-btn shrink-0"
                  aria-label={`Copy ${ep.path}`}
                  title="Copy full endpoint URL"
                >
                  <Icons.copy className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-sm text-slate-400">{ep.desc}</p>
              {ep.body !== 'N/A' && (
                <div className="mt-3 overflow-x-auto rounded-lg border border-line/60 bg-panel-deep p-3 font-mono text-xs text-slate-300 scrollbar-thin">
                  {ep.body}
                </div>
              )}
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Example Request"
        icon={Icons.terminal}
        subtitle="cURL"
        actions={
          <button type="button" onClick={() => copyText(curlExample, 'cURL example')} className="btn-ghost shrink-0">
            <Icons.copy className="h-4 w-4" /> Copy
          </button>
        }
      >
        <pre className="overflow-x-auto rounded-lg border border-line/60 bg-panel-deep p-4 font-mono text-xs leading-relaxed text-slate-300 scrollbar-thin">
{curlExample}
        </pre>
      </SectionCard>
    </div>
  )
}
