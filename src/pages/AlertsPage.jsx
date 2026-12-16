import { useEffect, useMemo, useState } from 'react'
import { BellRing, Navigation, PhoneCall, Share2, MapPin, ShieldAlert, CheckCheck, Clock3 } from 'lucide-react'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import Badge from '../components/Badge.jsx'
import HazardIcon from '../components/HazardIcon.jsx'
import HazardDetailModal from '../components/HazardDetailModal.jsx'
import LocationFallback from '../components/LocationFallback.jsx'
import SpeedAlertBanner from '../components/SpeedAlertBanner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { ListSkeleton } from '../components/Skeleton.jsx'
import { useApp } from '../context/AppContext.jsx'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import useGeolocation from '../hooks/useGeolocation.js'
import { haversineKm, formatDistance } from '../utils/haversine.js'
import { getType, getSeverity, hazardTrust, timeAgo } from '../utils/format.js'

export default function AlertsPage() {
  const { hazards, loading, profile, confirmHazard, deleteHazard, addToast, demoMode, setDemoMode } = useApp()
  const { point, error, loading: locating, request, pickManual } = useGeolocation(demoMode)
  const [risk, setRisk] = useState('all')
  const [selected, setSelected] = useState(null)
  const [travelMode, setTravelMode] = useState(false)
  const [muted, setMuted] = useLocalStorage('roadguard:voice-muted', false)
  const [, tick] = useState(0)

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 4000)
    return () => clearInterval(id)
  }, [])

  const ranked = useMemo(() => hazards
    .filter((h) => h.status !== 'resolved')
    .map((h) => ({ ...h, distance: haversineKm(point, h) }))
    .sort((a, b) => (a.distance ?? 99) - (b.distance ?? 99)), [hazards, point])
  const nearby = ranked.filter((h) => risk === 'all' || h.severity === risk)
  const nearestDanger = ranked.find((h) => h.severity === 'critical' || h.severity === 'high')

  const share = (h) => {
    const text = `⚠ ROAD SAFETY ALERT\n${h.title}\n${h.location}${h.landmark ? ` (near ${h.landmark})` : ''}\nRisk: ${h.severity.toUpperCase()} · ${h.description}\nShared via RoadGuard.`
    navigator.clipboard?.writeText(text).then(() => addToast('Alert copied — paste it in your group chat')).catch(() => addToast('Could not copy the alert', 'danger'))
  }

  const shareAll = () => {
    const text = `⚠ ROAD SAFETY ALERTS near ${point.label}\n` + ranked.slice(0, 5).map((h, i) => `${i + 1}. ${h.title} — ${h.location} (${h.severity.toUpperCase()} risk, ${formatDistance(h.distance)})`).join('\n') + '\nShared via RoadGuard.'
    navigator.clipboard?.writeText(text).then(() => addToast('Top alerts copied to share')).catch(() => addToast('Could not copy alerts', 'danger'))
  }

  if (loading) return <ListSkeleton />

  return (
    <div className="space-y-5 animate-fade-in">
      {error && !demoMode && <LocationFallback message={error} onDemo={() => setDemoMode(true)} onPick={pickManual} />}
      {travelMode && <SpeedAlertBanner hazard={nearestDanger} distance={nearestDanger?.distance ?? null} muted={muted} onToggleMute={() => setMuted((v) => !v)} onView={setSelected} />}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15"><BellRing size={18} /></span>
              <div><h2 className="text-sm font-bold text-slate-800 dark:text-white">Alerts near you</h2><p className="text-xs text-slate-400">Sorted by distance from {point.label}</p></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={request} disabled={locating || demoMode}><Navigation size={14} /> {demoMode ? 'Demo location' : locating ? 'Locating…' : 'Use my location'}</Button>
              <Button size="sm" variant={travelMode ? 'primary' : 'secondary'} onClick={() => setTravelMode((v) => !v)} aria-pressed={travelMode}>Travel Mode</Button>
              <Button size="sm" variant="secondary" onClick={shareAll} disabled={!ranked.length}><Share2 size={14} /> Share top alerts</Button>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {[['all', 'All risks'], ['critical', 'Critical'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']].map(([id, label]) => (
              <button key={id} onClick={() => setRisk(id)} aria-pressed={risk === id} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${risk === id ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'border-slate-200 text-slate-500 dark:border-slate-700'}`}>{label}</button>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-white"><PhoneCall size={16} className="text-rose-500" /> Emergency numbers</h3>
          <p className="mt-1 text-xs text-slate-400">Call these first after any accident</p>
          <div className="mt-3 space-y-2">
            {profile.emergencyContacts.map((c) => (
              <a key={c} href={`tel:${c.match(/\d+/)?.[0]}`} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 hover:border-rose-400 dark:border-slate-700 dark:text-slate-200">
                {c}<PhoneCall size={14} className="text-rose-500" />
              </a>
            ))}
          </div>
        </Card>
      </div>

      {nearby.length ? (
        <div className="space-y-2">
          {nearby.map((h) => {
            const type = getType(h.type)
            const sev = getSeverity(h.severity)
            const trust = hazardTrust(h)
            return (
              <Card key={h.id} className={`flex flex-wrap items-center gap-3 p-4 ${!h.confirmations ? 'opacity-80' : ''}`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `${type.color}1f`, color: type.color }}><HazardIcon name={type.icon} size={19} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">{h.title}<Badge tone={h.severity === 'critical' || h.severity === 'high' ? 'rose' : 'amber'}>{sev.label} risk</Badge><Badge tone={trust.tone}>{trust.label}</Badge>{!h.confirmations && <Badge tone="neutral">Unverified</Badge>}</p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500"><MapPin size={12} /> {h.location} · {formatDistance(h.distance)}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400"><Clock3 size={11} /> updated {timeAgo(h.updatedAt)} <span className="flex items-center gap-1"><CheckCheck size={11} /> Confirmed by {h.confirmations || 0}</span></p>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="secondary" onClick={() => setSelected(h)}>Details</Button>
                  <button onClick={() => confirmHazard(h.id, 'confirm')} disabled={h.status === 'resolved'} className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-600" aria-label={`Confirm ${h.title}`}><CheckCheck size={16} /></button>
                  <button onClick={() => share(h)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label={`Share ${h.title}`}><Share2 size={16} /></button>
                </div>
              </Card>
            )
          })}
        </div>
      ) : <EmptyState icon={ShieldAlert} title="No nearby hazards" description="Switch the risk filter, use your location, or report one yourself." action={<Button to="/report">Report a hazard</Button>} />}

      <HazardDetailModal hazard={selected} origin={point} onClose={() => setSelected(null)} onConfirm={confirmHazard} onShare={share} onDelete={deleteHazard} />
    </div>
  )
}
