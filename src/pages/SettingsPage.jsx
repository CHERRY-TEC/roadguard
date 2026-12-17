import { useEffect, useRef, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { UserRound, Download, Upload, Trash2, Moon, Sun, FileJson, FileSpreadsheet, Info, PhoneCall, Siren, ShieldAlert } from 'lucide-react'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import Field from '../components/Field.jsx'
import TagInput from '../components/TagInput.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import EmergencyContacts from '../components/EmergencyContacts.jsx'
import { useApp } from '../context/AppContext.jsx'
import { exportJSON, exportCSV, parseImport } from '../utils/exportImport.js'
import { isTelegramConfigured, maskToken } from '../utils/telegram.js'

const CrashDetection = registerPlugin('CrashDetection')

export default function SettingsPage() {
  const {
    profile, setProfile, hazards, theme, toggleTheme, importData, clearData, addToast,
    sosContacts, saveSOSContacts, crashDetectionEnabled, setCrashDetectionEnabled, crashApi, triggerSOS,
  } = useApp()
  const [name, setName] = useState(profile.name)
  const [contacts, setContacts] = useState(profile.emergencyContacts)
  const [confirmClear, setConfirmClear] = useState(false)
  const [crashMessage, setCrashMessage] = useState('')
  const [permissions, setPermissions] = useState(null)
  const [isDemo, setIsDemo] = useState(false)
  const fileRef = useRef(null)

  const refreshPermissions = async () => {
    if (!Capacitor.isNativePlatform()) return
    try {
      setPermissions(await CrashDetection.checkPermissions())
      const info = await CrashDetection.buildInfo()
      setIsDemo(!!info?.demo)
    } catch { /* bridge unavailable */ }
  }
  useEffect(() => { refreshPermissions() }, [])

  const allowBackgroundLocation = async () => {
    try {
      const result = await CrashDetection.requestBackgroundLocation()
      if (result?.demo) setCrashMessage('Background location is not included in the demo APK to avoid Play Protect. Use the full build for that feature.')
      else if (result?.openedSettings) setCrashMessage('Choose “Allow all the time” for RoadGuard in Android settings.')
    } catch { /* user declined */ }
    refreshPermissions()
  }
  const allowBatteryExemption = async () => {
    try { await CrashDetection.requestBatteryOptimizationOptOut() } catch { /* OEM blocked */ }
    refreshPermissions()
  }

  const startCrashDetection = async () => {
    if (!Capacitor.isNativePlatform()) {
      const result = crashApi ? await crashApi.request() : { ok: false, message: 'Crash detection is still loading.' }
      if (!result.ok) { setCrashMessage(result.message || 'Motion access is not available on this device.'); return }
      setCrashDetectionEnabled(true)
      setCrashMessage('Crash detection is active while this web app is open.')
      return
    }
    try {
      // Step 1: foreground location. Background location is a separate step
      // below, as Android 11+ requires.
      await CrashDetection.requestLocation()
      await CrashDetection.start()
      setCrashDetectionEnabled(true)
      setCrashMessage('Crash detection is active. Complete steps 2 and 3 for reliable background alerts.')
      refreshPermissions()
    } catch (error) {
      setCrashMessage(error.message || 'Could not start crash detection.')
    }
  }

  const stopCrashDetection = async () => {
    if (Capacitor.isNativePlatform()) { try { await CrashDetection.stop() } catch { /* already stopped */ } }
    setCrashDetectionEnabled(false)
    setCrashMessage('Crash detection is off.')
  }

  const toggleCrash = () => {
    if (crashDetectionEnabled) stopCrashDetection()
    else startCrashDetection()
  }

  const handleImport = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseImport(text, file.name.toLowerCase().endsWith('.csv'))
      importData(parsed)
      if (parsed.profile) { setProfile(parsed.profile); setName(parsed.profile.name || name); setContacts(parsed.profile.emergencyContacts || contacts) }
    } catch (error) {
      addToast(`Import failed: ${error.message}`, 'danger')
    }
    e.target.value = ''
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-in">
      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15"><UserRound size={18} /></span><div><h2 className="text-sm font-bold text-slate-800 dark:text-white">Your profile</h2><p className="text-xs text-slate-400">Shown on reports you choose not to post anonymously</p></div></div>
        <div className="space-y-4">
          <Field label="Display name" htmlFor="profile-name"><input id="profile-name" className="input-base" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Emergency contacts" hint="Format: number — label. These become tap-to-call links.">
            <TagInput tags={contacts} onChange={setContacts} placeholder="e.g. 100 — Police" />
          </Field>
          <div className="flex justify-end"><Button onClick={() => setProfile({ name: name.trim() || 'A citizen', emergencyContacts: contacts })}>Save profile</Button></div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-800 dark:text-white">Appearance</h2>
        <p className="mt-0.5 text-xs text-slate-400">Saved on this device.</p>
        <div className="mt-4 flex gap-2">
          <Button variant={theme === 'light' ? 'primary' : 'secondary'} onClick={() => theme !== 'light' && toggleTheme()}><Sun size={16} /> Light</Button>
          <Button variant={theme === 'dark' ? 'primary' : 'secondary'} onClick={() => theme !== 'dark' && toggleTheme()}><Moon size={16} /> Dark</Button>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15"><Siren size={18} /></span>
          <div><h2 className="text-sm font-bold text-slate-800 dark:text-white">Accident detection & SOS</h2><p className="text-xs text-slate-400">Automatic crash alerts using motion sensors</p></div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-white">Crash detection</p>
            <p className="text-[11px] text-slate-500">Off by default. Turn it on to start monitoring. A hard impact while travelling, followed by stillness, starts the SOS countdown.</p>
          </div>
          <button onClick={toggleCrash} role="switch" aria-checked={crashDetectionEnabled} aria-label="Toggle crash detection"
            className={`relative h-7 w-12 shrink-0 rounded-full transition ${crashDetectionEnabled ? 'bg-rose-600' : 'bg-slate-300 dark:bg-slate-600'}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${crashDetectionEnabled ? 'left-[26px]' : 'left-1'}`} />
          </button>
        </div>

        {crashApi?.supported ? (
          crashApi.permission === 'granted' ? (
            <p className="mt-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400">Motion sensor ready.</p>
          ) : (
            <Button size="sm" variant="secondary" className="mt-3" onClick={startCrashDetection}><ShieldAlert size={15} /> Enable crash detection</Button>
          )
        ) : (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
            This device does not support motion sensors. You can still test the SOS flow with the Simulate Crash button below.
          </p>
        )}
        {crashApi?.isListening && (
          <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Sensor is listening. Live acceleration: {crashApi.acceleration ?? 0} m/s² (hard impact, then hold still 1.5s)
          </p>
        )}
        {crashMessage && <p className="mt-2 text-xs text-slate-500" role="status">{crashMessage}</p>}

        {Capacitor.isNativePlatform() && permissions && (
          <div className="mt-4 space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <p className="text-xs font-bold text-slate-800 dark:text-white">Android permissions</p>
            {[
              ['Foreground location', permissions.location],
              [isDemo ? 'Background location — not in demo APK' : 'Background location (step 2)', isDemo ? null : permissions.backgroundLocation],
              ['Battery exemption (step 3)', permissions.batteryExempt],
              [isDemo ? 'SMS fallback — not in demo APK' : 'SMS fallback', isDemo ? null : permissions.sms],
            ].map(([label, ok]) => (
              <p key={label} className={`flex items-center gap-2 text-[11px] font-semibold ${ok === true ? 'text-emerald-600 dark:text-emerald-400' : ok === false ? 'text-amber-600 dark:text-amber-300' : 'text-slate-400'}`}>
                <span>{ok === true ? '✓' : ok === false ? '○' : '—'}</span> {label}
              </p>
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              {!isDemo && !permissions.backgroundLocation && <Button size="sm" variant="secondary" onClick={allowBackgroundLocation}>Allow background location</Button>}
              {!permissions.batteryExempt && <Button size="sm" variant="secondary" onClick={allowBatteryExemption}>Ignore battery optimization</Button>}
            </div>
            <p className="text-[10px] leading-relaxed text-slate-400">{isDemo
              ? 'Demo APK omits background location and SMS to avoid Play Protect. Telegram SOS, maps and the in-app countdown still work.'
              : 'SMS permission is requested when you save a phone number in the emergency contact form.'}</p>
          </div>
        )}

        <p className="mt-3 text-[11px] text-slate-500">
          Telegram sends through the RoadGuard backend ({maskToken()}) — the bot token is never stored in the app.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="danger" onClick={triggerSOS}><Siren size={15} /> Simulate Crash</Button>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <EmergencyContacts contacts={sosContacts} onSave={saveSOSContacts} />
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-800 dark:text-white">Community data</h2>
        <p className="mt-0.5 text-xs text-slate-400">Backup, restore or reset the {hazards.length} hazard reports stored on this device.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => { exportJSON(hazards, profile); addToast('JSON export downloaded') }}><FileJson size={16} /> Export JSON</Button>
          <Button variant="secondary" onClick={() => { exportCSV(hazards); addToast('CSV export downloaded') }}><FileSpreadsheet size={16} /> Export CSV</Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload size={16} /> Import file</Button>
          <input ref={fileRef} type="file" accept=".json,.csv,application/json,text/csv" onChange={handleImport} className="hidden" aria-label="Import JSON or CSV file" />
          <Button variant="ghost" className="ml-auto text-rose-600" onClick={() => setConfirmClear(true)}><Trash2 size={16} /> Clear all reports</Button>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-white"><Info size={16} /> How RoadGuard prevents accidents</h3>
        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <li>• A citizen spots a hazard and reports it in seconds — with a pin, photo-free description and risk level.</li>
          <li>• Travellers switch on Travel Mode to see the nearest high-risk hazards before they reach them.</li>
          <li>• Locals verify reports ("Still there") and mark them resolved when the authorities fix them.</li>
          <li>• A 20-second pre-ride checklist and tap-to-call emergency numbers act before an accident happens.</li>
        </ul>
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400"><PhoneCall size={13} /> In an emergency, always call your local emergency number first.</p>
      </Card>

      <ConfirmDialog open={confirmClear} onClose={() => setConfirmClear(false)} onConfirm={clearData} confirmLabel="Clear reports"
        title="Clear all hazard reports?" message="Every report on this device will be permanently removed. Your profile and emergency contacts are kept." />
    </div>
  )
}
