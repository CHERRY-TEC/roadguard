import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Map, PlusCircle, BellRing, BarChart3, Settings, ShieldCheck, X } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'

const LINKS = [
  { to: '/', label: 'Safety Dashboard', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Hazard Map', icon: Map },
  { to: '/report', label: 'Report a Hazard', icon: PlusCircle },
  { to: '/alerts', label: 'Nearby Alerts', icon: BellRing },
  { to: '/stats', label: 'Safety Stats', icon: BarChart3 },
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
