

===== index.html =====
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#0b1120" />
    <meta name="description" content="RoadGuard — a community network to report road hazards and prevent accidents." />
    <title>RoadGuard — Public Road Safety Network</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>


===== package.json =====
{
  "name": "roadguard",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "lucide-react": "^0.468.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^7.18.7",
    "recharts": "^2.15.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17",
    "vite": "^6.0.7"
  }
}


===== README.md =====
# RoadGuard

A public road-safety web app that helps prevent accidents. Citizens report real road hazards, nearby travellers get warned, and the community verifies and resolves reports. Everything runs in the browser — no backend, no API keys.

## The problem

Potholes, dead traffic signals, blind curves, waterlogging and missing signs cause avoidable accidents because the next driver only discovers them when it is too late. RoadGuard turns each citizen into a sensor and each report into an early warning.

## Setup

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5177`).

```bash
npm run build
npm run preview
```

## Features

- **Safety dashboard** — live counts of active/critical hazards, risk charts, emergency numbers, and a daily pre-ride safety checklist.
- **Travel Mode** — a toggle that shows the nearest high-risk hazards from your location in a prominent warning banner.
- **Community hazard map** — clickable pins on a stylised city map, filters by type/severity/status, search, and "drop a pin" to report at an exact spot.
- **Report a hazard** — type, severity, title, road, landmark, description and optional coordinates; validation; anonymous reporting.
- **Nearby alerts** — hazards ranked by real geographic distance (Haversine) from the browser location or a default city centre, with share-to-group chat.
- **Community verification** — "Still there" confirmations automatically promote a report to *Verified*, and anyone can mark it *Resolved*.
- **Settings** — name, tap-to-call emergency contacts, dark mode, JSON/CSV export and import, clear data.
- **Demo data** — ten realistic hazard reports pre-loaded on first run.
- **Accessibility & UX** — labelled fields, keyboard-accessible dialogs (Escape to close), toasts, skeletons, empty states, responsive sidebar + mobile bottom navigation.

## Architecture

```
src/
├── components/   Reusable UI + map, hazard card and detail dialog
├── pages/        Dashboard, MapPage, ReportPage, AlertsPage, SettingsPage
├── context/      AppContext.jsx — useReducer store + toasts
├── hooks/        useLocalStorage.js (safe storage), useGeolocation.js
├── utils/        format.js, geo.js (Haversine), exportImport.js
└── data/         sampleHazards.js
```

State is centralised with Context + `useReducer` and persisted with a `try/catch`-wrapped storage hook. Older stored data is upgraded with defaults on load.

## Notes and limitations

- This is a **frontend prototype**: reports are stored on the device, not shared across users. A production deployment would add a backend, authentication, photo uploads and authoritative agency feeds.
- The map is an offline stylised city map so demos never depend on map tiles or network. Coordinates power distance-based alerts, and detail dialogs include an "Open in Maps" link.
- Location is requested only when you press "Use my location"; denial falls back to the city centre.
- Always call your local emergency number first after an accident. RoadGuard is an aid, not an emergency service.


===== src\App.jsx =====
import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import MapPage from './pages/MapPage.jsx'
import ReportPage from './pages/ReportPage.jsx'
import AlertsPage from './pages/AlertsPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}


===== src\components\AppLayout.jsx =====
import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import BottomNav from './BottomNav.jsx'
import ToastViewport from './ToastViewport.jsx'

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-[1500px] px-4 pb-24 pt-5 sm:px-6 lg:pb-10"><Outlet /></main>
      </div>
      <BottomNav />
      <ToastViewport />
    </div>
  )
}


===== src\components\Badge.jsx =====
const TONES = {
  neutral: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
  sky: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  rose: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
}

export default function Badge({ tone = 'neutral', className = '', children }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${TONES[tone]} ${className}`}>{children}</span>
}


===== src\components\BottomNav.jsx =====
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Map, PlusCircle, BellRing, Settings } from 'lucide-react'

const LINKS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Map', icon: Map },
  { to: '/report', label: 'Report', icon: PlusCircle },
  { to: '/alerts', label: 'Alerts', icon: BellRing },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:hidden" aria-label="Mobile navigation">
      {LINKS.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex min-w-[58px] flex-col items-center gap-1 text-[10px] font-semibold ${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400'}`}>
          <Icon size={19} />{label}
        </NavLink>
      ))}
    </nav>
  )
}


===== src\components\Button.jsx =====
import { Link } from 'react-router-dom'

const VARIANTS = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-600/25',
  secondary: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700',
  ghost: 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
}
const SIZES = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2.5 text-sm', icon: 'h-9 w-9 p-0' }

export default function Button({ variant = 'primary', size = 'md', to, className = '', children, ...props }) {
  const classes = `btn-base ${VARIANTS[variant]} ${SIZES[size]} ${className}`
  if (to) return <Link to={to} className={classes} {...props}>{children}</Link>
  return <button type="button" className={classes} {...props}>{children}</button>
}


===== src\components\Card.jsx =====
export default function Card({ as: Tag = 'div', className = '', children, ...props }) {
  return <Tag className={`card-base ${className}`} {...props}>{children}</Tag>
}


===== src\components\ConfirmDialog.jsx =====
import Modal from './Modal.jsx'
import Button from './Button.jsx'
import { AlertTriangle } from 'lucide-react'

export default function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete' }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button></>}>
      <div className="flex gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15"><AlertTriangle size={19} /></span>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{message}</p>
      </div>
    </Modal>
  )
}


===== src\components\EmptyState.jsx =====
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/50 px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900/40">
      {Icon && <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><Icon size={26} /></span>}
      <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}


===== src\components\Field.jsx =====
export default function Field({ label, htmlFor, error, hint, required, children }) {
  return (
    <div>
      <label className="label-base" htmlFor={htmlFor}>{label}{required && <span className="ml-0.5 text-rose-500">*</span>}</label>
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">{error}</p>
        : hint ? <p className="mt-1.5 text-xs text-slate-400">{hint}</p> : null}
    </div>
  )
}


===== src\components\HazardCard.jsx =====
import { CheckCheck, CircleCheck, Eye, MapPin, Share2, Users } from 'lucide-react'
import Badge from './Badge.jsx'
import HazardIcon from './HazardIcon.jsx'
import { getType, getSeverity, getStatus, timeAgo } from '../utils/format.js'

const SEV_TONE = { low: 'neutral', medium: 'amber', high: 'rose', critical: 'rose' }
const STATUS_TONE = { open: 'rose', verified: 'sky', resolved: 'emerald' }

