import { useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { CheckCheck, CircleCheck, MapPin, Navigation, Eye } from 'lucide-react'
import { getType, getSeverity, PIN_COLORS, hazardTrust } from '../utils/format.js'

// Custom HTML markers avoid Leaflet's missing default icon images.
const hazardIcon = (hazard) => {
  const color = PIN_COLORS[hazard.severity] || '#ef4444'
  const letter = getType(hazard.type).label.charAt(0)
  return L.divIcon({ className: 'rg-div-icon', html: `<div class="rg-pin" style="--pin:${color}">${letter}</div>`, iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14] })
}
const youIcon = L.divIcon({ className: 'rg-div-icon', html: '<div class="rg-you"></div>', iconSize: [18, 18], iconAnchor: [9, 9] })

function MapClickHandler({ placing, onPlace }) {
  useMapEvents({ click(e) { if (placing) onPlace({ lat: e.latlng.lat, lon: e.latlng.lng }) } })
  return null
}

export default function MapView({ hazards, visibleIds, origin, onView, onVerify, onResolve, demoMode, onSelect, placing, onPlace }) {
  const pins = useMemo(() => hazards.filter((h) => visibleIds.has(h.id)), [hazards, visibleIds])

  return (
    <div className="relative h-full min-h-[440px] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
      <MapContainer key={`${origin.lat.toFixed(3)}-${origin.lon.toFixed(3)}`} center={[origin.lat, origin.lon]} zoom={12} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler placing={placing} onPlace={onPlace} />

        <Marker position={[origin.lat, origin.lon]} icon={youIcon}>
          <Popup><strong>You are here</strong><br />{origin.label} · {origin.lat.toFixed(4)}, {origin.lon.toFixed(4)}</Popup>
        </Marker>

        {pins.map((h) => {
          const type = getType(h.type)
          const sev = getSeverity(h.severity)
          const trust = hazardTrust(h)
          return (
            <Marker key={`${h.id}-${h.status}-${h.confirmations}`} position={[h.lat, h.lon]} icon={hazardIcon(h)}
              eventHandlers={{ click: () => onSelect?.(h.id) }}>
              <Popup>
                <div className="min-w-[210px]">
                  <p className="text-[13px] font-extrabold text-slate-900">{h.title}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{type.label} · {sev.label} risk · {trust.label}</p>
                  <p className="mt-1 text-[11px] text-slate-600">{h.description}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{h.location}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button onClick={() => onView(h)} className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2 py-1 text-[11px] font-bold text-white"><Eye size={12} /> Details</button>
                    <button onClick={() => onVerify(h.id)} disabled={h.status === 'resolved'} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-bold text-slate-700 disabled:opacity-40"><CheckCheck size={12} /> Still there</button>
                    <button onClick={() => onResolve(h.id)} disabled={h.status === 'resolved'} className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 px-2 py-1 text-[11px] font-bold text-emerald-700 disabled:opacity-40"><CircleCheck size={12} /> Resolved</button>
                  </div>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      <div className="pointer-events-none absolute left-3 top-3 z-[500] flex flex-wrap items-center gap-2">
        <span className="rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 shadow">
          <span className="mr-1 inline-block h-2 w-2 rounded-full bg-brand-500" />{pins.length} reports on map
        </span>
        {demoMode && <span className="rounded-lg bg-brand-600 px-2.5 py-1.5 text-[10px] font-bold text-white shadow">DEMO LOCATION</span>}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[500] flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-[10px] font-bold text-slate-600 shadow">
        <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full" style={{ background: PIN_COLORS.high }} /> High</span>
        <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full" style={{ background: PIN_COLORS.medium }} /> Medium</span>
        <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full" style={{ background: PIN_COLORS.low }} /> Low</span>
        <span className="flex items-center gap-1"><Navigation size={12} className="text-blue-600" /> You</span>
        <span className="flex items-center gap-1"><MapPin size={12} /> Tap pin for details</span>
      </div>
    </div>
  )
}
