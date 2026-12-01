const configuredBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
const devHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost'
const defaultDevBase = import.meta.env.DEV
  ? `http://${devHost}:${import.meta.env.VITE_API_PORT || '5000'}`
  : ''
const API_BASE = configuredBase || defaultDevBase
const TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS) || 30000

const apiUrl = (path) => `${API_BASE}${path}`

export class ApiError extends Error {
  constructor(message, code = 'api_error', status = null) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

function statusMessage(status, serverMessage) {
  if (serverMessage) return serverMessage
  if (status === 400) return 'The request was invalid. Check your input and try again.'
  if (status === 404) return 'The scan service endpoint could not be found.'
  if (status === 413) return 'The uploaded file is too large.'
  if (status >= 500) return 'The scan service encountered an error. Please retry.'
  return `The scan service returned an error (${status}).`
}

async function request(path, options = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
  const isForm = options.body instanceof FormData
  const headers = isForm || !options.body
    ? options.headers
    : { 'Content-Type': 'application/json', ...options.headers }

  try {
    const res = await fetch(apiUrl(path), {
      ...options,
      headers,
      signal: controller.signal
    })

    let payload = null
    try {
      payload = await res.json()
    } catch (parseError) {
      console.error('[Safe Link Sentinel] Invalid JSON response', { path, status: res.status, parseError })
    }

    if (!res.ok) {
      const serverMessage = typeof payload?.error === 'string' ? payload.error : null
      const error = new ApiError(statusMessage(res.status, serverMessage), 'api_error', res.status)
      console.error('[Safe Link Sentinel] API error', { path, status: res.status, payload })
      throw error
    }

    if (payload === null) {
      throw new ApiError('The scan service returned an unreadable response.', 'invalid_response', res.status)
    }

    return payload
  } catch (error) {
    if (error instanceof ApiError) throw error

    if (error.name === 'AbortError') {
      console.error('[Safe Link Sentinel] Request timed out', { path, timeoutMs: TIMEOUT_MS })
      throw new ApiError('The scan took too long. Check your connection and try again.', 'timeout')
    }

    console.error('[Safe Link Sentinel] Network request failed', { path, base: API_BASE || 'same-origin', error })
    throw new ApiError(
      'Cannot reach the Safe Link Sentinel backend. Start the API service and try again.',
      'network'
    )
  } finally {
    clearTimeout(timeout)
  }
}

export async function fetchStats() {
  return request('/api/dashboard/stats')
}

export async function fetchHistory(limit = 25) {
  const json = await request(`/api/dashboard/history?limit=${encodeURIComponent(limit)}`)
  return json.scans
}

export async function fetchHealth() {
  return request('/api/dashboard/health')
}

export async function scanUrl(url) {
  return request('/api/scan/url', {
    method: 'POST',
    body: JSON.stringify({ url })
  })
}

export async function scanMessage(text) {
  return request('/api/scan/message', {
    method: 'POST',
    body: JSON.stringify({ text })
  })
}

export async function scanWebsite(url) {
  return request('/api/scan/website', {
    method: 'POST',
    body: JSON.stringify({ url })
  })
}

export async function scanPassword(password) {
  return request('/api/scan/password', {
    method: 'POST',
    body: JSON.stringify({ password })
  })
}

export async function generatePassword(length = 16, symbols = true) {
  const query = new URLSearchParams({ length: String(length), symbols: symbols ? '1' : '0' })
  return request(`/api/scan/password/generate?${query}`)
}

export async function uploadQRImage(file) {
  const formData = new FormData()
  formData.append('image', file)
  return request('/api/scan/qr', {
    method: 'POST',
    body: formData
  })
}

export async function getReport(scanId) {
  return apiUrl(`/api/scan/report/${encodeURIComponent(scanId)}`)
}
