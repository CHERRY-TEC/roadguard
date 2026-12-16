import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { usePersistentReducer } from '../hooks/useLocalStorage.js'
import { SAMPLE_HAZARDS, DEFAULT_PROFILE } from '../data/sampleHazards.js'
import { uid } from '../utils/format.js'

const AppContext = createContext(null)

const INITIAL_STATE = {
  hazards: SAMPLE_HAZARDS,
  profile: DEFAULT_PROFILE,
  theme: 'dark',
  demoMode: false,
  sosContacts: [],
  crashDetectionEnabled: false,
}

function normalizeState(saved) {
  return {
    ...INITIAL_STATE,
    ...saved,
    hazards: Array.isArray(saved?.hazards)
      ? saved.hazards.map((h) => ({ reports: 1, confirmations: 0, reportedBy: 'Anonymous', ...h }))
      : SAMPLE_HAZARDS,
    profile: { ...DEFAULT_PROFILE, ...(saved?.profile || {}) },
    // Demo Mode is intentionally session-only: a stale demo flag must never
    // turn simulated coordinates into a "real" accident alert.
    demoMode: false,
    sosContacts: Array.isArray(saved?.sosContacts)
      ? saved.sosContacts.slice(0, 3).map((c) => ({
        id: c.id || uid('contact'),
        name: c.name || '',
        telegramChatId: c.telegramChatId || '',
        phone: c.phone || '',
      }))
      : [],
    // Crash detection requires an explicit opt-in on every install.
    crashDetectionEnabled: saved?.crashDetectionEnabled === true,
  }
}

