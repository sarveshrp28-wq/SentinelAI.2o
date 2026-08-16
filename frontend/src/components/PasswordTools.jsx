import { useState } from 'react'
import { scanPassword, generatePassword } from '../api'
import { Icons } from './icons'
import { SectionCard, VerdictBadge } from './ui'

export default function PasswordTools() {
  const [password, setPassword] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [generated, setGenerated] = useState('')
  const [copied, setCopied] = useState(false)

  const handleCheck = async () => {
    if (!password.trim()) {
      setError('Please enter a password')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await scanPassword(password)
      setResult(res)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async () => {
    setLoading(true)
    try {
      const res = await generatePassword()
      setGenerated(res.password)
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const strength = result?.strength
  const strengthMeta = strength === 'weak'
    ? { verdict: 'malicious', label: 'Weak', bar: 'bg-malicious', cls: 'text-malicious' }
    : strength === 'moderate'
      ? { verdict: 'suspicious', label: 'Moderate', bar: 'bg-suspicious', cls: 'text-suspicious' }
      : { verdict: 'safe', label: 'Strong', bar: 'bg-safe', cls: 'text-safe' }

  return (
    <div className="p-6 lg:p-8 space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">Password Tools</h2>
        <p className="text-sm text-slate-400 mt-1">Analyze password strength and generate cryptographically secure passwords.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard title="Check Password Strength" icon={Icons.key} subtitle="Entropy-based analysis">
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="pwd">Password</label>
              <input
                id="pwd"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
                placeholder="Enter password to check"
                className="input"
              />
            </div>
            <button onClick={handleCheck} disabled={loading} className="btn-primary w-full">
              {loading ? (
                <><span className="w-4 h-4 rounded-full border-2 border-slate-900/30 border-t-slate-900 animate-spin" /> Checking…</>
              ) : (
                <><Icons.key className="w-4 h-4" /> Check Strength</>
              )}
            </button>
            {error && (
              <div className="flex items-start gap-2.5 rounded-lg bg-malicious/15 border border-malicious/40 px-4 py-3 text-sm text-malicious">
                <Icons.warn className="w-4 h-4 mt-0.5 shrink-0" />{error}
              </div>
            )}

            {result && (
              <div className="mt-4 space-y-4 bg-base rounded-xl border border-line p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">Strength</p>
                    <p className={`text-2xl font-bold ${strengthMeta.cls}`}>{strengthMeta.label}</p>
                  </div>
                  <VerdictBadge verdict={strengthMeta.verdict} />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-400">Entropy</span>
                    <span className="text-slate-100 font-semibold">{result.entropy?.toFixed(1) || 'N/A'} bits</span>
                  </div>
                  <div className="w-full bg-panel rounded-full h-2 overflow-hidden">
                    <div className={`h-full rounded-full ${strengthMeta.bar}`} style={{ width: `${Math.min(100, (result.entropy || 0) * 2)}%` }} />
                  </div>
                </div>
                {result.feedback && <p className="text-sm text-slate-300">{result.feedback}</p>}
              </div>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Generate Strong Password" icon={Icons.lock} subtitle="Cryptographically secure">
          <div className="space-y-4">
            <p className="muted">Generate a random, high-entropy password using the operating system's secure random source.</p>
            <button onClick={handleGenerate} disabled={loading} className="btn-safe w-full">
              {loading ? (
                <><span className="w-4 h-4 rounded-full border-2 border-slate-900/30 border-t-slate-900 animate-spin" /> Generating…</>
              ) : (
                <><Icons.refresh className="w-4 h-4" /> Generate Password</>
              )}
            </button>

            {generated && (
              <div className="bg-base rounded-xl border border-line p-4 space-y-3">
                <p className="label">Generated Password</p>
                <div className="flex gap-2">
                  <input type="text" value={generated} readOnly className="input flex-1 font-mono text-[13px]" />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generated)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1500)
                    }}
                    className="btn-ghost shrink-0"
                    title="Copy to clipboard"
                  >
                    {copied ? <Icons.check className="w-4 h-4 text-safe" /> : <Icons.copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
