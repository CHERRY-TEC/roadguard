import { CheckCircle2, AlertTriangle, X } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'

export default function ToastViewport() {
  const { toasts, removeToast } = useApp()
  if (!toasts.length) return null
  return (
    <div className="fixed bottom-20 right-4 z-[60] flex w-[min(92vw,340px)] flex-col gap-2 sm:bottom-5" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl animate-slide-in dark:border-slate-700 dark:bg-slate-900">
          {t.type === 'danger' ? <AlertTriangle size={18} className="mt-0.5 text-rose-500" /> : <CheckCircle2 size={18} className="mt-0.5 text-brand-500" />}
          <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">{t.message}</p>
          <button onClick={() => removeToast(t.id)} aria-label="Dismiss notification" className="text-slate-400 hover:text-slate-700"><X size={15} /></button>
        </div>
      ))}
    </div>
  )
}
