import { CheckCheck, CircleCheck, Eye, MapPin, Share2, Users, Clock3 } from 'lucide-react'
import Badge from './Badge.jsx'
import HazardIcon from './HazardIcon.jsx'
import { getType, getSeverity, hazardTrust, isUnverified, timeAgo } from '../utils/format.js'

const SEV_TONE = { low: 'neutral', medium: 'amber', high: 'rose', critical: 'rose' }

export default function HazardCard({ hazard, onView, onConfirm, onShare }) {
  const h = hazard
  const type = getType(h.type)
  const sev = getSeverity(h.severity)
  const trust = hazardTrust(h)
  const unverified = isUnverified(h)

  return (
    <article className={`card-base flex flex-col p-4 transition hover:-translate-y-0.5 ${unverified ? 'opacity-75' : ''}`}>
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
        <Badge tone={trust.tone}>{trust.label}</Badge>
        <Badge tone="neutral">{type.label}</Badge>
        {unverified && <Badge tone="neutral">Unverified</Badge>}
      </div>

      {h.landmark && <p className="mt-3 truncate text-[11px] text-slate-400">Near {h.landmark}</p>}
      <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400"><Clock3 size={11} /> Updated {timeAgo(h.updatedAt)}</p>

      <div className="mt-3 flex items-center gap-3 text-[11px] font-semibold text-slate-500">
        <span className="flex items-center gap-1"><Users size={13} /> {h.reports || 1} reports</span>
        <span className="flex items-center gap-1"><CheckCheck size={13} /> Confirmed by {h.confirmations || 0}</span>
      </div>

      <div className="mt-4 flex items-center gap-1 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button onClick={() => onView(h)} className="btn-base btn-secondary px-2.5 py-1.5 text-xs"><Eye size={13} /> Details</button>
        <button onClick={() => onConfirm(h.id, 'confirm')} disabled={h.status === 'resolved'} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-600 disabled:opacity-30 dark:hover:bg-brand-500/10" aria-label={`Confirm ${h.title} is still there`} title="Still there"><CheckCheck size={15} /></button>
        <button onClick={() => onConfirm(h.id, 'resolve')} disabled={h.status === 'resolved'} className="rounded-lg p-2 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-30 dark:hover:bg-emerald-500/10" aria-label={`Mark ${h.title} as resolved`} title="Resolved"><CircleCheck size={15} /></button>
        <button onClick={() => onShare(h)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" aria-label={`Share ${h.title}`} title="Share alert"><Share2 size={15} /></button>
      </div>
    </article>
  )
}