export default function HazardCard({ hazard, onView, onConfirm, onShare }) {
  const h = hazard
  const type = getType(h.type)
  const sev = getSeverity(h.severity)
  const status = getStatus(h.status)
  return (
    <article className="card-base flex flex-col p-4 transition hover:-translate-y-0.5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `${type.color}1f`, color: type.color }}>
          <HazardIcon name={type.icon} size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">{h.title}</h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500"><MapPin size={12} /> {h.location}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge tone={SEV_TONE[h.severity]}>{sev.label} risk</Badge>
        <Badge tone={STATUS_TONE[h.status]}>{status.label}</Badge>
        <Badge tone="neutral">{type.label}</Badge>
      </div>

      {h.landmark && <p className="mt-3 truncate text-[11px] text-slate-400">Near {h.landmark}</p>}
      <p className="mt-1 text-[11px] text-slate-400">Reported {timeAgo(h.createdAt)}</p>

      <div className="mt-3 flex items-center gap-3 text-[11px] font-semibold text-slate-500">
        <span className="flex items-center gap-1"><Users size={13} /> {h.reports || 1} reports</span>
        <span className="flex items-center gap-1"><CheckCheck size={13} /> {h.confirmations || 0} confirmed</span>
      </div>

      <div className="mt-4 flex items-center gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button onClick={() => onView(h)} className="btn-base btn-secondary px-2.5 py-1.5 text-xs"><Eye size={13} /> Details</button>
        <button onClick={() => onConfirm(h.id, 'confirm')} disabled={h.status === 'resolved'} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-600 disabled:opacity-30 dark:hover:bg-brand-500/10" aria-label={`Verify ${h.title}`} title="I confirm this hazard still exists"><CheckCheck size={15} /></button>
        <button onClick={() => onConfirm(h.id, 'resolve')} disabled={h.status === 'resolved'} className="rounded-lg p-2 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-30 dark:hover:bg-emerald-500/10" aria-label={`Mark ${h.title} resolved`} title="Mark as resolved"><CircleCheck size={15} /></button>
        <button onClick={() => onShare(h)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" aria-label={`Share ${h.title}`} title="Copy alert to share"><Share2 size={15} /></button>
      </div>
    </article>
  )
}


===== src\components\HazardDetailModal.jsx =====
import Modal from './Modal.jsx'
import Button from './Button.jsx'
import Badge from './Badge.jsx'
import HazardIcon from './HazardIcon.jsx'
import { MapPin, Clock3, Users, CheckCheck, Share2, CircleCheck, Navigation } from 'lucide-react'
import { getType, getSeverity, getStatus, formatDate, timeAgo } from '../utils/format.js'
import { formatDistance, distanceKm } from '../utils/geo.js'

export default function HazardDetailModal({ hazard, origin, onClose, onConfirm, onShare }) {
  if (!hazard) return null
  const h = hazard
  const type = getType(h.type)
  const sev = getSeverity(h.severity)
  const dist = origin ? distanceKm(origin, h) : null
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${h.lat},${h.lon}`

  return (
    <Modal open onClose={onClose} title={h.title} description={type.label + ' · ' + getStatus(h.status).label} size="lg"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Close</Button>
        <Button variant="ghost" onClick={() => onShare(h)}><Share2 size={15} /> Share</Button>
        <Button onClick={() => onConfirm(h.id, 'confirm')} disabled={h.status === 'resolved'}><CheckCheck size={15} /> Still there</Button>
      </>}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge tone={h.severity === 'critical' ? 'rose' : h.severity === 'high' ? 'amber' : 'neutral'}>{sev.label} risk</Badge>
          <Badge tone="brand">{type.label}</Badge>
          {h.status === 'resolved' && <Badge tone="emerald">Resolved</Badge>}
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `${type.color}1f`, color: type.color }}><HazardIcon name={type.icon} size={19} /></span>
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100"><MapPin size={14} /> {h.location}</p>
            {h.landmark && <p className="mt-1 text-xs text-slate-500">Landmark: {h.landmark}</p>}
            {dist !== null && <p className="mt-1 text-xs font-semibold text-brand-600 dark:text-brand-400">{formatDistance(dist)} from your selected location</p>}
          </div>
        </div>

        <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">{h.description}</p>

        <div className="grid grid-cols-3 gap-2 text-center">
          <Info icon={Users} label="Reports" value={h.reports || 1} />
          <Info icon={CheckCheck} label="Confirmed" value={h.confirmations || 0} />
          <Info icon={Clock3} label="Reported" value={timeAgo(h.createdAt)} />
        </div>

        <div className="flex flex-wrap gap-2">
          <a href={mapsUrl} target="_blank" rel="noreferrer" className="btn-base btn-secondary text-xs"><Navigation size={14} /> Open in Maps</a>
          {h.status !== 'resolved' && <Button size="sm" variant="ghost" onClick={() => { onConfirm(h.id, 'resolve'); onClose() }}><CircleCheck size={14} /> Mark resolved</Button>}
        </div>
        <p className="text-[11px] text-slate-400">Reported by {h.reportedBy} · {formatDate(h.createdAt)} · Last updated {timeAgo(h.updatedAt)}</p>
      </div>
    </Modal>
  )
}

function Info({ icon: Icon, label, value }) {
  return <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><Icon size={15} className="mx-auto text-brand-500" /><p className="mt-1 text-sm font-bold text-slate-800 dark:text-white">{value}</p><p className="text-[10px] text-slate-400">{label}</p></div>
}


===== src\components\HazardIcon.jsx =====
import { CircleDashed, TrafficCone, CornerUpRight, Signpost, Waves, TriangleAlert, PawPrint, Construction, MapPin } from 'lucide-react'

const ICONS = { CircleDashed, TrafficCone, CornerUpRight, Signpost, Waves, TriangleAlert, PawPrint, Construction }

export default function HazardIcon({ name, size = 18, className = '' }) {
  const Icon = ICONS[name] || MapPin
  return <Icon size={size} className={className} strokeWidth={2} />
}


===== src\components\HazardMap.jsx =====
import { useRef } from 'react'
import { MapPin, MousePointer2 } from 'lucide-react'
import { getSeverity, getType } from '../utils/format.js'

const ROADS = [
  [[60,110],[840,110]], [[60,300],[840,300]], [[60,490],[840,490]],
  [[170,50],[170,550]], [[420,50],[420,550]], [[680,50],[680,550]],
  [[60,110],[170,300]], [[420,300],[680,490]], [[680,110],[840,300]],
]

const ZONES = [
  { x: 60, y: 140, w: 100, h: 120, label: 'PARK' },
  { x: 450, y: 330, w: 180, h: 130, label: 'MARKET' },
  { x: 720, y: 330, w: 110, h: 120, label: 'SCHOOL' },
]

export default function HazardMap({ hazards, visibleIds, selectedId, onSelect, placing, onPlace }) {
  const svgRef = useRef(null)

  const handleClick = (e) => {
    if (!placing || !svgRef.current) return
    const pt = svgRef.current.createSVGPoint()
    pt.x = e.clientX; pt.y = e.clientY
    const local = pt.matrixTransform(svgRef.current.getScreenCTM().inverse())
    onPlace({ x: Math.round(local.x), y: Math.round(local.y) })
  }

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
      <svg ref={svgRef} viewBox="0 0 900 600" preserveAspectRatio="xMidYMid meet" onClick={handleClick}
        className={`h-full w-full ${placing ? 'cursor-crosshair' : ''}`} role="img" aria-label="Community road hazard map">
        <rect width="900" height="600" className="map-ground" />
        <defs>
          <pattern id="rgrid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" className="map-grid" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="900" height="600" fill="url(#rgrid)" />

        {ZONES.map((z) => (
          <g key={z.label}>
            <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="12" className="map-zone" />
            <text x={z.x + z.w / 2} y={z.y + z.h / 2} textAnchor="middle" className="fill-emerald-500/50 text-[11px] font-bold tracking-widest">{z.label}</text>
          </g>
        ))}

        <path d="M 0 560 Q 220 520 420 565 T 900 545" fill="none" stroke="rgba(59,130,246,.22)" strokeWidth="18" />

        <g>
          {ROADS.map(([a, b], i) => (
            <g key={i}>
              <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="map-road-base" />
              <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="map-road-line" />
            </g>
          ))}
        </g>

        {hazards.map((h) => {
          const sev = getSeverity(h.severity)
          const type = getType(h.type)
          const dimmed = !visibleIds.has(h.id)
          const active = h.id === selectedId
          return (
            <g key={h.id} transform={`translate(${h.x}, ${h.y})`} opacity={dimmed ? 0.18 : 1}
              className="cursor-pointer" onClick={(e) => { e.stopPropagation(); onSelect(h.id) }}>
              {(h.severity === 'critical' || active) && <circle r="22" fill={sev.color} opacity="0.18" className="animate-ping2" />}
              {active && <circle r="27" fill="none" stroke={sev.color} strokeWidth="2" opacity="0.7" />}
              <circle r="15" fill={sev.color} stroke="#fff" strokeWidth="2.5" />
              <text className="map-pin-label" textAnchor="middle" y="4">{type.label.charAt(0)}</text>
            </g>
          )
        })}
      </svg>

      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
        <span className="rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1.5 text-[10px] font-bold text-slate-500 backdrop-blur dark:border-slate-700 dark:bg-slate-900/90">
          <span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" /> {hazards.length} community reports
        </span>
        {placing && <span className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-2.5 py-1.5 text-[10px] font-bold text-white"><MousePointer2 size={12} /> Click the map to place the hazard</span>}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white/90 p-2 backdrop-blur dark:border-slate-700 dark:bg-slate-900/90">
        {Object.entries({ low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' }).map(([key, label]) => (
          <span key={key} className="flex items-center gap-1 text-[9px] font-semibold text-slate-500">
            <i className="h-2 w-2 rounded-full" style={{ background: getSeverity(key).color }} /> {label}
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 hidden items-center gap-1 rounded-lg bg-white/90 px-2 py-1.5 text-[10px] font-semibold text-slate-500 backdrop-blur dark:bg-slate-900/90 sm:flex">
        <MapPin size={12} /> Click a pin for details
      </div>
    </div>
  )
}


===== src\components\Modal.jsx =====
import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open) return null
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="presentation">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={`relative z-10 w-full ${widths[size]} max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-fade-in outline-none dark:border-slate-700 dark:bg-slate-900`}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>{description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}</div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close dialog"><X size={18} /></button>
        </div>
        {children}
        {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}


===== src\components\Sidebar.jsx =====
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Map, PlusCircle, BellRing, Settings, ShieldCheck, X } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'

const LINKS = [
  { to: '/', label: 'Safety Dashboard', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Hazard Map', icon: Map },
  { to: '/report', label: 'Report a Hazard', icon: PlusCircle },
  { to: '/alerts', label: 'Nearby Alerts', icon: BellRing },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ open, onClose }) {
  const { hazards, profile } = useApp()
  const active = hazards.filter((h) => h.status !== 'resolved').length
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-300 dark:border-slate-800 dark:bg-slate-900 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5 dark:border-slate-800">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><ShieldCheck size={19} /></span>
          <div className="flex-1"><p className="text-sm font-extrabold text-slate-900 dark:text-white">RoadGuard</p><p className="text-[10px] text-slate-400">Together, prevent accidents</p></div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 lg:hidden" aria-label="Close navigation"><X size={18} /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main navigation">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive
                ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800'}`}>
              <Icon size={18} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-4 dark:border-slate-800">
          <div className="rounded-xl bg-rose-50 p-3 dark:bg-rose-500/10">
            <p className="text-xs font-bold text-rose-700 dark:text-rose-300">{active} active hazards</p>
            <p className="mt-0.5 text-[10px] text-rose-600/80 dark:text-rose-300/70">Reported by citizens like you</p>
          </div>
          <p className="mt-3 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{profile.name}</p>
        </div>
      </aside>
    </>
  )
}


