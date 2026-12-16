import { useCallback, useEffect, useRef, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { Siren, PhoneCall, MessageSquare, MessageCircle, MapPin, CheckCircle2, ShieldAlert, RefreshCw } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { CITY_CENTER } from '../utils/geo.js'
import { sendTelegramAlert, flushSOSQueue, watchOnlineRetry } from '../utils/telegram.js'

const CrashDetection = registerPlugin('CrashDetection')
const COUNTDOWN_SECONDS = 15
const LAST_FIX_KEY = 'roadguard:last-location'

function cachedFix() {
  try {
    const raw = localStorage.getItem(LAST_FIX_KEY)
    if (!raw) return null
    const fix = JSON.parse(raw)
    if (!Number.isFinite(fix.lat) || !Number.isFinite(fix.lon)) return null
    return fix
  } catch { return null }
}

function ageLabel(at) {
  const mins = Math.max(0, Math.round((Date.now() - at) / 60000))
  if (mins < 1) return 'moments ago'
  if (mins === 1) return '1 minute ago'
  return `${mins} minutes ago`
}

/** Full-screen accident alert: confirm you are safe, or send the SOS. */
export default function CrashSOSOverlay() {
  const { sos, closeSOS, sosContacts, demoMode, profile, addHazard, addToast } = useApp()
  const nativeHandled = Capacitor.isNativePlatform() && sos?.source === 'native'
  const [remaining, setRemaining] = useState(COUNTDOWN_SECONDS)
  const [expired, setExpired] = useState(false)
  const [location, setLocation] = useState(null)
  const [telegramState, setTelegramState] = useState('idle') // idle | sending | sent | failed | demo
  const [telegramError, setTelegramError] = useState('')
  const okRef = useRef(null)
  const accidentAdded = useRef(false)
  const alertSent = useRef(false)

  useEffect(() => {
    if (!sos) return
    setRemaining(COUNTDOWN_SECONDS)
    setExpired(false)
    setLocation(null)
    setTelegramState('idle')
    setTelegramError('')
    accidentAdded.current = false
    alertSent.current = false
    okRef.current?.focus()
  }, [sos])

  useEffect(() => {
    if (!sos || expired) return undefined
    const id = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000)
    return () => clearInterval(id)
  }, [sos, expired])

  useEffect(() => {
    if (remaining === 0 && sos && !expired) setExpired(true)
  }, [remaining, sos, expired])

  // Alert the user even if the screen is locked / the tab is in the background.
  useEffect(() => {
    if (!sos || expired) return undefined
    const pulse = () => {
      if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 800])
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext
        if (!Ctx) return
        const ctx = new Ctx()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = 880
        gain.gain.value = 0.12
        osc.connect(gain).connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.25)
        osc.onended = () => ctx.close()
      } catch { /* audio blocked — vibration still works */ }
    }
    pulse()
    const id = setInterval(pulse, 1600)
    return () => { clearInterval(id); if (navigator.vibrate) navigator.vibrate(0) }
  }, [sos, expired])

  // Never report demo coordinates as a real accident location.
  useEffect(() => {
    if (!expired || location) return
    if (demoMode) {
      setLocation({ demo: true, lat: CITY_CENTER.lat, lon: CITY_CENTER.lon, label: 'Demo coordinates — NOT a real location' })
      return
    }

    const resolve = async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          const fix = await CrashDetection.getLastLocation()
          if (fix?.lat != null && fix?.lon != null) {
            setLocation({ lat: fix.lat, lon: fix.lon, stale: true, at: fix.at, label: `Last known GPS fix · ${ageLabel(fix.at)}` })
            return
          }
        } catch { /* web geolocation fallback below */ }
        setLocation({ unavailable: true, label: 'Location unavailable — no GPS fix yet' })
        return
      }

      if (!navigator.geolocation) {
        setLocation({ unavailable: true, label: 'Location unavailable on this device' })
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Current location' }),
        () => {
          const fix = cachedFix()
          if (fix && Date.now() - fix.at < 10 * 60 * 1000) {
            setLocation({ lat: fix.lat, lon: fix.lon, stale: true, at: fix.at, label: `Last known location · ${ageLabel(fix.at)}` })
          } else {
            setLocation({ unavailable: true, label: 'Location unavailable — no recent fix' })
          }
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
      )
    }
    resolve()
  }, [expired, location, demoMode])

  const buildText = useCallback((point) => {
    const head = `Possible accident detected for ${profile.name}. `
    if (point.demo) return `${head}DEMO TEST — coordinates are simulated, not a real location.`
    if (point.unavailable) return `${head}Location unavailable at the time of the alert.`
    const link = `https://maps.google.com/?q=${point.lat},${point.lon}`
    return point.stale
      ? `${head}Last known location (${ageLabel(point.at)}, not live): ${link}`
      : `${head}Location: ${link}`
  }, [profile.name])

  const sendAlerts = async (point) => {
    if (!point || alertSent.current) return

    if (demoMode) {
      alertSent.current = true
      setTelegramState('demo')
      setTelegramError('Demo Mode is on — no real alert was sent and no accident report was created.')
      return
    }
    if (!sosContacts.length) {
      setTelegramState('failed')
      setTelegramError('No emergency contact is saved. Add one in Settings before relying on SOS.')
      return
    }

    alertSent.current = true
    setTelegramState('sending')
    setTelegramError('')
    const results = await Promise.allSettled(sosContacts.map((c) => sendTelegramAlert({ chatId: c.telegramChatId, point, name: profile.name })))
    const ok = results.filter((r) => r.status === 'fulfilled')

    if (ok.length) {
      setTelegramState('sent')
      addToast(`SOS sent to ${ok.length} Telegram contact${ok.length === 1 ? '' : 's'}`)
    } else {
      setTelegramState('failed')
      const reason = results[0]?.reason?.message || 'Could not reach Telegram.'
      setTelegramError(reason.includes('bot can') || reason.includes('chat not found')
        ? `${reason} Ask your contact to press /start on the bot first.`
        : reason)
      addToast('Telegram SOS failed — trying offline fallback', 'danger')

      // Silent native SMS fallback: an injured user cannot tap a link.
      if (Capacitor.isNativePlatform()) {
        for (const c of sosContacts.filter((x) => x.phone)) {
          try { await CrashDetection.sendSms({ phone: c.phone, text }) } catch { /* manual links remain */ }
        }
      }
    }
  }

  useEffect(() => {
    // On Android the background service owns the countdown and the send. This
    // screen is informational, so it must not send a second alert.
    if (expired && location && !nativeHandled) sendAlerts(location)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expired, location, nativeHandled])

  // Only create a report for a real (non-demo) location.
  useEffect(() => {
    if (!expired || !location || location.demo || location.unavailable || accidentAdded.current) return
    accidentAdded.current = true
    addHazard({
      type: 'accident', severity: 'high', status: 'open',
      title: 'Possible accident reported',
      location: location.unavailable ? 'Location unknown' : (location.label || 'Reported location'),
      landmark: 'SOS alert',
      description: `An emergency SOS was triggered for ${profile.name}. ${buildText(location)}`,
      lat: location.unavailable ? CITY_CENTER.lat : location.lat,
      lon: location.unavailable ? CITY_CENTER.lon : location.lon,
      x: 450, y: 300,
      reportedBy: 'SOS system', notes: 'Automatically created by Accident Detection & SOS.',
    })
    addToast('Accident report added to the map', 'danger')
  }, [expired, location, profile.name, addHazard, addToast, buildText])

  // Automatic retry when connectivity returns.
  useEffect(() => watchOnlineRetry((r) => {
    setTelegramState('sent')
    setTelegramError('')
    addToast(`Queued SOS delivered (${r.sent})`)
  }), [addToast])

  if (!sos) return null

  const mapsLink = location && !location.demo && !location.unavailable
    ? `https://maps.google.com/?q=${location.lat},${location.lon}`
    : ''
  const fallbackText = location ? buildText(location) : ''

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/95 p-4 backdrop-blur" role="dialog" aria-modal="true" aria-label="Possible accident detected">
      <div className="w-full max-w-lg rounded-3xl border-2 border-rose-500 bg-white p-6 text-center shadow-2xl dark:bg-slate-900 sm:p-8">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-rose-600 text-white"><Siren size={38} /></span>
        <h2 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">Possible accident detected.</h2>
        <p className="mt-1 text-lg font-bold text-rose-600 dark:text-rose-400">Are you OK?</p>

        {!expired ? (
          <>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Cancel before the countdown ends or an SOS will be sent to your Telegram contacts.</p>
            <div className="my-6" aria-live="polite">
              <p className="text-7xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">{remaining}</p>
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">seconds left</p>
            </div>
            <button ref={okRef} onClick={async () => {
              if (nativeHandled) {
                try { await CrashDetection.cancelSos() } catch { /* notification action still works */ }
              }
              closeSOS()
              addToast('Glad you are safe — alerts cancelled')
            }}
              className="btn-base w-full bg-brand-600 py-5 text-xl text-white hover:bg-brand-700">
              <CheckCircle2 size={24} /> I'm OK — cancel SOS
            </button>
            <p className="mt-3 text-[11px] text-slate-400">Your phone may vibrate and beep. Tap the button if you are safe.</p>
          </>
        ) : (
          <div className="mt-4 space-y-4 text-left">
            <div className="flex items-start gap-3 rounded-2xl bg-rose-50 p-4 dark:bg-rose-500/10">
              <MapPin size={18} className="mt-0.5 shrink-0 text-rose-600" />
              <div><p className="text-sm font-bold text-rose-700 dark:text-rose-300">Location attached to the alert</p>
                <p className="text-xs text-rose-600/90 dark:text-rose-300/80">{location ? location.label : 'Getting location…'}</p>
                {mapsLink && <a href={mapsLink} target="_blank" rel="noreferrer" className="mt-1 block break-all text-[11px] font-semibold text-brand-600 underline dark:text-brand-400">{mapsLink}</a>}
              </div>
            </div>

            <div className={`rounded-xl p-3 text-xs font-semibold ${telegramState === 'sent' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : telegramState === 'failed' ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`} role="status">
              {nativeHandled && 'RoadGuard background service is running the countdown and will send the alert. Tap I’m OK to cancel it.'}
              {!nativeHandled && telegramState === 'sending' && 'Sending Telegram alert…'}
              {telegramState === 'sent' && 'Telegram alert sent successfully.'}
              {telegramState === 'demo' && 'Demo alert only — nothing was sent.'}
              {telegramState === 'failed' && `Telegram alert not sent: ${telegramError}`}
              {telegramState === 'idle' && 'Waiting to send the Telegram alert…'}
            </div>

            <a href="tel:112" className="btn-base flex w-full bg-rose-600 py-4 text-lg text-white hover:bg-rose-700">
              <PhoneCall size={22} /> Call 112 now
            </a>

            {sosContacts.length === 0 && (
              <p className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                <ShieldAlert size={14} /> Add an emergency contact in Settings — SOS cannot send without one.
              </p>
            )}

            {(telegramState === 'failed' || telegramState === 'idle') && sosContacts.length > 0 && (
              <div className="space-y-2 rounded-2xl border border-amber-300 p-3 dark:border-amber-500/30">
                <p className="text-xs font-bold text-amber-700 dark:text-amber-300">Manual fallback (works without internet)</p>
                {sosContacts.filter((c) => c.phone).length === 0 ? (
                  <p className="text-xs text-slate-500">No phone numbers saved for SMS/WhatsApp. Add one in Settings.</p>
                ) : sosContacts.filter((c) => c.phone).map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2 dark:border-slate-700">
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{c.name}</span>
                    <a href={`sms:${c.phone}?&body=${encodeURIComponent(fallbackText)}`} className="btn-base border border-slate-300 px-3 py-2 text-xs dark:border-slate-600"><MessageSquare size={14} /> SMS</a>
                    <a href={`https://wa.me/${c.phone.replace(/\D/g, '')}?text=${encodeURIComponent(fallbackText)}`} target="_blank" rel="noreferrer" className="btn-base bg-emerald-600 px-3 py-2 text-xs text-white"><MessageCircle size={14} /> WhatsApp</a>
                  </div>
                ))}
                <button onClick={async () => {
                  const r = await flushSOSQueue()
                  if (r.sent) { setTelegramState('sent'); setTelegramError(''); addToast(`Queued SOS delivered (${r.sent})`) }
                  else addToast('Still offline — alert stays queued', 'danger')
                  alertSent.current = false
                }} className="btn-base w-full border border-brand-400 py-2 text-xs text-brand-600"><RefreshCw size={14} /> Retry sending</button>
              </div>
            )}

            <button onClick={closeSOS} className="btn-base w-full border border-slate-300 py-3 text-sm dark:border-slate-700">Close SOS</button>
            <p className="text-[11px] leading-relaxed text-slate-400">In a real emergency call your local emergency number first. RoadGuard is a supplement, not a replacement.</p>
          </div>
        )}
      </div>
    </div>
  )
}
