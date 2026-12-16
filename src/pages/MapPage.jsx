import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPinPlus, SlidersHorizontal, MapPinned } from 'lucide-react'
import MapView from '../components/MapView.jsx'
import HazardCard from '../components/HazardCard.jsx'
import HazardDetailModal from '../components/HazardDetailModal.jsx'
import LocationFallback from '../components/LocationFallback.jsx'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { ListSkeleton } from '../components/Skeleton.jsx'
import { useApp } from '../context/AppContext.jsx'
import useGeolocation from '../hooks/useGeolocation.js'
import { HAZARD_TYPES, SEVERITY_META, STATUS_META } from '../utils/format.js'

export default function MapPage() {
  const { hazards, loading, confirmHazard, deleteHazard, addToast, demoMode, setDemoMode } = useApp()
  const { point, error, loading: locating, request, pickManual } = useGeolocation(demoMode)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [type, setType] = useState('all')
  const [severity, setSeverity] = useState('all')
  const [status, setStatus] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [placing, setPlacing] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return hazards.filter((h) => {
      const hay = `${h.title} ${h.location} ${h.landmark || ''} ${h.description}`.toLowerCase()
      return (!q || hay.includes(q)) && (type === 'all' || h.type === type)
        && (severity === 'all' || h.severity === severity) && (status === 'all' || h.status === status)
    })
  }, [hazards, query, type, severity, status])

  const visibleIds = useMemo(() => new Set(filtered.map((h) => h.id)), [filtered])

  const share = (h) => {
    const text = `⚠ ROAD SAFETY ALERT\n${h.title}\n${h.location}${h.landmark ? ` (near ${h.landmark})` : ''}\nRisk: ${h.severity.toUpperCase()} · ${h.description}\nShared via RoadGuard.`
    navigator.clipboard?.writeText(text).then(() => addToast('Alert copied — paste it in your group chat')).catch(() => addToast('Could not copy the alert', 'danger'))
  }

  if (loading) return <ListSkeleton />

  return (
    <div className="space-y-4 animate-fade-in">
      {error && !demoMode && <LocationFallback message={error} onDemo={() => setDemoMode(true)} onPick={pickManual} />}

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search hazard reports</span>
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a road, landmark or hazard..." className="input-base pl-10" />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-xs font-semibold text-slate-400"><SlidersHorizontal size={14} /> Filters</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className="input-base w-auto min-w-[130px]" aria-label="Filter by hazard type">
            <option value="all">All types</option>{HAZARD_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="input-base w-auto min-w-[120px]" aria-label="Filter by severity">
            <option value="all">All risks</option>{Object.entries(SEVERITY_META).map(([id, m]) => <option key={id} value={id}>{m.label} risk</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-base w-auto min-w-[120px]" aria-label="Filter by status">
            <option value="all">All statuses</option>{Object.entries(STATUS_META).map(([id, m]) => <option key={id} value={id}>{m.label}</option>)}
          </select>
          <Button variant="secondary" onClick={request} disabled={locating || demoMode} aria-label="Use my location">{locating ? 'Locating…' : 'My location'}</Button>
          <Button variant={placing ? 'danger' : 'primary'} onClick={() => setPlacing((v) => !v)}><MapPinPlus size={16} /> {placing ? 'Cancel pin' : 'Drop a pin'}</Button>
        </div>
      </div>

      <p className="text-xs text-slate-400">Showing {filtered.length} of {hazards.length} reports · tap a pin for details and actions</p>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <MapView hazards={hazards} visibleIds={visibleIds} origin={point} demoMode={demoMode}
            placing={placing} onPlace={({ lat, lon }) => navigate('/report', { state: { lat, lon } })}
            onSelect={setSelectedId} onView={(h) => setSelectedId(h.id)}
            onVerify={(id) => confirmHazard(id, 'confirm')} onResolve={(id) => confirmHazard(id, 'resolve')} />
          {placing && <p className="mt-2 rounded-xl bg-brand-50 p-3 text-xs font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
            Click anywhere on the map to place the hazard pin.
          </p>}
        </div>
        <div className="max-h-[640px] space-y-3 overflow-y-auto pr-1">
          {filtered.length ? filtered.map((h) => (
            <HazardCard key={h.id} hazard={h} onView={(item) => setSelectedId(item.id)} onConfirm={confirmHazard} onShare={share} />
          )) : (
            <EmptyState icon={MapPinned} title="No matching hazards" description="Try clearing your filters or report a new hazard."
              action={<Button variant="secondary" onClick={() => { setQuery(''); setType('all'); setSeverity('all'); setStatus('all') }}>Clear filters</Button>} />
          )}
        </div>
      </div>

      <HazardDetailModal hazard={hazards.find((h) => h.id === selectedId)} origin={point} onClose={() => setSelectedId(null)}
        onConfirm={confirmHazard} onShare={share} onDelete={deleteHazard} />
    </div>
  )
}
