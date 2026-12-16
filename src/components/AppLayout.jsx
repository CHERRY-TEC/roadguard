import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Capacitor, registerPlugin } from '@capacitor/core'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import BottomNav from './BottomNav.jsx'
import ToastViewport from './ToastViewport.jsx'
import CrashSOSOverlay from './CrashSOSOverlay.jsx'
import { useApp } from '../context/AppContext.jsx'
import useCrashDetection from '../hooks/useCrashDetection.js'

const CrashDetection = registerPlugin('CrashDetection')
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const LAST_FIX_KEY = 'roadguard:last-location'

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { crashDetectionEnabled, triggerSOS, setCrashApi, sosContacts, profile } = useApp()

  // The native foreground service is the detector on Android. The browser
  // sensor is only a fallback for the PWA, so the two can never double-fire.
  const webDetectionEnabled = crashDetectionEnabled && !Capacitor.isNativePlatform()
  const crash = useCrashDetection({ enabled: webDetectionEnabled, threshold: 28, onPossibleCrash: () => triggerSOS('sensor') })

  useEffect(() => {
    setCrashApi({
      supported: Capacitor.isNativePlatform() ? true : crash.supported,
      permission: Capacitor.isNativePlatform() ? 'granted' : crash.permission,
      request: crash.request,
      isListening: crash.isListening || (Capacitor.isNativePlatform() && crashDetectionEnabled),
      acceleration: crash.acceleration,
      native: Capacitor.isNativePlatform(),
    })
  }, [crash.supported, crash.permission, crash.request, crash.isListening, crash.acceleration, crashDetectionEnabled, setCrashApi])

  // Keep the native service, SOS contacts and backend URL in sync. The service
  // can then send an alert itself while the app is in the background.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const sync = async () => {
      try {
        await CrashDetection.syncConfig({
          name: profile.name || 'A citizen',
          apiBase: API_BASE,
          contacts: JSON.stringify(sosContacts.map((c) => ({
            name: c.name, chatId: c.telegramChatId, phone: c.phone || '',
          }))),
        })
      } catch { /* native bridge unavailable */ }
    }
    sync()
  }, [sosContacts, profile.name])

  // Consume a crash event that happened before the WebView finished loading.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let cancelled = false
    const check = async () => {
      try {
        const pending = await CrashDetection.consumePendingCrash()
        if (!cancelled && pending?.pending) triggerSOS('native')
      } catch { /* no pending crash */ }
    }
    const id = setTimeout(check, 600)
    return () => { cancelled = true; clearTimeout(id) }
  }, [triggerSOS])

  // Cache a recent GPS fix so an SOS never has to invent coordinates.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return undefined
    let active = true
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        if (!active) return
        try {
          localStorage.setItem(LAST_FIX_KEY, JSON.stringify({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            speed: pos.coords.speed,
            at: Date.now(),
          }))
        } catch { /* storage unavailable */ }
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 15000 }
    )
    return () => { active = false; navigator.geolocation.clearWatch(watch) }
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-[1500px] px-4 pb-24 pt-5 sm:px-6 lg:pb-10"><Outlet /></main>
      </div>
      <BottomNav />
      <ToastViewport />
      <CrashSOSOverlay />
    </div>
  )
}