export function appReducer(state, action) {
  const now = new Date().toISOString()
  const today = now.slice(0, 10)
  switch (action.type) {
    case 'ADD_HAZARD':
      return { ...state, hazards: [action.payload, ...state.hazards] }
    case 'UPDATE_HAZARD':
      return {
        ...state,
        hazards: state.hazards.map((h) => h.id === action.payload.id ? { ...h, ...action.payload.changes, updatedAt: now } : h),
      }
    case 'CONFIRM_HAZARD':
      return {
        ...state,
        hazards: state.hazards.map((h) => {
          if (h.id !== action.payload.id) return h
          if (action.payload.kind === 'resolve') return { ...h, status: 'resolved', updatedAt: now }
          const confirmations = (h.confirmations || 0) + 1
          return { ...h, confirmations, status: h.status === 'open' && confirmations >= 2 ? 'verified' : h.status, updatedAt: now }
        }),
      }
    case 'TOGGLE_CHECKLIST': {
      const p = state.profile
      const checklist = p.checklistDate === today ? { ...p.checklist } : {}
      checklist[action.payload] = !checklist[action.payload]
      return { ...state, profile: { ...p, checklistDate: today, checklist } }
    }
    case 'SET_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.payload } }
    case 'SET_THEME':
      return { ...state, theme: action.payload }
    case 'IMPORT_DATA':
      return {
        ...state,
        hazards: action.payload.hazards,
        profile: action.payload.profile ? { ...state.profile, ...action.payload.profile } : state.profile,
      }
    case 'DELETE_HAZARD':
      return { ...state, hazards: state.hazards.filter((h) => h.id !== action.payload) }
    case 'SET_DEMO_MODE':
      return { ...state, demoMode: action.payload }
    case 'LOAD_DEMO':
      return { ...state, hazards: SAMPLE_HAZARDS }
    case 'SET_SOS_CONTACTS':
      return { ...state, sosContacts: action.payload }
    case 'SET_CRASH_DETECTION':
      return { ...state, crashDetectionEnabled: action.payload }
    case 'CLEAR_DATA':
      return { ...state, hazards: [] }
    default:
      return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch, storageError] = usePersistentReducer(appReducer, 'roadguard:state:v1', INITIAL_STATE, normalizeState)
  const [toasts, setToasts] = useState([])
  const [loading, setLoading] = useState(true)
  const [sos, setSos] = useState(null) // transient — never persisted
  const [crashApi, setCrashApi] = useState(null)
  const warned = useRef(false)
  const lastSOS = useRef(0)

  useEffect(() => {
    const id = setTimeout(() => setLoading(false), 600)
    return () => clearTimeout(id)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark')
    document.documentElement.setAttribute('data-theme', state.theme)
  }, [state.theme])

  const removeToast = (id) => setToasts((t) => t.filter((x) => x.id !== id))
  const addToast = (message, type = 'success') => {
    const id = uid('toast')
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => removeToast(id), 3200)
  }

  // Corrupted saved data was already replaced with safe defaults by storage.js.
  useEffect(() => {
    if (storageError && !warned.current) {
      warned.current = true
      addToast('Saved data could not be read — reset safely to sample reports', 'danger')
    }
  }, [storageError, addToast])

  const actions = useMemo(() => ({
    addHazard: (hazard) => {
      const at = new Date().toISOString()
      dispatch({ type: 'ADD_HAZARD', payload: { ...hazard, id: hazard.id || uid(), reports: 1, confirmations: 0, reportedBy: hazard.reportedBy || 'Anonymous', createdAt: at, updatedAt: at } })
      addToast('Hazard reported — thank you for protecting others')
    },
    updateHazard: (id, changes) => {
      dispatch({ type: 'UPDATE_HAZARD', payload: { id, changes } })
      addToast('Report updated')
    },
    confirmHazard: (id, kind) => {
      dispatch({ type: 'CONFIRM_HAZARD', payload: { id, kind } })
      addToast(kind === 'resolve' ? 'Marked as resolved' : 'Thanks — report verified')
    },
    deleteHazard: (id) => {
      dispatch({ type: 'DELETE_HAZARD', payload: id })
      addToast('Report deleted', 'danger')
    },
    setDemoMode: (on) => {
      dispatch({ type: 'SET_DEMO_MODE', payload: on })
      if (on) dispatch({ type: 'LOAD_DEMO' })
      addToast(on ? 'Demo Mode on — sample reports and city centre loaded' : 'Demo Mode off — using your own data')
    },
    loadDemo: () => {
      dispatch({ type: 'LOAD_DEMO' })
      addToast('Sample reports restored')
    },
    saveSOSContacts: (contacts) => {
      dispatch({ type: 'SET_SOS_CONTACTS', payload: contacts })
      addToast(`${contacts.length} emergency contact${contacts.length === 1 ? '' : 's'} saved`)
    },
    setCrashDetectionEnabled: (on) => {
      dispatch({ type: 'SET_CRASH_DETECTION', payload: on })
      addToast(on ? 'Crash detection enabled' : 'Crash detection disabled')
    },
    triggerSOS: (source = 'manual') => {
      const now = Date.now()
      // Cooldown prevents overlapping countdowns from the web and native detectors.
      if (now - lastSOS.current < 30000) return
      lastSOS.current = now
      setSos({ id: now, startedAt: now, source })
      addToast('Possible accident detected — stay calm', 'danger')
    },
    closeSOS: () => setSos(null),
    setCrashApi,
    toggleChecklist: (item) => dispatch({ type: 'TOGGLE_CHECKLIST', payload: item }),
    setProfile: (changes) => { dispatch({ type: 'SET_PROFILE', payload: changes }); addToast('Profile saved') },
    toggleTheme: () => dispatch({ type: 'SET_THEME', payload: state.theme === 'dark' ? 'light' : 'dark' }),
    importData: (data) => { dispatch({ type: 'IMPORT_DATA', payload: data }); addToast(`Imported ${data.hazards.length} hazard reports`) },
    clearData: () => { dispatch({ type: 'CLEAR_DATA' }); addToast('All hazard reports cleared', 'danger') },
    addToast, removeToast,
  }), [dispatch, state.theme])

  const value = useMemo(() => ({ ...state, ...actions, toasts, loading, sos, crashApi }), [state, actions, toasts, loading, sos, crashApi])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}
