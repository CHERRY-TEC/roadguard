import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ShieldPlus, MapPin, Navigation, CheckCircle2, AlertTriangle } from 'lucide-react'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import Field from '../components/Field.jsx'
import HazardIcon from '../components/HazardIcon.jsx'
import DuplicateDialog from '../components/DuplicateDialog.jsx'
import LocationFallback from '../components/LocationFallback.jsx'
import { useApp } from '../context/AppContext.jsx'
import useGeolocation from '../hooks/useGeolocation.js'
import { haversineKm } from '../utils/haversine.js'
import { HAZARD_TYPES, SEVERITY_META } from '../utils/format.js'

export function validateReport(v) {
  const errors = {}
  if (!v.title?.trim()) errors.title = 'Give this hazard a short title.'
  if (!v.location?.trim()) errors.location = 'Tell us the road or area.'
  if (!v.description?.trim()) errors.description = 'Describe the danger so others can recognise it.'
  else if (v.description.length < 15) errors.description = 'Add a little more detail (at least 15 characters).'
  if (v.lat && Number.isNaN(Number(v.lat))) errors.lat = 'Enter a valid latitude.'
  if (v.lon && Number.isNaN(Number(v.lon))) errors.lon = 'Enter a valid longitude.'
  if ((v.lat && !v.lon) || (!v.lat && v.lon)) errors.lat = 'Enter both latitude and longitude, or leave both blank.'
  return errors
}

