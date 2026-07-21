export default function APIAccess() {
  const endpoints = [
    { method: 'POST', path: '/api/scan/url', desc: 'Scan a URL for phishing threats', body: '{"url": "https://example.com"}' },
    { method: 'POST', path: '/api/scan/message', desc: 'Analyze email/message text', body: '{"text": "Suspicious message..."}' },
    { method: 'POST', path: '/api/scan/website', desc: 'Analyze website security', body: '{"url": "https://example.com"}' },
    { method: 'POST', path: '/api/scan/password', desc: 'Check password strength', body: '{"password": "MyPassword123"}' },
    { method: 'POST', path: '/api/scan/qr', desc: 'Decode and analyze QR code', body: 'multipart/form-data (image)' },
    { method: 'GET', path: '/api/scan/password/generate', desc: 'Generate secure password', body: 'N/A' },
    { method: 'GET', path: '/api/dashboard/stats', desc: 'Get dashboard statistics', body: 'N/A' },
    { method: 'GET', path: '/api/dashboard/history', desc: 'Get scan history', body: 'N/A' },
  ]

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">API Access</h2>

      <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">Base URL</h3>
        <code className="bg-[#0B1220] p-3 rounded text-green-400 block">http://localhost:5000/api</code>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Endpoints</h3>
        {endpoints.map((ep, i) => (
          <div key={i} className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-4">
            <div className="flex items-start gap-4">
              <div className={`px-3 py-1 rounded text-xs font-bold whitespace-nowrap ${
                ep.method === 'GET' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'
              }`}>
                {ep.method}
              </div>
              <div className="flex-1">
                <p className="font-mono text-sm text-gray-300">{ep.path}</p>
                <p className="text-sm text-gray-400 mt-1">{ep.desc}</p>
                {ep.body !== 'N/A' && (
                  <div className="mt-3 bg-[#0B1220] p-2 rounded text-xs text-gray-300 font-mono overflow-x-auto">
                    {ep.body}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-blue-500/10 border border-blue-500/50 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-400 mb-2">Example Request</h3>
        <pre className="bg-[#0B1220] p-4 rounded text-xs text-gray-300 overflow-x-auto">
{`curl -X POST http://localhost:5000/api/scan/url \\
  -H "Content-Type: application/json" \\
  -d '{"url": "https://example.com"}'`}
        </pre>
      </div>
    </div>
  )
}
