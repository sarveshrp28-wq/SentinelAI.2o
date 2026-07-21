const BASE_DASHBOARD = '/api/dashboard'
const BASE_SCAN = '/api/scan'

export async function fetchStats() {
  const res = await fetch(`${BASE_DASHBOARD}/stats`)
  if (!res.ok) throw new Error('Failed to fetch stats')
  return res.json()
}

export async function fetchHistory(limit = 25) {
  const res = await fetch(`${BASE_DASHBOARD}/history?limit=${limit}`)
  if (!res.ok) throw new Error('Failed to fetch history')
  const json = await res.json()
  return json.scans
}

export async function scanUrl(url) {
  const res = await fetch(`${BASE_SCAN}/url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  })
  if (!res.ok) throw new Error('Failed to scan URL')
  return res.json()
}

export async function scanMessage(text) {
  const res = await fetch(`${BASE_SCAN}/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  })
  if (!res.ok) throw new Error('Failed to scan message')
  return res.json()
}

export async function scanWebsite(url) {
  const res = await fetch(`${BASE_SCAN}/website`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  })
  if (!res.ok) throw new Error('Failed to scan website')
  return res.json()
}

export async function scanPassword(password) {
  const res = await fetch(`${BASE_SCAN}/password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  })
  if (!res.ok) throw new Error('Failed to check password')
  return res.json()
}

export async function generatePassword() {
  const res = await fetch(`${BASE_SCAN}/password/generate`)
  if (!res.ok) throw new Error('Failed to generate password')
  return res.json()
}

export async function uploadQRImage(file) {
  const formData = new FormData()
  formData.append('image', file)
  const res = await fetch(`${BASE_SCAN}/qr`, {
    method: 'POST',
    body: formData
  })
  if (!res.ok) throw new Error('Failed to scan QR code')
  return res.json()
}

export async function getReport(scanId) {
  return `${BASE_SCAN}/report/${scanId}`
}
