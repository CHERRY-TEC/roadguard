import { useState } from 'react'
import { MapPin, Navigation, MousePointerClick, X } from 'lucide-react'
import { SAMPLE_AREAS } from '../utils/geo.js'

/** Shown when GPS is denied/unavailable: demo location or manual pick. */
export default function LocationFallback({ message, onDemo, onPick, onClose }) {
  const [area, setArea] = useState(SAMPLE_AREAS[0].label)
  const [lat, setLat] = useState('')
  const [lon, setLon] = useState('')
  const [error, setError] = useState('')

  const applyArea = () => {
    const found = SAMPLE_AREAS.find((a) => a.label === area)
    if (found) onPick(found)
  }

  const applyCoords = () => {
    const a = Number(lat), b = Number(lon)
    if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180) {
      setError('Enter a valid latitude (-90 to 90) and longitude (-180 to 180).')
      return
    }
    setError('')
    onPick({ label: 'Picked location', lat: a, lon: b })
  }

  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10" role="alert">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"><MapPin size={18} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-amber-800 dark:text-amber-200">Location unavailable</p>
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-300/80">{message || 'We could not access your GPS. Pick one of these options to keep using Travel Mode.'}</p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <button onClick={onDemo} className="btn-base bg-brand-600 px-3 py-2 text-xs text-white hover:bg-brand-700">
              <Navigation size={14} /> Use demo location
            </button>
            <label className="flex flex-col gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
              Pick location manually
              <select value={area} onChange={(e) => setArea(e.target.value)} className="input-base w-auto min-w-[150px] py-1.5 text-xs" aria-label="Pick a sample area">
                {SAMPLE_AREAS.map((a) => <option key={a.label} value={a.label}>{a.label}</option>)}
              </select>
            </label>
            <button onClick={applyArea} className="btn-base border border-amber-300 bg-white px-3 py-2 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-200">
              <MousePointerClick size={14} /> Apply area
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">Latitude
              <input value={lat} onChange={(e) => setLat(e.target.value)} inputMode="decimal" className="input-base w-28 py-1.5 text-xs" placeholder="12.9716" aria-label="Latitude" />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">Longitude
              <input value={lon} onChange={(e) => setLon(e.target.value)} inputMode="decimal" className="input-base w-28 py-1.5 text-xs" placeholder="77.5946" aria-label="Longitude" />
            </label>
            <button onClick={applyCoords} className="btn-base border border-amber-300 bg-white px-3 py-2 text-xs text-amber-800 dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-200">Use coordinates</button>
          </div>
          {error && <p className="mt-2 text-xs font-semibold text-rose-600" role="alert">{error}</p>}
        </div>
        {onClose && <button onClick={onClose} className="rounded-lg p-1 text-amber-600" aria-label="Dismiss location message"><X size={16} /></button>}
      </div>
    </div>
  )
}
