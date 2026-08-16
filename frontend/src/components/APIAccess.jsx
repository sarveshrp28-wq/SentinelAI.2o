import { Icons } from './icons'
import { SectionCard } from './ui'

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
  return (
    <div className="p-6 lg:p-8 space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">API Access</h2>
        <p className="text-sm text-slate-400 mt-1">Integrate Safe Link Sentinel threat scanning into your own applications.</p>
      </div>

      <div className="card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label mb-1.5">Base URL</p>
          <code className="text-brand font-mono text-sm">{window.location.origin}/api</code>
        </div>
        <button onClick={() => navigator.clipboard.writeText(`${window.location.origin}/api`)} className="btn-ghost">
          <Icons.copy className="w-4 h-4" /> Copy
        </button>
      </div>

      <SectionCard title="Endpoints" icon={Icons.plug} subtitle="REST API reference">
        <div className="space-y-3">
          {endpoints.map((ep, i) => (
            <div key={i} className="flex items-start gap-4 bg-base rounded-xl border border-line p-4">
              <span className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap ${
                ep.method === 'GET' ? 'bg-brand/10 text-brand border border-brand/25' : 'bg-safe/10 text-safe border border-safe/25'
              }`}>
                {ep.method}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-mono text-sm text-slate-200">{ep.path}</p>
                <p className="text-sm text-slate-500 mt-1">{ep.desc}</p>
                {ep.body !== 'N/A' && (
                  <div className="mt-3 bg-panel rounded-lg p-3 text-xs text-slate-300 font-mono overflow-x-auto border border-line">
                    {ep.body}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Example Request" icon={Icons.scan} subtitle="cURL">
        <pre className="bg-panel rounded-lg p-4 text-xs text-slate-300 overflow-x-auto border border-line leading-relaxed font-mono">
{`curl -X POST ${window.location.origin}/api/scan/url \\
  -H "Content-Type: application/json" \\
  -d '{"url": "https://example.com"}'`}
        </pre>
      </SectionCard>
    </div>
  )
}
