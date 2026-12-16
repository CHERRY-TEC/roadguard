export const HAZARD_TYPES = [
  { id: 'pothole', label: 'Pothole', icon: 'CircleDashed', color: '#f97316' },
  { id: 'signal', label: 'Faulty signal', icon: 'TrafficCone', color: '#eab308' },
  { id: 'turn', label: 'Blind turn', icon: 'CornerUpRight', color: '#a855f7' },
  { id: 'signage', label: 'Missing sign', icon: 'Signpost', color: '#0ea5e9' },
  { id: 'flood', label: 'Waterlogging', icon: 'Waves', color: '#3b82f6' },
  { id: 'debris', label: 'Road debris', icon: 'TriangleAlert', color: '#f59e0b' },
  { id: 'animal', label: 'Stray animals', icon: 'PawPrint', color: '#14b8a6' },
  { id: 'roadwork', label: 'Road work', icon: 'Construction', color: '#8b5cf6' },
  { id: 'accident', label: 'Accident', icon: 'Siren', color: '#dc2626' },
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

// Red = high/critical, amber = medium, yellow = low.
export const PIN_COLORS = { critical: '#ef4444', high: '#ef4444', medium: '#f59e0b', low: '#eab308' }

export function isUnverified(hazard) {
  return !hazard?.confirmations
}

/** Active / Resolved / Possibly outdated (no confirmation for 7+ days). */
export function hazardTrust(hazard) {
  if (hazard?.status === 'resolved') return { label: 'Resolved', tone: 'emerald' }
  const ageDays = (Date.now() - new Date(hazard?.updatedAt || hazard?.createdAt || Date.now()).getTime()) / 86400000
  if (!hazard?.confirmations && ageDays >= 7) return { label: 'Possibly outdated', tone: 'amber' }
  return { label: 'Active', tone: hazard?.status === 'verified' ? 'sky' : 'rose' }
}
