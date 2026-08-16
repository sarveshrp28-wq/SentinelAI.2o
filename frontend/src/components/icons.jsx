const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  viewBox: '0 0 24 24',
  className: 'w-5 h-5'
}

function Icon({ children, ...rest }) {
  return <svg {...base} {...rest}>{children}</svg>
}

/* ---------------------------------------------------------------
   Safe Link Sentinel brand mark — compact security logo.
   Shield (with subtle inner accent line for depth) + link chain.
   --------------------------------------------------------------- */
export function ShieldLink({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 2.8 19.4 5.4v4.9c0 4.6-3.2 8.3-7.4 10-4.2-1.7-7.4-5.4-7.4-10V5.4L12 2.8Z"
        stroke="currentColor" strokeWidth="2" strokeLinejoin="round"
      />
      <path
        d="M12 5.4l5.2 1.6v3.1c0 3.2-2.2 5.9-5.2 7.1-3-1.2-5.2-3.9-5.2-7.1V7l5.2-1.6Z"
        stroke="currentColor" strokeWidth="1" strokeLinejoin="round" opacity="0.4"
      />
      <path
        d="M9.4 12.6a1.9 1.9 0 0 1 0-2.7l1.5-1.5a1.9 1.9 0 0 1 2.7 2.7l-.6.6M14.6 11.4a1.9 1.9 0 0 1 0 2.7l-1.5 1.5a1.9 1.9 0 0 1-2.7-2.7l.6-.6"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  )
}

/* ---------------------------------------------------------------
   Threat Scanner mark — shield family, scanning reticle inside.
   Visually related to the brand mark but clearly distinct.
   --------------------------------------------------------------- */
export function ScannerMark({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 2.8 19.4 5.4v4.9c0 4.6-3.2 8.3-7.4 10-4.2-1.7-7.4-5.4-7.4-10V5.4L12 2.8Z"
        stroke="currentColor" strokeWidth="2" strokeLinejoin="round"
      />
      <path
        d="M12 7.8v2.4M12 13.8v2.4M7.8 12h2.4M13.8 12h2.4"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </svg>
  )
}

export const Icons = {
  shield: () => <Icon><path d="M12 3l7 2.5v5.5c0 4.6-3 8.5-7 10.5-4-2-7-5.9-7-10.5V5.5L12 3Z" /></Icon>,
  shieldCheck: () => <Icon><path d="M12 3l7 2.5v5.5c0 4.6-3 8.5-7 10.5-4-2-7-5.9-7-10.5V5.5L12 3Z" /><path d="m8.6 12 2.3 2.3 4.5-4.5" /></Icon>,
  qr: () => <Icon>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14.5 14.5h2v2h-2zM18 14.5h1.5v1.5H18zM14.5 18h1.5v1.5h-1.5zM18 18h1v1h-1z" fill="currentColor" stroke="none" />
  </Icon>,
  spark: () => <Icon>
    <path d="M12 3l1.8 4.8 4.8 1.8-4.8 1.8L12 16.2l-1.8-4.8L5.4 9.6l4.8-1.8L12 3Z" />
    <path d="M18.5 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z" />
  </Icon>,
  network: () => <Icon>
    <circle cx="12" cy="5" r="2.2" />
    <circle cx="5" cy="18" r="2.2" />
    <circle cx="19" cy="18" r="2.2" />
    <path d="M11.2 7 6.2 16.2M12.8 7l5 9.2M7.2 18h9.6" />
  </Icon>,
  link: () => <Icon><path d="M9 12a3 3 0 0 1 3-3h3a3 3 0 1 1 0 6h-1" /><path d="M15 12a3 3 0 0 1-3 3H9a3 3 0 1 1 0-6h1" /></Icon>,
  dashboard: () => <Icon><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></Icon>,
  scan: () => <Icon><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /><path d="M11 8v3l2 1" /></Icon>,
  globe: () => <Icon><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a13.5 13.5 0 0 1 0 18a13.5 13.5 0 0 1 0-18Z" /></Icon>,
  key: () => <Icon><circle cx="8" cy="15" r="4" /><path d="M11 12l8-8m-2 2l2 2m-4 1l2 2" /></Icon>,
  history: () => <Icon><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /><path d="M3 12h2" /></Icon>,
  report: () => <Icon><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h4" /></Icon>,
  alert: () => <Icon><path d="M12 3l9 16H3l9-16Z" /><path d="M12 9v4" /><circle cx="12" cy="16.5" r="0.5" fill="currentColor" /></Icon>,
  plug: () => <Icon><path d="M9 3v5m6-5v5" /><rect x="7" y="8" width="10" height="7" rx="2" /><path d="M12 15v6" /></Icon>,
  settings: () => <Icon><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></Icon>,
  check: () => <Icon><circle cx="12" cy="12" r="9" /><path d="m8.5 12 2.5 2.5 4.5-4.5" /></Icon>,
  cross: () => <Icon><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6m0-6-6 6" /></Icon>,
  warn: () => <Icon><circle cx="12" cy="12" r="9" /><path d="M12 8v4.5" /><circle cx="12" cy="16" r="0.5" fill="currentColor" /></Icon>,
  arrowRight: () => <Icon><path d="M5 12h14m-6-6 6 6-6 6" /></Icon>,
  download: () => <Icon><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M4 19h16" /></Icon>,
  copy: () => <Icon><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></Icon>,
  refresh: () => <Icon><path d="M20 11a8 8 0 0 0-15-3m-1 3V5m0 6h6" /><path d="M4 13a8 8 0 0 0 15 3m1-3v6m0-6h-6" /></Icon>,
  lock: () => <Icon><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Icon>,
  database: () => <Icon><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></Icon>,
  pulse: () => <Icon><path d="M2 12h4l3-8 6 16 3-8h4" /></Icon>
}

export function StatusDot({ status = 'safe', className = '' }) {
  const map = {
    safe: 'bg-safe',
    suspicious: 'bg-suspicious',
    malicious: 'bg-malicious'
  }
  return <span className={`inline-block w-2 h-2 rounded-full ${map[status] || 'bg-slate-500'} ${className}`} />
}
