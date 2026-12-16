import { useEffect, useMemo, useState } from 'react'
import {
  ShieldAlert, CircleCheck, MapPinned, BellRing, PlusCircle,
  PhoneCall, Navigation, Sparkles,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import Card from '../components/Card.jsx'
import StatCard from '../components/StatCard.jsx'
import Button from '../components/Button.jsx'
import HazardCard from '../components/HazardCard.jsx'
import HazardDetailModal from '../components/HazardDetailModal.jsx'
import LocationFallback from '../components/LocationFallback.jsx'
import SpeedAlertBanner from '../components/SpeedAlertBanner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { DashboardSkeleton } from '../components/Skeleton.jsx'
import { useApp } from '../context/AppContext.jsx'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import useGeolocation from '../hooks/useGeolocation.js'
import { HAZARD_TYPES, SEVERITY_META, CHECKLIST_ITEMS } from '../utils/format.js'
import { distanceKm, formatDistance } from '../utils/geo.js'

export default function Dashboard() {
  const { hazards, profile, loading, toggleChecklist, confirmHazard, deleteHazard, addToast, demoMode, setDemoMode } = useApp()
  const { point, error, loading: locating, request, pickManual } = useGeolocation(demoMode)
  const [travelMode, setTravelMode] = useState(false)
  const [viewing, setViewing] = useState(null)
  const [muted, setMuted] = useLocalStorage('roadguard:voice-muted', false)
  const [, tick] = useState(0)

  // Auto-refresh distances and "last updated" text every few seconds.
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 4000)
    return () => clearInterval(id)
  }, [])

  const stats = useMemo(() => ({
    total: hazards.length,
    active: hazards.filter((h) => h.status !== 'resolved').length,
    critical: hazards.filter((h) => h.status !== 'resolved' && h.severity === 'critical').length,
    resolved: hazards.filter((h) => h.status === 'resolved').length,
  }), [hazards])

  const typeData = useMemo(() => HAZARD_TYPES.map((t) => ({ name: t.label, count: hazards.filter((h) => h.type === t.id).length })).filter((d) => d.count > 0), [hazards])
  const severityData = useMemo(() => Object.entries(SEVERITY_META).map(([id, meta]) => ({ name: meta.label, value: hazards.filter((h) => h.severity === id).length, color: meta.color })).filter((d) => d.value > 0), [hazards])

  const ranked = useMemo(() => hazards
    .filter((h) => h.status !== 'resolved')
    .map((h) => ({ ...h, distance: distanceKm(point, h) }))
    .sort((a, b) => (a.distance ?? 99) - (b.distance ?? 99)), [hazards, point])
  const dangerous = ranked.filter((h) => h.severity === 'critical' || h.severity === 'high')
  const nearestDanger = dangerous[0]

  const done = CHECKLIST_ITEMS.filter((i) => profile.checklist?.[i.id]).length
  const recent = useMemo(() => [...hazards].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 4), [hazards])

  const share = (h) => {
    const text = `⚠ ROAD SAFETY ALERT\n${h.title}\n${h.location}${h.landmark ? ` (near ${h.landmark})` : ''}\nRisk: ${h.severity.toUpperCase()} · ${h.description}\nShared via RoadGuard.`
    navigator.clipboard?.writeText(text).then(() => addToast('Alert copied — paste it in your group chat')).catch(() => addToast('Could not copy the alert', 'danger'))
  }

  if (loading) return <DashboardSkeleton />

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-bold text-slate-900 dark:text-white">Stay alert. Arrive safe.</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Every report here is from a citizen who was on that road.</p></div>
        <Button to="/report"><PlusCircle size={16} /> Report a hazard</Button>
      </div>

      {travelMode && <SpeedAlertBanner hazard={nearestDanger} distance={nearestDanger?.distance ?? null} muted={muted} onToggleMute={() => setMuted((v) => !v)} onView={setViewing} />}

      {error && !demoMode && <LocationFallback message={error} onDemo={() => setDemoMode(true)} onPick={pickManual} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total reports" value={stats.total} icon={MapPinned} hint="From your community" />
        <StatCard label="Active hazards" value={stats.active} icon={ShieldAlert} tone="rose" hint="Not yet resolved" />
        <StatCard label="Critical risk" value={stats.critical} icon={ShieldAlert} tone="rose" hint="Needs urgent attention" />
        <StatCard label="Resolved" value={stats.resolved} icon={CircleCheck} tone="brand" hint="Thanks to your reports" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Your location</h3>
          <p className="mt-0.5 text-xs text-slate-400">Used to rank hazards by distance</p>
          <div className="mt-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"><Navigation size={15} className="text-brand-500" /> {point.label}</p>
            <p className="mt-1 text-[11px] text-slate-400">{point.lat.toFixed(4)}, {point.lon.toFixed(4)}</p>
            <Button size="sm" variant="secondary" className="mt-3 w-full" onClick={request} disabled={locating || demoMode}>{demoMode ? 'Demo location active' : locating ? 'Locating…' : 'Use my location'}</Button>
            {nearestDanger && <p className="mt-2 text-[11px] font-semibold text-rose-600">Nearest risk: {nearestDanger.title} · {formatDistance(nearestDanger.distance)}</p>}
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <div><p className="text-xs font-bold text-slate-800 dark:text-white">Travel mode</p><p className="text-[10px] text-slate-400">Live warning banner on this page</p></div>
            <button onClick={() => setTravelMode((v) => !v)} className={`relative h-6 w-11 rounded-full transition ${travelMode ? 'bg-rose-600' : 'bg-slate-300 dark:bg-slate-600'}`} role="switch" aria-checked={travelMode} aria-label="Toggle travel mode">
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${travelMode ? 'left-[22px]' : 'left-0.5'}`} />
            </button>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><div><h3 className="text-sm font-bold text-slate-800 dark:text-white">Before you ride</h3><p className="text-xs text-slate-400">A 20-second check can save a life · resets daily</p></div><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">{done}/{CHECKLIST_ITEMS.length} done</span></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {CHECKLIST_ITEMS.map((item) => {
              const checked = !!profile.checklist?.[item.id]
              return (
                <button key={item.id} onClick={() => toggleChecklist(item.id)} aria-pressed={checked}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-semibold transition ${checked ? 'border-brand-400 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400'}`}>
                  <span className={`grid h-5 w-5 place-items-center rounded-md border ${checked ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-300'}`}>{checked ? '✓' : ''}</span>{item.label}
                </button>
              )
            })}
          </div>
          {done === CHECKLIST_ITEMS.length && <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-brand-600 dark:text-brand-400"><Sparkles size={14} /> All checks done. Ride safe!</p>}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Reports by type</h3>
          <div className="mt-4 h-56">
            {typeData.length ? <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeData} margin={{ left: -22, right: 8, top: 4 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(148,163,184,.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip /><Bar dataKey="count" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ResponsiveContainer> : <EmptyState title="No reports yet" />}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Risk breakdown</h3>
          <div className="mt-2 h-56">
            {severityData.length ? <ResponsiveContainer width="100%" height="100%">
              <PieChart><Pie data={severityData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={75} paddingAngle={3} stroke="none">
                {severityData.map((d) => <Cell key={d.name} fill={d.color} />)}
              </Pie><Tooltip /><Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10 }} /></PieChart>
            </ResponsiveContainer> : <EmptyState title="No reports yet" />}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Emergency help</h3>
          <p className="mt-0.5 text-xs text-slate-400">Call immediately after an accident</p>
          <div className="mt-4 space-y-2">
            {profile.emergencyContacts.map((c) => (
              <a key={c} href={`tel:${c.match(/\d+/)?.[0]}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 hover:border-rose-400 dark:border-slate-700 dark:text-slate-200">
                <PhoneCall size={15} className="text-rose-500" /> {c}
              </a>
            ))}
          </div>
        </Card>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Latest community reports</h3>
          <Button to="/map" variant="secondary" size="sm"><BellRing size={14} /> View all on map</Button>
        </div>
        {recent.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {recent.map((h) => <HazardCard key={h.id} hazard={h} onView={setViewing} onConfirm={confirmHazard} onShare={share} />)}
          </div>
        ) : <EmptyState icon={MapPinned} title="No hazards reported" description="Be the first to make your roads safer." action={<Button to="/report">Report a hazard</Button>} />}
      </div>

      <HazardDetailModal hazard={viewing} origin={point} onClose={() => setViewing(null)} onConfirm={confirmHazard} onShare={share} onDelete={deleteHazard} />
    </div>
  )
}
