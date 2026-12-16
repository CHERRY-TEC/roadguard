/**
 * Telegram alerts go through our backend so the bot token is never present in
 * the client bundle or APK. The server builds the message itself; clients only
 * send structured facts (name + coordinates), never arbitrary text.
 */
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const QUEUE_KEY = 'roadguard:sos-queue:v1'
const APP_KEY = 'roadguard-web' // public app identifier; real protection is rate limiting

function url(path) {
  return API_BASE ? `${API_BASE}${path}` : path
}

async function post(path, body, timeoutMs = 10000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-RoadGuard-Key': APP_KEY },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    let data = {}
    try { data = await response.json() } catch { /* non-JSON response */ }
    if (!response.ok) throw new Error(data.error || `Server returned ${response.status}.`)
    return data
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('No internet — alert will retry when you are back online.')
    throw error
  } finally {
    clearTimeout(timer)
  }
}

function readQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list : []
  } catch { return [] }
}

function writeQueue(list) {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(list.slice(0, 20))) } catch { /* storage unavailable */ }
}

export async function sendTelegramAlert({ chatId, point, name }) {
  if (!chatId) throw new Error('No Telegram chat ID is saved.')
  const body = {
    chatId,
    name: name || 'A citizen',
    demo: !!point?.demo,
    unavailable: !!point?.unavailable,
    lat: point?.lat,
    lon: point?.lon,
    minutesAgo: point?.stale && point?.at ? Math.max(0, Math.round((Date.now() - point.at) / 60000)) : 0,
  }
  try {
    return await post('/api/telegram', body)
  } catch (error) {
    const queue = readQueue()
    queue.push({ ...body, at: Date.now() })
    writeQueue(queue)
    throw new Error(`${error.message} Saved for retry.`)
  }
}

export async function flushSOSQueue() {
  const queue = readQueue()
  if (!queue.length) return { sent: 0, failed: 0 }
  const remaining = []
  let sent = 0
  for (const item of queue) {
    try {
      const { chatId, at, ...payload } = item
      await post('/api/telegram', { ...payload, chatId, minutesAgo: at ? Math.max(0, Math.round((Date.now() - at) / 60000)) : 0 })
      sent += 1
    } catch { remaining.push(item) }
  }
  writeQueue(remaining)
  return { sent, failed: remaining.length }
}

export function watchOnlineRetry(onResult) {
  if (typeof window === 'undefined') return () => {}
  const handler = () => {
    if (!navigator.onLine) return
    flushSOSQueue().then((r) => { if (r.sent) onResult?.(r) })
  }
  window.addEventListener('online', handler)
  handler()
  return () => window.removeEventListener('online', handler)
}

export function isTelegramConfigured() { return true }
export function maskToken() { return 'server-side' }
