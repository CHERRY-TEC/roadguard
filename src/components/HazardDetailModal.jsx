import { useState } from 'react'
import Modal from './Modal.jsx'
import Button from './Button.jsx'
import Badge from './Badge.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import HazardIcon from './HazardIcon.jsx'
import { MapPin, Clock3, Users, CheckCheck, Share2, CircleCheck, Navigation, Trash2 } from 'lucide-react'
import { getType, getSeverity, hazardTrust, isUnverified, timeAgo, formatDate } from '../utils/format.js'
import { formatDistance, haversineKm as distanceKm } from '../utils/haversine.js'

export default function HazardDetailModal({ hazard, origin, onClose, onConfirm, onShare, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  if (!hazard) return null
  const h = hazard
  const type = getType(h.type)
  const sev = getSeverity(h.severity)
  const trust = hazardTrust(h)
  const dist = origin ? distanceKm(origin, h) : null
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${h.lat},${h.lon}`

  return (
    <>
      <Modal open onClose={onClose} title={h.title} description={type.label + ' · ' + trust.label} size="lg"
        footer={<>
          {onDelete && <Button variant="ghost" className="text-rose-600" onClick={() => setConfirming(true)}><Trash2 size={15} /> Delete</Button>}
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button variant="ghost" onClick={() => onShare(h)}><Share2 size={15} /> Share</Button>
          <Button onClick={() => onConfirm(h.id, 'confirm')} disabled={h.status === 'resolved'}><CheckCheck size={15} /> Still there</Button>
        </>}>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone={h.severity === 'critical' || h.severity === 'high' ? 'rose' : 'amber'}>{sev.label} risk</Badge>
            <Badge tone="brand">{type.label}</Badge>
            <Badge tone={trust.tone}>{trust.label}</Badge>
            {isUnverified(h) && <Badge tone="neutral">Unverified</Badge>}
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
            <Info icon={CheckCheck} label="Confirmed by" value={h.confirmations || 0} />
            <Info icon={Clock3} label="Last updated" value={timeAgo(h.updatedAt)} />
          </div>

          <div className="flex flex-wrap gap-2">
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="btn-base btn-secondary text-xs"><Navigation size={14} /> Open in Maps</a>
            {h.status !== 'resolved' && <Button size="sm" variant="ghost" onClick={() => { onConfirm(h.id, 'resolve'); onClose() }}><CircleCheck size={14} /> Mark resolved</Button>}
          </div>
          <p className="text-[11px] text-slate-400">Reported by {h.reportedBy} · {formatDate(h.createdAt)}</p>
        </div>
      </Modal>

      <ConfirmDialog open={confirming} onClose={() => setConfirming(false)} onConfirm={() => { onDelete(h.id); onClose() }} confirmLabel="Delete report"
        title="Delete this report?" message={`“${h.title}” will be permanently removed from this device.`} />
    </>
  )
}

function Info({ icon: Icon, label, value }) {
  return <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><Icon size={15} className="mx-auto text-brand-500" /><p className="mt-1 text-sm font-bold text-slate-800 dark:text-white">{value}</p><p className="text-[10px] text-slate-400">{label}</p></div>
}
