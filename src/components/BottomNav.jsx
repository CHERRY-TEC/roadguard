import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Map, PlusCircle, BellRing, BarChart3, Settings } from 'lucide-react'

const LINKS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Map', icon: Map },
  { to: '/report', label: 'Report', icon: PlusCircle },
  { to: '/alerts', label: 'Alerts', icon: BellRing },
  { to: '/stats', label: 'Stats', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-stretch border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:hidden" aria-label="Mobile navigation">
      {LINKS.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[9px] font-semibold leading-none sm:text-[10px] ${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400'}`}>
          <Icon size={18} className="shrink-0" /><span className="w-full truncate">{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
