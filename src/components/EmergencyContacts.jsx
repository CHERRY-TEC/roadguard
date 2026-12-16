import { useState } from 'react'
import { UserRound, Send, Plus, Trash2, PhoneCall, ShieldAlert, ExternalLink, AlertTriangle } from 'lucide-react'
import Button from './Button.jsx'
import Field from './Field.jsx'
import EmptyState from './EmptyState.jsx'
import { Capacitor, registerPlugin } from '@capacitor/core'

const CrashDetection = registerPlugin('CrashDetection')

const MAX = 3

export function validateContacts(draft) {
  // An empty list is valid — it means "no contacts saved" (SOS shows its empty state).
  if (draft.length > MAX) return { form: 'You can save up to 3 contacts.' }
  const errors = {}
  draft.forEach((c, i) => {
    if (!c.name?.trim()) errors[`name-${i}`] = 'Enter a name.'
    const chat = (c.telegramChatId || '').trim()
    if (!chat) errors[`chat-${i}`] = 'Enter a Telegram chat ID.'
    else if (!/^-?\d{6,15}$/.test(chat)) errors[`chat-${i}`] = 'Use the numeric chat ID (6–15 digits, may start with -).'
    const phone = (c.phone || '').replace(/\D/g, '')
    if (phone && (phone.length < 7 || phone.length > 15)) errors[`phone-${i}`] = 'Use 7–15 digits, or leave blank.'
  })
  const seen = new Set()
  draft.forEach((c, i) => {
    const chat = (c.telegramChatId || '').trim()
    if (chat && seen.has(chat)) errors[`chat-${i}`] = 'This chat ID is already added.'
    seen.add(chat)
  })
  return errors
}

export default function EmergencyContacts({ contacts, onSave }) {
  const [draft, setDraft] = useState(contacts)
  const [attempted, setAttempted] = useState(false)
  const errors = validateContacts(draft)

  const setContact = (i, key) => (e) => setDraft((list) => list.map((c, j) => j === i ? { ...c, [key]: e.target.value } : c))
  const add = () => setDraft((list) => [...list, { id: `c-${Date.now()}`, name: '', telegramChatId: '', phone: '' }])
  const remove = (i) => setDraft((list) => list.filter((_, j) => j !== i))
  const show = (key) => (attempted ? errors[key] : null)

  const save = async () => {
    setAttempted(true)
    if (Object.keys(errors).length) return
    const next = draft.map((c) => ({
      id: c.id || `c-${Date.now()}`,
      name: c.name.trim(),
      telegramChatId: c.telegramChatId.trim(),
      phone: c.phone.replace(/\D/g, ''),
    }))
    onSave(next)

    // Ask for SMS permission while the user is here, not during an emergency.
    if (Capacitor.isNativePlatform() && next.some((c) => c.phone)) {
      try { await CrashDetection.requestSmsPermission() } catch { /* fallback remains */ }
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-white"><Send size={16} className="text-brand-600" /> Telegram emergency contact</h3>
        <span className="text-xs font-semibold text-slate-400">{draft.length}/{MAX}</span>
      </div>
      <p className="mt-1 text-xs text-slate-500">RoadGuard sends the SOS message to these Telegram chats automatically. Add a phone number as a manual fallback.</p>

      <div className="mt-3 rounded-xl bg-sky-50 p-3 text-[11px] leading-relaxed text-sky-800 dark:bg-sky-500/10 dark:text-sky-300">
        <p className="font-bold">How to set this up</p>
        <ol className="mt-1 list-decimal space-y-1 pl-4">
          <li>Open Telegram, message <strong>@BotFather</strong>, send <code>/newbot</code> and give the token to the app admin, who stores it on the server as <code>TELEGRAM_BOT_TOKEN</code> (never in the app).</li>
          <li>Ask your contact to open a chat with your bot and send <code>/start</code>.</li>
          <li>Get their numeric chat ID from <a href="https://t.me/userinfobot" target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-bold underline">@userinfobot <ExternalLink size={10} /></a> (or read the <code>chat.id</code> in <code>https://api.telegram.org/bot&lt;TOKEN&gt;/getUpdates</code>) and paste it below.</li>
        </ol>
      </div>

      {draft.length === 0 ? (
        <div className="mt-3">
          <EmptyState icon={ShieldAlert} title="No Telegram contact yet" description="Add up to 3 contacts who should receive the automatic SOS alert." />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {draft.map((c, i) => (
            <div key={c.id} className="grid gap-2 sm:grid-cols-3">
              <Field label="Name" htmlFor={`contact-name-${i}`} error={show(`name-${i}`)} required>
                <input id={`contact-name-${i}`} className="input-base" value={c.name} onChange={setContact(i, 'name')} placeholder="e.g. Mom" />
              </Field>
              <Field label="Telegram chat ID" htmlFor={`contact-chat-${i}`} error={show(`chat-${i}`)} required>
                <input id={`contact-chat-${i}`} className="input-base" value={c.telegramChatId} onChange={setContact(i, 'telegramChatId')} inputMode="numeric" placeholder="123456789" />
              </Field>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Field label="Phone (fallback)" htmlFor={`contact-phone-${i}`} error={show(`phone-${i}`)} hint="Optional — used for SMS/WhatsApp">
                    <input id={`contact-phone-${i}`} className="input-base" value={c.phone} onChange={setContact(i, 'phone')} inputMode="tel" placeholder="+91 98765 43210" />
                  </Field>
                </div>
                <button onClick={() => remove(i)} className="mb-0.5 rounded-xl border border-slate-200 p-3 text-rose-500 hover:bg-rose-50 dark:border-slate-700" aria-label={`Remove ${c.name || `contact ${i + 1}`}`}><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {show('form') && <p className="mt-3 text-xs font-semibold text-rose-600" role="alert">{show('form')}</p>}
      <p className="mt-3 flex items-start gap-2 text-[11px] text-amber-700 dark:text-amber-300">
        <AlertTriangle size={14} className="mt-0.5 shrink-0" /> Each contact must press <strong>/start</strong> on the bot first, or Telegram will silently refuse their alert.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={add} disabled={draft.length >= MAX}><Plus size={14} /> Add contact</Button>
        <Button size="sm" onClick={save}><PhoneCall size={14} /> Save contacts</Button>
      </div>
    </section>
  )
}
