import Modal from './Modal.jsx'
import Button from './Button.jsx'
import { CopyCheck, ArrowRight, MapPin } from 'lucide-react'
import { getType, getSeverity, timeAgo } from '../utils/format.js'
import { formatDistance } from '../utils/haversine.js'

/** Shown when a new report is within ~50 m of an existing active report. */
export default function DuplicateDialog({ existing, distance, onConfirmExisting, onSubmitAnyway, onClose }) {
  if (!existing) return null
  const type = getType(existing.type)
  return (
    <Modal open onClose={onClose} title="Is this the same hazard?" description="A very similar active report already exists nearby." size="sm"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Go back</Button>
        <Button onClick={onSubmitAnyway}>Submit anyway</Button>
      </>}>
      <div className="space-y-3">
        <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <p className="text-sm font-bold text-slate-900 dark:text-white">{existing.title}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> {existing.location} · {formatDistance(distance)} away</p>
          <p className="mt-1 text-xs text-slate-500">{type.label} · {getSeverity(existing.severity).label} risk · reported {timeAgo(existing.createdAt)}</p>
        </div>
        <Button className="w-full" variant="secondary" onClick={onConfirmExisting}><CopyCheck size={16} /> Yes, confirm the existing report</Button>
        <p className="text-[11px] text-slate-400">Confirming avoids duplicate alerts and makes the existing report more trustworthy.</p>
        <p className="flex items-center gap-1 text-[11px] text-slate-400"><ArrowRight size={12} /> Choose "Submit anyway" if this is a genuinely new, separate hazard.</p>
      </div>
    </Modal>
  )
}
