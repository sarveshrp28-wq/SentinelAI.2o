const TYPE_LABELS = {
  url: 'URL target',
  message: 'Email / message',
  qr: 'QR capture',
  website: 'Cloud service',
  password: 'Credential check'
}

const SYSTEM_TYPES = {
  website: 'Cloud service',
  url: 'Web target',
  qr: 'Endpoint capture',
  message: 'Identity / inbox',
  password: 'Credential vault'
}

export function formatDay(value) {
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

export function domainFromTarget(target = '') {
  const raw = String(target).trim()
  if (!raw) return 'Unknown target'
  try {
    const parsed = new URL(raw.includes('://') ? raw : `https://${raw}`)
    return parsed.hostname.replace(/^www\./, '') || raw
  } catch {
    return raw.split(/[\s/?#]/)[0].slice(0, 80) || 'Unknown target'
  }
}

export function summarizeSystems(scans = []) {
  const groups = new Map()
  scans.forEach((scan) => {
    const domain = domainFromTarget(scan.target)
    const current = groups.get(domain) || {
      id: domain,
      domain,
      scans: 0,
      malicious: 0,
      suspicious: 0,
      safe: 0,
      riskTotal: 0,
      lastSeen: scan.created_at,
      types: new Set(),
      worstRisk: 0,
      worstVerdict: 'safe'
    }
    current.scans += 1
    current.riskTotal += Number(scan.risk_score) || 0
    current.types.add(SYSTEM_TYPES[scan.scan_type] || TYPE_LABELS[scan.scan_type] || scan.scan_type)
    if (scan.verdict === 'malicious') current.malicious += 1
    if (scan.verdict === 'suspicious') current.suspicious += 1
    if (scan.verdict === 'safe') current.safe += 1
    const risk = Number(scan.risk_score) || 0
    if (risk > current.worstRisk) {
      current.worstRisk = risk
      current.worstVerdict = scan.verdict || 'safe'
    }
    if (new Date(scan.created_at) > new Date(current.lastSeen)) current.lastSeen = scan.created_at
    groups.set(domain, current)
  })

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      types: Array.from(group.types),
      avgRisk: Math.round(group.riskTotal / group.scans),
      securityScore: Math.max(0, 100 - Math.round(group.riskTotal / group.scans))
    }))
    .sort((a, b) => b.worstRisk - a.worstRisk || b.scans - a.scans)
}

function linearFit(values) {
  const n = values.length
  if (n < 3) return null
  const meanX = (n - 1) / 2
  const meanY = values.reduce((sum, value) => sum + value, 0) / n
  let numerator = 0
  let denominator = 0
  values.forEach((value, index) => {
    numerator += (index - meanX) * (value - meanY)
    denominator += (index - meanX) ** 2
  })
  if (denominator === 0) return null
  const slope = numerator / denominator
  return { slope, intercept: meanY - slope * meanX }
}

function addDays(day, amount) {
  const date = new Date(`${day}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return day
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

export function buildForecast(byDay = [], horizon = 3) {
  const actual = byDay.map((item) => ({
    day: item.day,
    label: formatDay(item.day),
    scans: Number(item.count) || 0,
    threats: Number(item.malicious) || 0,
    safe: Number(item.safe) || 0,
    suspicious: Number(item.suspicious) || 0
  }))

  if (actual.length < 4) return { actual, projected: [], enoughData: false }

  const threatFit = linearFit(actual.map((item) => item.threats))
  const scanFit = linearFit(actual.map((item) => item.scans))
  const lastDay = actual[actual.length - 1].day
  const projected = Array.from({ length: horizon }, (_, index) => {
    const x = actual.length + index
    return {
      day: addDays(lastDay, index + 1),
      label: formatDay(addDays(lastDay, index + 1)),
      threatForecast: threatFit ? Math.max(0, Math.round(threatFit.intercept + threatFit.slope * x)) : null,
      scanForecast: scanFit ? Math.max(0, Math.round(scanFit.intercept + scanFit.slope * x)) : null,
      projected: true
    }
  })

  return { actual, projected, enoughData: true }
}

export function trendSummary(byDay = []) {
  const values = byDay.map((item) => Number(item.malicious) || 0)
  if (values.length < 4) return null
  const midpoint = Math.floor(values.length / 2)
  const previous = values.slice(0, midpoint).reduce((a, b) => a + b, 0) / midpoint
  const recent = values.slice(midpoint).reduce((a, b) => a + b, 0) / (values.length - midpoint)
  if (previous === 0 && recent === 0) return { direction: 'flat', change: 0 }
  const change = previous === 0 ? 100 : Math.round(((recent - previous) / previous) * 100)
  return { direction: change > 10 ? 'up' : change < -10 ? 'down' : 'flat', change }
}

export function relativeTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'unknown'
  const diff = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export function riskTone(value = 0) {
  if (value >= 60) return { text: 'text-malicious', bg: 'bg-malicious', label: 'Critical' }
  if (value >= 25) return { text: 'text-suspicious', bg: 'bg-suspicious', label: 'Elevated' }
  return { text: 'text-safe', bg: 'bg-safe', label: 'Low' }
}
