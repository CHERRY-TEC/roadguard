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