===== src\components\Skeleton.jsx =====
export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0,1,2,3].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>
      <div className="grid gap-4 lg:grid-cols-3"><Skeleton className="h-72 rounded-2xl lg:col-span-2" /><Skeleton className="h-72 rounded-2xl" /></div>
    </div>
  )
}

export function ListSkeleton() {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">{[0,1,2,3,4,5].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>
}


===== src\components\StatCard.jsx =====
import Card from './Card.jsx'

export default function StatCard({ label, value, hint, icon: Icon, tone = 'brand' }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300',
  }
  return (
    <Card className="p-5 transition-transform hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
        </div>
        {Icon && <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tones[tone]}`}><Icon size={20} /></span>}
      </div>
    </Card>
  )
}


===== src\components\TagInput.jsx =====
import { useState } from 'react'
import { X } from 'lucide-react'

export default function TagInput({ tags = [], onChange, placeholder = 'Type and press Enter' }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const value = draft.trim()
    if (value && !tags.some((t) => t.toLowerCase() === value.toLowerCase())) onChange([...tags, value])
    setDraft('')
  }
  return (
    <div className="flex min-h-[46px] flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
      {tags.map((tag) => (
        <span key={tag} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
          {tag}
          <button type="button" onClick={() => onChange(tags.filter((t) => t !== tag))} aria-label={`Remove ${tag}`}><X size={12} /></button>
        </span>
      ))}
      <input value={draft} onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() }
          if (e.key === 'Backspace' && !draft && tags.length) onChange(tags.slice(0, -1))
        }}
        onBlur={add} placeholder={placeholder} aria-label={placeholder}
        className="min-w-[140px] flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-slate-400 dark:text-slate-100" />
    </div>
  )
}


===== src\components\ToastViewport.jsx =====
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


===== src\components\Topbar.jsx =====
import { useLocation } from 'react-router-dom'
import { Menu, Moon, Sun, PlusCircle, ShieldCheck } from 'lucide-react'
import Button from './Button.jsx'
import { useApp } from '../context/AppContext.jsx'

const TITLES = {
  '/': ['Safety Dashboard', 'Your community, your roads'],
  '/map': ['Hazard Map', 'See what others have reported'],
  '/report': ['Report a Hazard', 'One report can prevent an accident'],
  '/alerts': ['Nearby Alerts', 'Stay warned before you reach the danger'],
  '/settings': ['Settings', 'Profile, data and emergency numbers'],
}

export default function Topbar({ onMenu }) {
  const { pathname } = useLocation()
  const { theme, toggleTheme } = useApp()
  const [title, subtitle] = TITLES[pathname] || ['RoadGuard', '']
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85 sm:px-6">
      <button onClick={onMenu} className="rounded-lg p-2 text-slate-500 lg:hidden" aria-label="Open navigation"><Menu size={20} /></button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-bold text-slate-900 dark:text-white sm:text-lg">{title}</h1>
        <p className="hidden truncate text-xs text-slate-400 sm:block">{subtitle}</p>
      </div>
      <button onClick={toggleTheme} className="rounded-xl border border-slate-200 p-2.5 text-slate-500 dark:border-slate-700 dark:text-slate-300" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
        {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
      </button>
      <Button to="/report" className="hidden sm:inline-flex"><PlusCircle size={16} /> Report hazard</Button>
      <Button to="/report" size="icon" className="sm:hidden" aria-label="Report hazard"><ShieldCheck size={17} /></Button>
    </header>
  )
}


===== src\context\AppContext.jsx =====
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { usePersistentReducer } from '../hooks/useLocalStorage.js'
import { SAMPLE_HAZARDS, DEFAULT_PROFILE } from '../data/sampleHazards.js'
import { uid } from '../utils/format.js'

const AppContext = createContext(null)

const INITIAL_STATE = { hazards: SAMPLE_HAZARDS, profile: DEFAULT_PROFILE, theme: 'dark' }

function normalizeState(saved) {
  return {
    ...INITIAL_STATE,
    ...saved,
    hazards: Array.isArray(saved?.hazards)
      ? saved.hazards.map((h) => ({ reports: 1, confirmations: 0, reportedBy: 'Anonymous', ...h }))
      : SAMPLE_HAZARDS,
    profile: { ...DEFAULT_PROFILE, ...(saved?.profile || {}) },
  }
}

export function appReducer(state, action) {
  const now = new Date().toISOString()
  const today = now.slice(0, 10)
  switch (action.type) {
    case 'ADD_HAZARD':
      return { ...state, hazards: [action.payload, ...state.hazards] }
    case 'UPDATE_HAZARD':
      return {
        ...state,
        hazards: state.hazards.map((h) => h.id === action.payload.id ? { ...h, ...action.payload.changes, updatedAt: now } : h),
      }
    case 'CONFIRM_HAZARD':
      return {
        ...state,
        hazards: state.hazards.map((h) => {
          if (h.id !== action.payload.id) return h
          if (action.payload.kind === 'resolve') return { ...h, status: 'resolved', updatedAt: now }
          const confirmations = (h.confirmations || 0) + 1
          return { ...h, confirmations, status: h.status === 'open' && confirmations >= 2 ? 'verified' : h.status, updatedAt: now }
        }),
      }
    case 'TOGGLE_CHECKLIST': {
      const p = state.profile
      const checklist = p.checklistDate === today ? { ...p.checklist } : {}
      checklist[action.payload] = !checklist[action.payload]
      return { ...state, profile: { ...p, checklistDate: today, checklist } }
    }
    case 'SET_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.payload } }
    case 'SET_THEME':
      return { ...state, theme: action.payload }
    case 'IMPORT_DATA':
      return {
        ...state,
        hazards: action.payload.hazards,
        profile: action.payload.profile ? { ...state.profile, ...action.payload.profile } : state.profile,
      }
    case 'CLEAR_DATA':
      return { ...state, hazards: [] }
    default:
      return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = usePersistentReducer(appReducer, 'roadguard:state:v1', INITIAL_STATE, normalizeState)
  const [toasts, setToasts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const id = setTimeout(() => setLoading(false), 600)
    return () => clearTimeout(id)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark')
    document.documentElement.setAttribute('data-theme', state.theme)
  }, [state.theme])

  const removeToast = (id) => setToasts((t) => t.filter((x) => x.id !== id))
  const addToast = (message, type = 'success') => {
    const id = uid('toast')
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => removeToast(id), 3200)
  }

  const actions = useMemo(() => ({
    addHazard: (hazard) => {
      const at = new Date().toISOString()
      dispatch({ type: 'ADD_HAZARD', payload: { ...hazard, id: hazard.id || uid(), reports: 1, confirmations: 0, reportedBy: hazard.reportedBy || 'Anonymous', createdAt: at, updatedAt: at } })
      addToast('Hazard reported — thank you for protecting others')
    },
    updateHazard: (id, changes) => {
      dispatch({ type: 'UPDATE_HAZARD', payload: { id, changes } })
      addToast('Report updated')
    },
    confirmHazard: (id, kind) => {
      dispatch({ type: 'CONFIRM_HAZARD', payload: { id, kind } })
      addToast(kind === 'resolve' ? 'Marked as resolved' : 'Thanks — report verified')
    },
    toggleChecklist: (item) => dispatch({ type: 'TOGGLE_CHECKLIST', payload: item }),
    setProfile: (changes) => { dispatch({ type: 'SET_PROFILE', payload: changes }); addToast('Profile saved') },
    toggleTheme: () => dispatch({ type: 'SET_THEME', payload: state.theme === 'dark' ? 'light' : 'dark' }),
    importData: (data) => { dispatch({ type: 'IMPORT_DATA', payload: data }); addToast(`Imported ${data.hazards.length} hazard reports`) },
    clearData: () => { dispatch({ type: 'CLEAR_DATA' }); addToast('All hazard reports cleared', 'danger') },
    addToast, removeToast,
  }), [dispatch, state.theme])

  const value = useMemo(() => ({ ...state, ...actions, toasts, loading }), [state, actions, toasts, loading])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}


===== src\data\sampleHazards.js =====
// Realistic seed data: a citizen-facing hazard map around a city centre.
// x/y are coordinates on the stylised 900×600 SVG map; lat/lon power "nearby" distances.
export const SAMPLE_HAZARDS = [
  {
    id: 'h-1', type: 'pothole', severity: 'critical', status: 'open',
    title: 'Deep pothole near the flyover', location: 'MG Road, near Trinity Circle', landmark: 'Opposite the metro pillar 42',
    description: 'A wide, deep pothole in the right lane after the flyover. Two-wheelers are swerving into oncoming traffic to avoid it.',
    x: 410, y: 240, lat: 12.9750, lon: 77.6100, reports: 14, confirmations: 9, reportedBy: 'Anonymous',
    createdAt: '2026-11-29T08:10:00.000Z', updatedAt: '2026-12-05T15:20:00.000Z',
  },
  {
    id: 'h-2', type: 'signal', severity: 'high', status: 'verified',
    title: 'Traffic signal not working', location: 'Richmond Road × Residency Road', landmark: 'Main junction',
    description: 'All three signal heads are dark during peak hours. Traffic is entering the junction from all sides at once.',
    x: 300, y: 330, lat: 12.9680, lon: 77.6020, reports: 8, confirmations: 6, reportedBy: 'Riya M.',
    createdAt: '2026-12-01T09:30:00.000Z', updatedAt: '2026-12-04T10:00:00.000Z',
  },
  {
    id: 'h-3', type: 'flood', severity: 'high', status: 'open',
    title: 'Waterlogging after light rain', location: 'Hosur Road underpass', landmark: 'Under the railway bridge',
    description: 'Drain is blocked and water rises to knee level even after short showers. Cars stall in the middle of the underpass.',
    x: 640, y: 420, lat: 12.9590, lon: 77.6250, reports: 11, confirmations: 7, reportedBy: 'Anonymous',
    createdAt: '2026-11-26T16:45:00.000Z', updatedAt: '2026-12-05T07:30:00.000Z',
  },
  {
    id: 'h-4', type: 'turn', severity: 'high', status: 'open',
    title: 'Blind curve with no warning sign', location: 'Hill View Road, 2 km mark', landmark: 'Near the old water tank',
    description: 'A sharp blind curve at the crest of the hill. No caution board or mirror is installed; vehicles often cross the centre line.',
    x: 175, y: 165, lat: 12.9890, lon: 77.5850, reports: 6, confirmations: 4, reportedBy: 'Karthik S.',
    createdAt: '2026-12-02T06:20:00.000Z', updatedAt: '2026-12-04T18:00:00.000Z',
  },
  {
    id: 'h-5', type: 'debris', severity: 'medium', status: 'verified',
    title: 'Broken concrete slabs on the road', location: 'Outer Ring Road, south bound', landmark: 'After the bus stop',
    description: 'Loose concrete pieces scattered across the shoulder and one lane. Especially dangerous for cyclists at night.',
    x: 770, y: 300, lat: 12.9450, lon: 77.6410, reports: 5, confirmations: 3, reportedBy: 'Anonymous',
    createdAt: '2026-11-30T11:00:00.000Z', updatedAt: '2026-12-03T09:00:00.000Z',
  },
  {
    id: 'h-6', type: 'signage', severity: 'medium', status: 'open',
    title: 'Stop sign knocked down', location: 'School Street × 5th Cross', landmark: 'Primary school gate',
    description: 'The stop sign is bent and unreadable. Children cross this junction between 7:30 and 8:30 AM.',
    x: 520, y: 140, lat: 12.9820, lon: 77.6180, reports: 4, confirmations: 2, reportedBy: 'Ananya P.',
    createdAt: '2026-12-03T14:15:00.000Z', updatedAt: '2026-12-05T08:00:00.000Z',
  },
  {
    id: 'h-7', type: 'animal', severity: 'medium', status: 'open',
    title: 'Stray cattle on the highway', location: 'Airport Road, 8 km', landmark: 'Near the toll plaza approach',
    description: 'A small herd frequently sits on the road at dusk. Drivers brake suddenly with no warning.',
    x: 830, y: 180, lat: 12.9200, lon: 77.6600, reports: 7, confirmations: 5, reportedBy: 'Anonymous',
    createdAt: '2026-11-28T17:40:00.000Z', updatedAt: '2026-12-02T19:10:00.000Z',
  },
  {
    id: 'h-8', type: 'roadwork', severity: 'low', status: 'resolved',
    title: 'Road excavation with no barricade', location: 'Commercial Street', landmark: 'Outside the post office',
    description: 'Utility trench had no barricade or reflector at night. The contractor has now fenced the area and added lamps.',
    x: 235, y: 460, lat: 12.9740, lon: 77.6060, reports: 3, confirmations: 3, reportedBy: 'Suresh K.',
    createdAt: '2026-11-20T10:00:00.000Z', updatedAt: '2026-12-01T12:00:00.000Z',
  },
  {
    id: 'h-9', type: 'pothole', severity: 'medium', status: 'open',
    title: 'Cluster of small potholes', location: 'Old Airport Road', landmark: 'Before the signal',
    description: 'A series of small potholes across the left lane. Cyclists are forced into moving traffic.',
    x: 700, y: 520, lat: 12.9500, lon: 77.6350, reports: 6, confirmations: 3, reportedBy: 'Anonymous',
    createdAt: '2026-12-04T07:25:00.000Z', updatedAt: '2026-12-05T09:00:00.000Z',
  },
  {
    id: 'h-10', type: 'signal', severity: 'critical', status: 'open',
    title: 'Pedestrian crossing flasher dead', location: 'Court Road × Tank Road', landmark: 'Outside the district court',
    description: 'The pedestrian blurbing beacon is dead. Elderly pedestrians are crossing during fast-moving traffic.',
    x: 480, y: 370, lat: 12.9690, lon: 77.6150, reports: 12, confirmations: 8, reportedBy: 'Meera N.',
    createdAt: '2026-11-25T13:05:00.000Z', updatedAt: '2026-12-05T11:45:00.000Z',
  },
]

export const DEFAULT_PROFILE = {
  name: 'A citizen',
  emergencyContacts: ['112 — National emergency', '108 — Ambulance'],
  checklistDate: '',
  checklist: {},
}


===== src\hooks\useGeolocation.js =====
import { useState } from 'react'
import { CITY_CENTER } from '../utils/geo.js'

/** Requests the browser location on demand; falls back to the city centre. */
export default function useGeolocation() {
  const [point, setPoint] = useState(CITY_CENTER)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const request = () => {
    if (!navigator.geolocation) { setError('Location is not supported by this browser.'); return }
    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPoint({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your location' })
        setError(''); setLoading(false)
      },
      () => { setError('Location permission denied — showing the city centre instead.'); setLoading(false) },
      { timeout: 8000, maximumAge: 60000 }
    )
  }

  return { point, error, loading, request }
}


===== src\hooks\useLocalStorage.js =====
import { useEffect, useReducer, useState } from 'react'

function readStored(key, initialValue) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw !== null ? JSON.parse(raw) : initialValue
  } catch {
    return initialValue
  }
}

/** Safe localStorage state: never throws, supports functional updates. */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => readStored(key, initialValue))
  useEffect(() => {
    try { window.localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage disabled */ }
  }, [key, value])
  return [value, setValue]
}

export function usePersistentReducer(reducer, key, initialState, normalize = (s) => s) {
  const [stored, setStored] = useLocalStorage(key, initialState)
  const [state, dispatch] = useReducer(reducer, normalize(stored))
  useEffect(() => { setStored(state) }, [state, setStored])
  return [state, dispatch]
}


===== src\index.css =====
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root { color-scheme: light; }
  html.dark { color-scheme: dark; }
  html, body, #root { min-height: 100%; }
  body {
    @apply bg-slate-50 text-slate-800 antialiased dark:bg-slate-950 dark:text-slate-100;
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  }
  :focus-visible { @apply outline-none ring-2 ring-brand-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-950; }
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-thumb { @apply rounded-full bg-slate-300 dark:bg-slate-700; }
  ::-webkit-scrollbar-track { background: transparent; }
}

@layer components {
  .input-base {
    @apply w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800
           placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20
           dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500;
  }
  .label-base { @apply mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300; }
  .card-base { @apply rounded-2xl border border-slate-200/80 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900; }
  .btn-base {
    @apply inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold
           transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50;
  }
}

.skeleton {
  background: linear-gradient(90deg, rgba(148,163,184,.12) 25%, rgba(148,163,184,.28) 50%, rgba(148,163,184,.12) 75%);
  background-size: 200% 100%;
  @apply animate-shimmer rounded-lg;
}

/* Stylised city map */
.map-ground { fill: var(--map-a, #0c1b1a); }
.map-grid { stroke: rgba(16,185,129,.08); }
.map-road-base { stroke: #16342f; stroke-width: 16; stroke-linecap: round; }
.map-road-line { stroke: rgba(148,163,184,.28); stroke-width: 1.6; stroke-dasharray: 8 9; }
[data-theme='light'] .map-ground { fill: #e9f6f1; }
[data-theme='light'] .map-road-base { stroke: #ffffff; }
[data-theme='light'] .map-road-line { stroke: rgba(71,85,105,.25); }
.map-pin-label { fill: #fff; font-size: 10px; font-weight: 800; pointer-events: none; }
.map-zone { fill: rgba(16,185,129,.05); stroke: rgba(16,185,129,.18); }


===== src\main.jsx =====
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AppProvider } from './context/AppContext.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>
)


===== src\pages\AlertsPage.jsx =====
import { useMemo, useState } from 'react'
import { BellRing, Navigation, PhoneCall, Share2, MapPin, ShieldAlert, CheckCheck } from 'lucide-react'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import HazardIcon from '../components/HazardIcon.jsx'
import HazardDetailModal from '../components/HazardDetailModal.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { ListSkeleton } from '../components/Skeleton.jsx'
import Badge from '../components/Badge.jsx'
import { useApp } from '../context/AppContext.jsx'
import useGeolocation from '../hooks/useGeolocation.js'
import { distanceKm, formatDistance } from '../utils/geo.js'
import { getType, getSeverity, timeAgo } from '../utils/format.js'

export default function AlertsPage() {
  const { hazards, loading, profile, confirmHazard, addToast } = useApp()
  const { point, error, loading: locating, request } = useGeolocation()
  const [risk, setRisk] = useState('all')
  const [selected, setSelected] = useState(null)

  const nearby = useMemo(() => hazards
    .filter((h) => h.status !== 'resolved')
    .map((h) => ({ ...h, distance: distanceKm(point, h) }))
    .filter((h) => risk === 'all' || h.severity === risk)
    .sort((a, b) => (a.distance ?? 99) - (b.distance ?? 99)), [hazards, point, risk])

  const share = (h) => {
    const text = `⚠ ROAD SAFETY ALERT\n${h.title}\n${h.location}${h.landmark ? ` (near ${h.landmark})` : ''}\nRisk: ${h.severity.toUpperCase()} · ${h.description}\nShared via RoadGuard.`
    navigator.clipboard?.writeText(text).then(() => addToast('Alert copied — paste it in your group chat')).catch(() => addToast('Could not copy the alert', 'danger'))
  }

  const shareAll = () => {
    const text = `⚠ ROAD SAFETY ALERTS near ${point.label}\n` + nearby.slice(0, 5).map((h, i) => `${i + 1}. ${h.title} — ${h.location} (${h.severity.toUpperCase()} risk)`).join('\n') + '\nShared via RoadGuard.'
    navigator.clipboard?.writeText(text).then(() => addToast('Top alerts copied to share')).catch(() => addToast('Could not copy alerts', 'danger'))
  }

  if (loading) return <ListSkeleton />

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15"><BellRing size={18} /></span>
              <div><h2 className="text-sm font-bold text-slate-800 dark:text-white">Alerts near you</h2><p className="text-xs text-slate-400">Sorted by distance from {point.label}</p></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={request} disabled={locating}><Navigation size={14} /> {locating ? 'Locating…' : 'Use my location'}</Button>
              <Button size="sm" variant="secondary" onClick={shareAll} disabled={!nearby.length}><Share2 size={14} /> Share top alerts</Button>
            </div>
          </div>
          {error && <p className="mt-3 text-xs text-amber-600">{error}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {[['all', 'All risks'], ['critical', 'Critical'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']].map(([id, label]) => (
              <button key={id} onClick={() => setRisk(id)} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${risk === id ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'border-slate-200 text-slate-500 dark:border-slate-700'}`}>{label}</button>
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
            return (
              <Card key={h.id} className="flex flex-wrap items-center gap-3 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `${type.color}1f`, color: type.color }}><HazardIcon name={type.icon} size={19} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">{h.title}<Badge tone={h.severity === 'critical' || h.severity === 'high' ? 'rose' : 'amber'}>{sev.label}</Badge></p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500"><MapPin size={12} /> {h.location} · {formatDistance(h.distance)}</p>
                  <p className="mt-1 text-[11px] text-slate-400">Reported {timeAgo(h.createdAt)} · {h.confirmations || 0} locals confirmed</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="secondary" onClick={() => setSelected(h)}>Details</Button>
                  <button onClick={() => confirmHazard(h.id, 'confirm')} className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-600" aria-label={`Verify ${h.title}`}><CheckCheck size={16} /></button>
                  <button onClick={() => share(h)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label={`Share ${h.title}`}><Share2 size={16} /></button>
                </div>
              </Card>
            )
          })}
        </div>
      ) : <EmptyState icon={ShieldAlert} title="No alerts in this risk level" description="Switch the filter or use your location to see nearby hazards." />}

      <HazardDetailModal hazard={selected} origin={point} onClose={() => setSelected(null)} onConfirm={confirmHazard} onShare={share} />
    </div>
  )
}


