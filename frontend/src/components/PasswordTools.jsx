import { useState } from 'react'
import { scanPassword, generatePassword } from '../api'

export default function PasswordTools() {
  const [password, setPassword] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [generated, setGenerated] = useState('')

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

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold">Password Tools</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Password Strength Checker */}
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
          <h3 className="text-xl font-semibold mb-4">Check Password Strength</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password to check"
                className="w-full bg-[#0B1220] border border-[#2D5A8C] rounded px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-green-500"
              />
            </div>

            <button
              onClick={handleCheck}
              disabled={loading}
              className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-600 text-white font-semibold py-2 rounded-lg transition"
            >
              {loading ? 'Checking...' : 'Check Strength'}
            </button>

            {error && <div className="text-red-400 text-sm">{error}</div>}
          </div>

          {result && (
            <div className="mt-6 space-y-4">
              <div className="bg-[#0B1220] rounded p-4">
                <p className="text-gray-400 text-sm">Strength</p>
                <p className={`text-2xl font-bold ${
                  result.strength === 'weak' ? 'text-red-400' :
                  result.strength === 'moderate' ? 'text-yellow-400' :
                  'text-green-400'
                }`}>
                  {result.strength.toUpperCase()}
                </p>
              </div>

              <div className="bg-[#0B1220] rounded p-4">
                <p className="text-gray-400 text-sm">Entropy</p>
                <p className="text-xl font-semibold text-purple-400">{result.entropy?.toFixed(1) || 'N/A'} bits</p>
              </div>

              {result.feedback && (
                <div className="bg-[#0B1220] rounded p-4">
                  <p className="text-gray-400 text-sm mb-2">Feedback</p>
                  <p className="text-white text-sm">{result.feedback}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Password Generator */}
        <div className="bg-[#1F3A5F] border border-[#2D5A8C] rounded-lg p-6">
          <h3 className="text-xl font-semibold mb-4">Generate Strong Password</h3>
          <div className="space-y-4">
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-600 text-white font-semibold py-2 rounded-lg transition"
            >
              {loading ? 'Generating...' : 'Generate Password'}
            </button>

            {generated && (
              <div className="bg-[#0B1220] rounded p-4 space-y-3">
                <p className="text-gray-400 text-sm">Generated Password</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={generated}
                    readOnly
                    className="flex-1 bg-[#111827] border border-[#2D5A8C] rounded px-3 py-2 text-green-400 font-mono text-sm"
                  />
                  <button
                    onClick={() => navigator.clipboard.writeText(generated)}
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded transition"
                  >
                    Copy
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
