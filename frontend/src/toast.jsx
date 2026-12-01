import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { Icons } from './components/icons'

const ToastContext = createContext(null)

const TONES = {
  success: { icon: Icons.check, className: 'border-safe/40 bg-safe/15 text-safe' },
  error: { icon: Icons.warn, className: 'border-malicious/40 bg-malicious/15 text-malicious' },
  info: { icon: Icons.spark, className: 'border-brand/40 bg-brand/15 text-brand' }
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    setToasts((current) => [...current, { id, message, tone: TONES[tone] ? tone : 'info' }])
    window.setTimeout(() => dismiss(id), 4000)
  }, [dismiss])

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
        {toasts.map((item) => {
          const tone = TONES[item.tone]
          const Icon = tone.icon
          return (
            <div
              key={item.id}
              role="status"
              className={`animate-slide-in flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-card backdrop-blur-xl ${tone.className}`}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1 text-slate-200">{item.message}</span>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="shrink-0 text-slate-400 transition-colors hover:text-strong"
              >
                <Icons.cross className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within ToastProvider')
  return context
}