===== src\pages\Dashboard.jsx =====
import { useMemo, useState } from 'react'
import {
  ShieldAlert, Siren, CircleCheck, MapPinned, BellRing, PlusCircle,
  PhoneCall, Navigation, Sparkles,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import Card from '../components/Card.jsx'
import StatCard from '../components/StatCard.jsx'
import Button from '../components/Button.jsx'
import HazardCard from '../components/HazardCard.jsx'
import HazardDetailModal from '../components/HazardDetailModal.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { DashboardSkeleton } from '../components/Skeleton.jsx'
import { useApp } from '../context/AppContext.jsx'
import useGeolocation from '../hooks/useGeolocation.js'
import { HAZARD_TYPES, SEVERITY_META, CHECKLIST_ITEMS } from '../utils/format.js'
import { distanceKm, formatDistance } from '../utils/geo.js'

export default function Dashboard() {
  const { hazards, profile, loading, toggleChecklist, confirmHazard, addToast } = useApp()
  const { point, error, loading: locating, request } = useGeolocation()
  const [travelMode, setTravelMode] = useState(false)
  const [viewing, setViewing] = useState(null)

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
  const nearest = ranked[0]
  const dangerous = ranked.filter((h) => h.severity === 'critical' || h.severity === 'high').slice(0, 3)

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
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Stay alert. Arrive safe.</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Every report here is from a citizen who was on that road.</p>
        </div>
        <Button to="/report"><PlusCircle size={16} /> Report a hazard</Button>
      </div>

      {travelMode && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 dark:border-rose-500/40 dark:bg-rose-500/10">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-rose-600 text-white"><Siren size={22} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-rose-700 dark:text-rose-300">TRAVEL MODE ACTIVE — slow down and stay alert</p>
            <p className="mt-0.5 text-xs text-rose-600/90 dark:text-rose-300/80">
              {dangerous.length
                ? `${dangerous.length} high-risk hazards near ${point.label}: ${dangerous[0].title} (${formatDistance(dangerous[0].distance)}).`
                : `No high-risk hazards reported near ${point.label}. Keep your eyes on the road.`}
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setViewing(dangerous[0] || nearest)} disabled={!dangerous.length && !nearest}>View nearest</Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total reports" value={stats.total} icon={MapPinned} hint="From your community" />
        <StatCard label="Active hazards" value={stats.active} icon={ShieldAlert} tone="rose" hint="Not yet resolved" />
        <StatCard label="Critical risk" value={stats.critical} icon={Siren} tone="rose" hint="Needs urgent attention" />
        <StatCard label="Resolved" value={stats.resolved} icon={CircleCheck} tone="brand" hint="Thanks to your reports" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Your location</h3>
          <p className="mt-0.5 text-xs text-slate-400">Used to rank hazards by distance</p>
          <div className="mt-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"><Navigation size={15} className="text-brand-500" /> {point.label}</p>
            <p className="mt-1 text-[11px] text-slate-400">{point.lat.toFixed(4)}, {point.lon.toFixed(4)}</p>
            <Button size="sm" variant="secondary" className="mt-3 w-full" onClick={request} disabled={locating}>{locating ? 'Locating…' : 'Use my location'}</Button>
            {error && <p className="mt-2 text-[11px] text-amber-600">{error}</p>}
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <div><p className="text-xs font-bold text-slate-800 dark:text-white">Travel mode</p><p className="text-[10px] text-slate-400">Live warning banner on this page</p></div>
            <button onClick={() => setTravelMode((v) => !v)} className={`relative h-6 w-11 rounded-full transition ${travelMode ? 'bg-rose-600' : 'bg-slate-300 dark:bg-slate-600'}`} role="switch" aria-checked={travelMode} aria-label="Toggle travel mode">
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${travelMode ? 'left-[22px]' : 'left-0.5'}`} />
            </button>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><div><h3 className="text-sm font-bold text-slate-800 dark:text-white">Before you ride</h3><p className="text-xs text-slate-400">A 20-second check can save a life · resets daily</p></div><BadgeProgress done={done} total={CHECKLIST_ITEMS.length} /></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {CHECKLIST_ITEMS.map((item) => {
              const checked = !!profile.checklist?.[item.id]
              return (
                <button key={item.id} onClick={() => toggleChecklist(item.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-semibold transition ${checked ? 'border-brand-400 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400'}`}
                  aria-pressed={checked}>
                  <span className={`grid h-5 w-5 place-items-center rounded-md border ${checked ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-300'}`}>{checked ? '✓' : ''}</span>
                  {item.label}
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
            {profile.emergencyContacts.map((c) => {
              const number = c.match(/\d+/)?.[0]
              return (
                <a key={c} href={`tel:${number}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 hover:border-rose-400 dark:border-slate-700 dark:text-slate-200">
                  <PhoneCall size={15} className="text-rose-500" /> {c}
                </a>
              )
            })}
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

      <HazardDetailModal hazard={viewing} origin={point} onClose={() => setViewing(null)} onConfirm={confirmHazard} onShare={share} />
    </div>
  )
}

function BadgeProgress({ done, total }) {
  return <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">{done}/{total} done</span>
}


===== src\pages\MapPage.jsx =====
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPinPlus, SlidersHorizontal, MapPinned } from 'lucide-react'
import HazardMap from '../components/HazardMap.jsx'
import HazardCard from '../components/HazardCard.jsx'
import HazardDetailModal from '../components/HazardDetailModal.jsx'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { ListSkeleton } from '../components/Skeleton.jsx'
import { useApp } from '../context/AppContext.jsx'
import { HAZARD_TYPES, SEVERITY_META, STATUS_META } from '../utils/format.js'

export default function MapPage() {
  const { hazards, loading, confirmHazard, addToast } = useApp()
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
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search hazard reports</span>
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a road, landmark or hazard..." className="input-base pl-10" />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-xs font-semibold text-slate-400"><SlidersHorizontal size={14} /> Filters</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className="input-base w-auto min-w-[130px]" aria-label="Filter by hazard type">
            <option value="all">All types</option>
            {HAZARD_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="input-base w-auto min-w-[120px]" aria-label="Filter by severity">
            <option value="all">All risks</option>
            {Object.entries(SEVERITY_META).map(([id, m]) => <option key={id} value={id}>{m.label} risk</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-base w-auto min-w-[120px]" aria-label="Filter by status">
            <option value="all">All statuses</option>
            {Object.entries(STATUS_META).map(([id, m]) => <option key={id} value={id}>{m.label}</option>)}
          </select>
          <Button variant={placing ? 'danger' : 'primary'} onClick={() => setPlacing((v) => !v)}>
            <MapPinPlus size={16} /> {placing ? 'Cancel pin' : 'Drop a pin'}
          </Button>
        </div>
      </div>

      <p className="text-xs text-slate-400">Showing {filtered.length} of {hazards.length} reports · click a pin for details</p>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <HazardMap hazards={hazards} visibleIds={visibleIds} selectedId={selectedId} onSelect={setSelectedId}
            placing={placing} onPlace={({ x, y }) => navigate('/report', { state: { x, y } })} />
        </div>
        <div className="max-h-[640px] space-y-3 overflow-y-auto pr-1">
          {filtered.length ? filtered.map((h) => (
            <HazardCard key={h.id} hazard={h} onView={(item) => setSelectedId(item.id)} onConfirm={confirmHazard} onShare={share} />
          )) : (
            <EmptyState icon={MapPinned} title="No matching hazards" description="Try clearing your filters or report a new hazard." action={<Button variant="secondary" onClick={() => { setQuery(''); setType('all'); setSeverity('all'); setStatus('all') }}>Clear filters</Button>} />
          )}
        </div>
      </div>

      <HazardDetailModal hazard={hazards.find((h) => h.id === selectedId)} onClose={() => setSelectedId(null)} onConfirm={confirmHazard} onShare={share} />
    </div>
  )
}


===== src\pages\ReportPage.jsx =====
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ShieldPlus, MapPin, Navigation, CheckCircle2, AlertTriangle } from 'lucide-react'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import Field from '../components/Field.jsx'
import HazardIcon from '../components/HazardIcon.jsx'
import { useApp } from '../context/AppContext.jsx'
import useGeolocation from '../hooks/useGeolocation.js'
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
  const { addHazard, profile } = useApp()
  const { point, error: geoError, loading: locating, request } = useGeolocation()
  const pin = location.state || null

  const [values, setValues] = useState({
    type: 'pothole', severity: 'high', title: '', location: '', landmark: '',
    description: '', lat: '', lon: '', anonymous: true,
  })
  const [errors, setErrors] = useState({})
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const found = validateReport(values)
    setErrors(found)
    if (Object.keys(found).length) return
    addHazard({
      ...values,
      title: values.title.trim(), location: values.location.trim(), landmark: values.landmark.trim(),
      description: values.description.trim(),
      lat: values.lat ? Number(values.lat) : point.lat,
      lon: values.lon ? Number(values.lon) : point.lon,
      x: pin?.x ?? 450, y: pin?.y ?? 300,
      reportedBy: values.anonymous ? 'Anonymous' : profile.name,
      status: 'open',
    })
    navigate('/map')
  }

  return (
    <div className="mx-auto max-w-3xl animate-fade-in">
      <Card className="p-5 sm:p-7">
        <div className="mb-6 flex items-start gap-3 border-b border-slate-100 pb-5 dark:border-slate-800">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15"><ShieldPlus size={22} /></span>
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-white">Report a road hazard</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your report appears on the public map and warns other travellers immediately.</p></div>
        </div>

        {pin && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-brand-300 bg-brand-50 p-3 text-xs font-semibold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <MapPin size={15} /> Pin placed on the map at ({pin.x}, {pin.y}). Add the road name below.
          </div>
        )}

        <form onSubmit={submit} noValidate className="space-y-5">
          <div>
            <span className="label-base">What kind of hazard?</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {HAZARD_TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => setValues((v) => ({ ...v, type: t.id }))}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold transition ${values.type === t.id ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'border-slate-200 text-slate-500 dark:border-slate-700'}`}>
                  <HazardIcon name={t.icon} size={15} /> {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="label-base">How dangerous is it?</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(SEVERITY_META).map(([id, m]) => (
                <button key={id} type="button" onClick={() => setValues((v) => ({ ...v, severity: id }))}
                  className={`rounded-xl border p-2.5 text-xs font-semibold transition ${values.severity === id ? 'border-current bg-slate-50 dark:bg-slate-800' : 'border-slate-200 text-slate-500 dark:border-slate-700'}`}
                  style={values.severity === id ? { color: m.color } : {}}>
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: m.color }} />{m.label}
                </button>
              ))}
            </div>
          </div>

          <Field label="Short title" htmlFor="title" error={errors.title} required>
            <input id="title" className="input-base" value={values.title} onChange={set('title')} placeholder="e.g. Deep pothole near the bus stop" aria-invalid={!!errors.title} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Road / area" htmlFor="location" error={errors.location} required>
              <input id="location" className="input-base" value={values.location} onChange={set('location')} placeholder="e.g. MG Road, near Trinity Circle" />
            </Field>
            <Field label="Landmark" htmlFor="landmark" hint="Optional — helps others find it">
              <input id="landmark" className="input-base" value={values.landmark} onChange={set('landmark')} placeholder="e.g. Opposite pillar 42" />
            </Field>
          </div>

          <Field label="What should people watch out for?" htmlFor="description" error={errors.description} required>
            <textarea id="description" rows={4} className="input-base resize-y" value={values.description} onChange={set('description')} placeholder="Describe the hazard, which lane it is in, and when it is most dangerous." />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Latitude" htmlFor="lat" error={errors.lat} hint="Optional — helps nearby alerts">
              <input id="lat" className="input-base" value={values.lat} onChange={set('lat')} placeholder={String(point.lat)} />
            </Field>
            <Field label="Longitude" htmlFor="lon" error={errors.lon} hint="Optional">
              <input id="lon" className="input-base" value={values.lon} onChange={set('lon')} placeholder={String(point.lon)} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={request} disabled={locating}><Navigation size={14} /> {locating ? 'Locating…' : 'Fill with my location'}</Button>
            <span className="text-[11px] text-slate-400">{geoError || 'Coordinates are optional — we will use your selected area.'}</span>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={values.anonymous} onChange={set('anonymous')} className="h-4 w-4 accent-brand-600" />
            Report anonymously (your name will not be shown)
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-400"><AlertTriangle size={13} /> Only report real hazards — false alerts put lives at risk.</p>
            <div className="flex gap-2">
              <Button variant="secondary" type="button" onClick={() => navigate('/map')}>Cancel</Button>
              <Button type="submit"><CheckCircle2 size={16} /> Publish report</Button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  )
}


===== src\pages\SettingsPage.jsx =====
import { useRef, useState } from 'react'
import { UserRound, Download, Upload, Trash2, Moon, Sun, FileJson, FileSpreadsheet, Info, PhoneCall } from 'lucide-react'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import Field from '../components/Field.jsx'
import TagInput from '../components/TagInput.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { useApp } from '../context/AppContext.jsx'
import { exportJSON, exportCSV, parseImport } from '../utils/exportImport.js'

export default function SettingsPage() {
  const { profile, setProfile, hazards, theme, toggleTheme, importData, clearData, addToast } = useApp()
  const [name, setName] = useState(profile.name)
  const [contacts, setContacts] = useState(profile.emergencyContacts)
  const [confirmClear, setConfirmClear] = useState(false)
  const fileRef = useRef(null)

  const handleImport = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseImport(text, file.name.toLowerCase().endsWith('.csv'))
      importData(parsed)
      if (parsed.profile) { setProfile(parsed.profile); setName(parsed.profile.name || name); setContacts(parsed.profile.emergencyContacts || contacts) }
    } catch (error) {
      addToast(`Import failed: ${error.message}`, 'danger')
    }
    e.target.value = ''
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-in">
      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15"><UserRound size={18} /></span><div><h2 className="text-sm font-bold text-slate-800 dark:text-white">Your profile</h2><p className="text-xs text-slate-400">Shown on reports you choose not to post anonymously</p></div></div>
        <div className="space-y-4">
          <Field label="Display name" htmlFor="profile-name"><input id="profile-name" className="input-base" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Emergency contacts" hint="Format: number — label. These become tap-to-call links.">
            <TagInput tags={contacts} onChange={setContacts} placeholder="e.g. 100 — Police" />
          </Field>
          <div className="flex justify-end"><Button onClick={() => setProfile({ name: name.trim() || 'A citizen', emergencyContacts: contacts })}>Save profile</Button></div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-800 dark:text-white">Appearance</h2>
        <p className="mt-0.5 text-xs text-slate-400">Saved on this device.</p>
        <div className="mt-4 flex gap-2">
          <Button variant={theme === 'light' ? 'primary' : 'secondary'} onClick={() => theme !== 'light' && toggleTheme()}><Sun size={16} /> Light</Button>
          <Button variant={theme === 'dark' ? 'primary' : 'secondary'} onClick={() => theme !== 'dark' && toggleTheme()}><Moon size={16} /> Dark</Button>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-800 dark:text-white">Community data</h2>
        <p className="mt-0.5 text-xs text-slate-400">Backup, restore or reset the {hazards.length} hazard reports stored on this device.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => exportJSON(hazards, profile)}><FileJson size={16} /> Export JSON</Button>
          <Button variant="secondary" onClick={() => exportCSV(hazards)}><FileSpreadsheet size={16} /> Export CSV</Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload size={16} /> Import file</Button>
          <input ref={fileRef} type="file" accept=".json,.csv,application/json,text/csv" onChange={handleImport} className="hidden" aria-label="Import JSON or CSV file" />
          <Button variant="ghost" className="ml-auto text-rose-600" onClick={() => setConfirmClear(true)}><Trash2 size={16} /> Clear all reports</Button>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-white"><Info size={16} /> How RoadGuard prevents accidents</h3>
        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <li>• A citizen spots a hazard and reports it in seconds — with a pin, photo-free description and risk level.</li>
          <li>• Travellers switch on Travel Mode to see the nearest high-risk hazards before they reach them.</li>
          <li>• Locals verify reports ("Still there") and mark them resolved when the authorities fix them.</li>
          <li>• A 20-second pre-ride checklist and tap-to-call emergency numbers act before an accident happens.</li>
        </ul>
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400"><PhoneCall size={13} /> In an emergency, always call your local emergency number first.</p>
      </Card>

      <ConfirmDialog open={confirmClear} onClose={() => setConfirmClear(false)} onConfirm={clearData} confirmLabel="Clear reports"
        title="Clear all hazard reports?" message="Every report on this device will be permanently removed. Your profile and emergency contacts are kept." />
    </div>
  )
}