export default function ReportPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { addHazard, profile, hazards, confirmHazard, demoMode, setDemoMode } = useApp()
  const { point, error, loading: locating, request, pickManual } = useGeolocation(demoMode)
  const pin = location.state || null

  const [values, setValues] = useState({
    type: 'pothole', severity: 'high', title: '', location: '', landmark: '',
    description: '', lat: pin?.lat ? String(pin.lat) : '', lon: pin?.lon ? String(pin.lon) : '', anonymous: true,
  })
  const [attempted, setAttempted] = useState(false)
  const [duplicate, setDuplicate] = useState(null)
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const errors = useMemo(() => validateReport(values), [values])
  const invalid = Object.keys(errors).length > 0
  const show = (field) => (attempted ? errors[field] : null)

  const chosenPoint = {
    lat: values.lat ? Number(values.lat) : point.lat,
    lon: values.lon ? Number(values.lon) : point.lon,
  }

  const publish = () => {
    addHazard({
      ...values,
      title: values.title.trim(), location: values.location.trim(), landmark: values.landmark.trim(),
      description: values.description.trim(),
      lat: chosenPoint.lat, lon: chosenPoint.lon,
      x: 450, y: 300,
      reportedBy: values.anonymous ? 'Anonymous' : profile.name,
      status: 'open',
    })
    navigate('/map')
  }

  const submit = (e) => {
    e.preventDefault()
    setAttempted(true)
    if (invalid) return
    // Duplicate detection: same type, active, within roughly 50 metres.
    const near = hazards
      .filter((h) => h.status !== 'resolved' && h.type === values.type)
      .map((h) => ({ hazard: h, distance: haversineKm(chosenPoint, h) }))
      .filter((d) => d.distance !== null && d.distance <= 0.05)
      .sort((a, b) => a.distance - b.distance)[0]
    if (near) setDuplicate(near)
    else publish()
  }

  return (
    <div className="mx-auto max-w-3xl animate-fade-in">
      {error && !demoMode && <div className="mb-4"><LocationFallback message={error} onDemo={() => setDemoMode(true)} onPick={pickManual} /></div>}
      <Card className="p-5 sm:p-7">
        <div className="mb-6 flex items-start gap-3 border-b border-slate-100 pb-5 dark:border-slate-800">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15"><ShieldPlus size={22} /></span>
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Report a road hazard</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your report appears on the public map and warns other travellers immediately.</p></div>
        </div>

        {(pin?.lat || pin?.lon) && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-brand-300 bg-brand-50 p-3 text-xs font-semibold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <MapPin size={15} /> Map pin placed at {pin.lat.toFixed(4)}, {pin.lon.toFixed(4)}. Add the road name below.
          </div>
        )}

        <form onSubmit={submit} noValidate className="space-y-5">
          <div>
            <span className="label-base">What kind of hazard? <span className="text-rose-500">*</span></span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {HAZARD_TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => setValues((v) => ({ ...v, type: t.id }))} aria-pressed={values.type === t.id}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold transition ${values.type === t.id ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'border-slate-200 text-slate-500 dark:border-slate-700'}`}>
                  <HazardIcon name={t.icon} size={15} /> {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="label-base">How dangerous is it? <span className="text-rose-500">*</span></span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(SEVERITY_META).map(([id, m]) => (
                <button key={id} type="button" onClick={() => setValues((v) => ({ ...v, severity: id }))} aria-pressed={values.severity === id}
                  className={`rounded-xl border p-2.5 text-xs font-semibold transition ${values.severity === id ? 'border-current bg-slate-50 dark:bg-slate-800' : 'border-slate-200 text-slate-500 dark:border-slate-700'}`}
                  style={values.severity === id ? { color: m.color } : {}}>
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: m.color }} />{m.label}
                </button>
              ))}
            </div>
          </div>

          <Field label="Short title" htmlFor="title" error={show('title')} required>
            <input id="title" className="input-base" value={values.title} onChange={set('title')} placeholder="e.g. Deep pothole near the bus stop" aria-invalid={!!show('title')} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Road / area" htmlFor="location" error={show('location')} required>
              <input id="location" className="input-base" value={values.location} onChange={set('location')} placeholder="e.g. MG Road, near Trinity Circle" aria-invalid={!!show('location')} />
            </Field>
            <Field label="Landmark" htmlFor="landmark" hint="Optional — helps others find it">
              <input id="landmark" className="input-base" value={values.landmark} onChange={set('landmark')} placeholder="e.g. Opposite pillar 42" />
            </Field>
          </div>

          <Field label="What should people watch out for?" htmlFor="description" error={show('description')} required>
            <textarea id="description" rows={4} className="input-base resize-y" value={values.description} onChange={set('description')} placeholder="Describe the hazard, which lane it is in, and when it is most dangerous." />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Latitude" htmlFor="lat" error={show('lat')} hint="Optional — helps nearby alerts">
              <input id="lat" className="input-base" value={values.lat} onChange={set('lat')} inputMode="decimal" placeholder={String(point.lat)} />
            </Field>
            <Field label="Longitude" htmlFor="lon" error={show('lon')} hint="Optional">
              <input id="lon" className="input-base" value={values.lon} onChange={set('lon')} inputMode="decimal" placeholder={String(point.lon)} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={request} disabled={locating || demoMode}><Navigation size={14} /> {locating ? 'Locating…' : 'Use my current location'}</Button>
            <span className="text-[11px] text-slate-400">{demoMode ? 'Demo location is active.' : error || 'Coordinates are optional — we will use your selected area.'}</span>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={values.anonymous} onChange={set('anonymous')} className="h-4 w-4 accent-brand-600" />
            Report anonymously (your name will not be shown)
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-400"><AlertTriangle size={13} /> Only report real hazards — false alerts put lives at risk.</p>
            <div className="flex gap-2">
              <Button variant="secondary" type="button" onClick={() => navigate('/map')}>Cancel</Button>
              <Button type="submit" disabled={invalid || attempted && invalid}><CheckCircle2 size={16} /> Publish report</Button>
            </div>
          </div>
        </form>
      </Card>

      <DuplicateDialog existing={duplicate?.hazard} distance={duplicate?.distance}
        onClose={() => setDuplicate(null)} onConfirmExisting={() => { confirmHazard(duplicate.hazard.id, 'confirm'); setDuplicate(null); navigate('/map') }}
        onSubmitAnyway={() => { setDuplicate(null); publish() }} />
    </div>
  )
}
