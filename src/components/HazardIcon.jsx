import { CircleDashed, TrafficCone, CornerUpRight, Signpost, Waves, TriangleAlert, PawPrint, Construction, Siren, MapPin } from 'lucide-react'

const ICONS = { CircleDashed, TrafficCone, CornerUpRight, Signpost, Waves, TriangleAlert, PawPrint, Construction, Siren }

export default function HazardIcon({ name, size = 18, className = '' }) {
  const Icon = ICONS[name] || MapPin
  return <Icon size={size} className={className} strokeWidth={2} />
}
