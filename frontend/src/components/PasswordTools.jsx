import { useState } from 'react'
import { scanPassword, generatePassword } from '../api'
import { useToast } from '../toast'
import { Icons } from './icons'
import { PageHeader, RiskBar, SectionCard, Skeleton, VerdictBadge } from './ui'

const STRENGTH_META = {
  weak: { verdict: 'malicious', label: 'Weak', cls: 'text-malicious', risk: 80 },
  moderate: { verdict: 'suspicious', label: 'Moderate', cls: 'text-suspicious', risk: 45 },
  safe: { verdict: 'safe', label: 'Strong', cls: 'text-safe', risk: 10 }
}

export default function PasswordTools() {
  const [password, setPassword] = useState('')
  const [result, setResult] = useState(null)
  const [checking, setChecking] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [generated, setGenerated] = useState('')
  const [copied, setCopied] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { toast } = useToast()

  const handleCheck = async () => {
    if (!password.trim()) {
      setError('Please enter a password')
      return
    }
    setChecking(true)
    setError(null)
    try {
      const res = await scanPassword(password)
      setResult(res)
    } catch (err) {
      setError(err.message)
    } finally {
      setChecking(false)
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const res = await generatePassword()
      setGenerated(res.password)
      setCopied(false)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setGenerating(false)
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generated)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
      toast('Password copied to clipboard')
    } catch {
      setCopied(false)
      toast('Clipboard access was blocked by your browser', 'error')
    }
  }

  const strengthMeta = STRENGTH_META[result?.strength] || STRENGTH_META.safe
  const busy = checking || generating

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Credentials"
        title="Password Tools"
        description="Analyze password strength and generate cryptographically secure passwords."
        icon={Icons.key}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard title="Check Password Strength" icon={Icons.key} subtitle="Entropy-based analysis">
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="pwd">Password</label>
              <div className="flex gap-2">
                <input
                  id="pwd"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onKeyDown={(event) => event.key === 'Enter' && handleCheck()}
                  placeholder="Enter password to check"
                  className="input min-w-0 flex-1"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="btn-ghost shrink-0"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button type="button" onClick={handleCheck} disabled={busy} className="btn-primary w-full">
              {checking ? (
                <><span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-900" /> Checking…</>
              ) : (
                <><Icons.key className="h-4 w-4" /> Check Strength</>
              )}
            </button>

            {error && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-malicious/40 bg-malicious/15 px-4 py-3 text-sm text-malicious">
                <Icons.warn className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </div>
            )}

            {checking && !result && (
              <div className="space-y-3 rounded-xl border border-line/60 bg-panel-alt/40 p-5" aria-busy="true">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            )}

            {result && (
              <div className="space-y-4 rounded-xl border border-line/60 bg-panel-alt/40 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Strength</p>
                    <p className={`text-2xl font-bold ${strengthMeta.cls}`}>{strengthMeta.label}</p>
                  </div>
                  <VerdictBadge verdict={strengthMeta.verdict} />
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">Entropy</span>
                    <span className="font-semibold text-strong">{result.entropy?.toFixed(1) || 'N/A'} bits</span>
                  </div>
                  <RiskBar value={strengthMeta.risk} height="h-2" />
                </div>
                {result.feedback && <p className="text-sm text-slate-300">{result.feedback}</p>}
              </div>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Generate Strong Password" icon={Icons.lock} subtitle="Cryptographically secure">
          <div className="space-y-4">
            <p className="muted">Generate a random, high-entropy password using the operating system's secure random source.</p>
            <button type="button" onClick={handleGenerate} disabled={busy} className="btn-safe w-full">
              {generating ? (
                <><span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-900" /> Generating…</>
              ) : (
                <><Icons.refresh className="h-4 w-4" /> Generate Password</>
              )}
            </button>

            {generated && (
              <div className="space-y-3 rounded-xl border border-line/60 bg-panel-alt/40 p-4">
                <p className="label">Generated Password</p>
                <div className="flex gap-2">
                  <input type="text" value={generated} readOnly className="input min-w-0 flex-1 font-mono text-[13px]" />
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="icon-btn shrink-0"
                    title="Copy to clipboard"
                    aria-label="Copy generated password"
                  >
                    {copied ? <Icons.check className="h-4 w-4 text-safe" /> : <Icons.copy className="h-4 w-4" />}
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
