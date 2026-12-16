import { useLocation } from 'react-router-dom'
import { Menu, Moon, Sun, PlusCircle, ShieldCheck, PlayCircle } from 'lucide-react'
import Button from './Button.jsx'
import { useApp } from '../context/AppContext.jsx'

const TITLES = {
  '/': ['Safety Dashboard', 'Your community, your roads'],
  '/map': ['Hazard Map', 'See what others have reported'],
  '/report': ['Report a Hazard', 'One report can prevent an accident'],
  '/alerts': ['Nearby Alerts', 'Stay warned before you reach the danger'],
  '/stats': ['Safety Stats', 'Community hazard analytics'],
  '/settings': ['Settings', 'Profile, data and emergency numbers'],
}

export default function Topbar({ onMenu }) {
  const { pathname } = useLocation()
  const { theme, toggleTheme, demoMode, setDemoMode } = useApp()
  const [title, subtitle] = TITLES[pathname] || ['RoadGuard', '']
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85 sm:px-6">
      <button onClick={onMenu} className="rounded-lg p-2 text-slate-500 lg:hidden" aria-label="Open navigation"><Menu size={20} /></button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-bold text-slate-900 dark:text-white sm:text-lg">{title}</h1>
        <p className="hidden truncate text-xs text-slate-400 sm:block">{subtitle}</p>
      </div>
      <button onClick={() => setDemoMode(!demoMode)} aria-pressed={demoMode} aria-label="Toggle Demo Mode"
        className={`flex h-10 items-center gap-2 rounded-xl border px-3 text-xs font-bold ${demoMode ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-300'}`}>
        <PlayCircle size={16} /><span className="hidden sm:inline">Demo Mode</span>
        <span className={`relative h-4 w-8 rounded-full ${demoMode ? 'bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
          <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${demoMode ? 'left-[18px]' : 'left-0.5'}`} />
        </span>
      </button>
      <button onClick={toggleTheme} className="rounded-xl border border-slate-200 p-2.5 text-slate-500 dark:border-slate-700 dark:text-slate-300" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
        {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
      </button>
      <Button to="/report" className="hidden sm:inline-flex"><PlusCircle size={16} /> Report hazard</Button>
      <Button to="/report" size="icon" className="sm:hidden" aria-label="Report hazard"><ShieldCheck size={17} /></Button>
    </header>
  )
}
