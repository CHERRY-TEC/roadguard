import { useEffect, useRef } from 'react'
import { Siren, Volume2, VolumeX, Eye } from 'lucide-react'
import { getType, getSeverity, PIN_COLORS } from '../utils/format.js'
import { formatDistance } from '../utils/haversine.js'

/** Large Travel Mode banner + optional spoken warning. */
export default function SpeedAlertBanner({ hazard, distance, muted, onToggleMute, onView }) {
  const spoken = useRef('')
  const type = hazard ? getType(hazard.type) : null
  const sev = hazard ? getSeverity(hazard.severity) : null
  const metres = distance === null || distance === undefined ? null : Math.round(distance * 1000)
  const veryClose = metres !== null && metres <= 200 && ['high', 'critical'].includes(hazard?.severity)

  useEffect(() => {
    if (!hazard || muted || !('speechSynthesis' in window)) return
    const key = `${hazard.id}-${metres ? Math.round(metres / 50) : 0}`
    if (spoken.current === key) return
    spoken.current = key
    window.speechSynthesis.cancel()
    const words = `${type.label} ahead, ${metres && metres < 1000 ? `${metres} metres` : `${(distance || 0).toFixed(1)} kilometres`}. Slow down.`
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(words))
  }, [hazard, metres, distance, muted, type])

  return (
    <div className={`relative overflow-hidden rounded-2xl border-2 p-5 ${veryClose ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/10' : hazard ? 'border-orange-300 bg-orange-50 dark:bg-orange-500/10' : 'border-brand-300 bg-brand-50 dark:bg-brand-500/10'}`} role="status" aria-live="polite">
      <div className="flex flex-wrap items-center gap-4">
        <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white ${veryClose || hazard ? 'bg-rose-600' : 'bg-brand-600'}`}><Siren size={26} /></span>
        <div className="min-w-0 flex-1">
          {veryClose && <p className="text-sm font-extrabold uppercase tracking-wide text-rose-700 dark:text-rose-300">⚠ Slow down — hazard within 200 m</p>}
          {hazard ? (
            <>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle" style={{ background: PIN_COLORS[hazard.severity] }} />
                {type.label} ahead · {formatDistance(distance)}
              </p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{hazard.title} — {hazard.location}</p>
              <p className="mt-0.5 text-xs font-semibold" style={{ color: PIN_COLORS[hazard.severity] }}>{sev.label} risk · Confirmed by {hazard.confirmations || 0}</p>
            </>
          ) : (
            <>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">No high-risk hazards nearby</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Keep your eyes on the road and keep reporting.</p>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={onToggleMute} className="btn-base border border-slate-300 bg-white px-3 py-2 text-xs dark:bg-slate-800" aria-label={muted ? 'Unmute voice alerts' : 'Mute voice alerts'} aria-pressed={!muted}>
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}{muted ? 'Voice off' : 'Voice on'}
          </button>
          {hazard && onView && <button onClick={() => onView(hazard)} className="btn-base bg-slate-900 px-3 py-2 text-xs text-white dark:bg-white dark:text-slate-900"><Eye size={15} /> View report</button>}
        </div>
      </div>
    </div>
  )
}