===== src\utils\exportImport.js =====
import { SEVERITY_META, STATUS_META, HAZARD_TYPES } from './format.js'

function download(content, filename, type) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = filename
  document.body.appendChild(link); link.click(); link.remove()
  URL.revokeObjectURL(url)
}

export function exportJSON(hazards, profile) {
  download(JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), profile, hazards }, null, 2), 'roadguard-report.json', 'application/json')
}

export function exportCSV(hazards) {
  const headers = ['type', 'severity', 'status', 'title', 'location', 'landmark', 'description', 'lat', 'lon', 'reports', 'confirmations']
  const cell = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const rows = hazards.map((h) => headers.map((key) => cell(h[key])).join(','))
  download([headers.join(','), ...rows].join('\n'), 'roadguard-hazards.csv', 'text/csv;charset=utf-8')
}

/** Accepts this app's JSON export or a CSV with the exported column names. */
export function parseImport(text, isCSV) {
  if (!isCSV) {
    const parsed = JSON.parse(text)
    const list = Array.isArray(parsed) ? parsed : parsed.hazards
    if (!Array.isArray(list)) throw new Error('JSON must contain a hazards array.')
    return {
      hazards: list.map((h, i) => ({
        ...h,
        id: h.id || `import-${Date.now()}-${i}`,
        type: HAZARD_TYPES.some((t) => t.id === h.type) ? h.type : 'pothole',
        severity: SEVERITY_META[h.severity] ? h.severity : 'medium',
        status: STATUS_META[h.status] ? h.status : 'open',
        lat: Number(h.lat) || 12.9716, lon: Number(h.lon) || 77.5946,
        x: Number(h.x) || 450, y: Number(h.y) || 300,
        reports: Number(h.reports) || 1, confirmations: Number(h.confirmations) || 0,
      })),
      profile: parsed.profile || null,
    }
  }
  const lines = text.split(/\r?\n/).filter(Boolean)
  if (lines.length < 2) throw new Error('CSV file has no hazard rows.')
  const headers = lines[0].split(',').map((h) => h.trim())
  const hazards = lines.slice(1).map((line, i) => {
    const values = line.match(/("([^"]|"")*"|[^,]*)/g)?.map((v) => v.replace(/^"|"$/g, '').replace(/""/g, '"')) || []
    const row = Object.fromEntries(headers.map((h, j) => [h, (values[j] || '').trim()]))
    return {
      id: `import-${Date.now()}-${i}`,
      type: HAZARD_TYPES.some((t) => t.id === row.type) ? row.type : 'pothole',
      severity: SEVERITY_META[row.severity] ? row.severity : 'medium',
      status: STATUS_META[row.status] ? row.status : 'open',
      title: row.title || 'Imported hazard', location: row.location || 'Location not given',
      landmark: row.landmark || '', description: row.description || '',
      lat: Number(row.lat) || 12.9716, lon: Number(row.lon) || 77.5946,
      x: 450, y: 300, reports: Number(row.reports) || 1, confirmations: Number(row.confirmations) || 0,
      reportedBy: 'Imported', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }
  })
  return { hazards, profile: null }
}


===== src\utils\format.js =====
export const HAZARD_TYPES = [
  { id: 'pothole', label: 'Pothole', icon: 'CircleDashed', color: '#f97316' },
  { id: 'signal', label: 'Faulty signal', icon: 'TrafficCone', color: '#eab308' },
  { id: 'turn', label: 'Blind turn', icon: 'CornerUpRight', color: '#a855f7' },
  { id: 'signage', label: 'Missing sign', icon: 'Signpost', color: '#0ea5e9' },
  { id: 'flood', label: 'Waterlogging', icon: 'Waves', color: '#3b82f6' },
  { id: 'debris', label: 'Road debris', icon: 'TriangleAlert', color: '#f59e0b' },
  { id: 'animal', label: 'Stray animals', icon: 'PawPrint', color: '#14b8a6' },
  { id: 'roadwork', label: 'Road work', icon: 'Construction', color: '#8b5cf6' },
]

export const SEVERITY_META = {
  low: { label: 'Low', badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300', dot: 'bg-slate-400', color: '#94a3b8' },
  medium: { label: 'Medium', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300', dot: 'bg-amber-500', color: '#f59e0b' },
  high: { label: 'High', badge: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300', dot: 'bg-orange-500', color: '#f97316' },
  critical: { label: 'Critical', badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300', dot: 'bg-rose-500', color: '#f43f5e' },
}

export const STATUS_META = {
  open: { label: 'Reported', badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
  verified: { label: 'Verified by locals', badge: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
  resolved: { label: 'Resolved', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
}

export const CHECKLIST_ITEMS = [
  { id: 'helmet', label: 'Helmet fastened', icon: 'HardHat' },
  { id: 'seatbelt', label: 'Seatbelt on', icon: 'Armchair' },
  { id: 'tyres', label: 'Tyre pressure checked', icon: 'Circle' },
  { id: 'brakes', label: 'Brakes working', icon: 'Disc3' },
  { id: 'lights', label: 'Lights & indicators on', icon: 'Lightbulb' },
  { id: 'phone', label: 'Emergency number saved', icon: 'PhoneCall' },
]

export const getType = (id) => HAZARD_TYPES.find((t) => t.id === id) || HAZARD_TYPES[0]
export const getSeverity = (id) => SEVERITY_META[id] || SEVERITY_META.low
export const getStatus = (id) => STATUS_META[id] || STATUS_META.open

export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function timeAgo(value) {
  if (!value) return ''
  const diff = Date.now() - new Date(value).getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  const days = Math.round(hrs / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return formatDate(value)
}

export function uid(prefix = 'haz') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}


===== src\utils\geo.js =====
export const CITY_CENTER = { lat: 12.9716, lon: 77.5946, label: 'City centre (default)' }

const R = 6371 // km

/** Great-circle distance in kilometres. */
export function distanceKm(a, b) {
  if (!Number.isFinite(a?.lat) || !Number.isFinite(a?.lon) || !Number.isFinite(b?.lat) || !Number.isFinite(b?.lon)) return null
  const toRad = (v) => (v * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

export function formatDistance(km) {
  if (km === null || km === undefined) return 'Location unknown'
  if (km < 1) return `${Math.round(km * 1000)} m away`
  return `${km.toFixed(1)} km away`
}


===== tailwind.config.js =====
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'] },
      colors: {
        brand: { 50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7', 400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b' },
      },
      boxShadow: { soft: '0 10px 30px -12px rgba(15,23,42,.2)' },
      keyframes: {
        'fade-in': { '0%': { opacity: 0, transform: 'translateY(6px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        'slide-in': { '0%': { opacity: 0, transform: 'translateX(18px)' }, '100%': { opacity: 1, transform: 'translateX(0)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        ping2: { '0%': { transform: 'scale(.8)', opacity: .8 }, '100%': { transform: 'scale(2)', opacity: 0 } },
      },
      animation: {
        'fade-in': 'fade-in .35s ease-out both',
        'slide-in': 'slide-in .25s ease-out both',
        shimmer: 'shimmer 1.6s linear infinite',
        ping2: 'ping2 2s ease-out infinite',
      },
    },
  },
  plugins: [],
}


===== vite.config.js =====
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

export default defineConfig({
  plugins: [react()],
  // Local inline PostCSS avoids inheriting an unrelated parent config.
  css: { postcss: { plugins: [tailwindcss(), autoprefixer()] } },
  server: { host: true, port: 5177 },
})

