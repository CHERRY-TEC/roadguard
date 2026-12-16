const TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim()
const APP_KEY = (process.env.ROADGUARD_APP_KEY || 'roadguard-web').trim()

// Optional persistent rate limit (Vercel KV / Upstash REST). If absent, the
// in-memory map below is a best-effort fallback that resets per instance.
const KV_URL = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/$/, '')
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ''

// Only these chats may receive alerts. Set to a comma-separated list of the
// chat IDs you actually onboarded; empty disables the allowlist.
const ALLOWED_CHATS = new Set((process.env.ROADGUARD_CHAT_IDS || '').split(',').map((s) => s.trim()).filter(Boolean))

const DEFAULT_ORIGINS = [
  'https://roadguard-mauve-kappa.vercel.app',
  'http://localhost:5177',
  'http://localhost:5173',
  'http://127.0.0.1:5177',
]
const ALLOWED_ORIGINS = new Set([
  ...DEFAULT_ORIGINS,
  ...(process.env.ROADGUARD_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
])

const hits = new Map()
const WINDOW = 60 * 60 * 1000 // 1 hour
const LIMIT = 3

export function applyCors(req, res) {
  const origin = req.headers.origin || ''
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-RoadGuard-Key')
}

/** The app key is spam control, not authentication. */
export function checkAppKey(req, res) {
  if (req.headers['x-roadguard-key'] !== APP_KEY) {
    res.status(401).json({ error: 'Unauthorized.' })
    return false
  }
  return true
}

async function kvCount(key) {
  if (!KV_URL || !KV_TOKEN) return null
  try {
    const headers = { Authorization: `Bearer ${KV_TOKEN}` }
    const inc = await fetch(`${KV_URL}/incr/${encodeURIComponent(key)}`, { headers })
    const data = await inc.json()
    const count = Number(data.result)
    if (!Number.isFinite(count)) return null
    if (count === 1) {
      await fetch(`${KV_URL}/expire/${encodeURIComponent(key)}/${WINDOW / 1000}`, { headers })
    }
    return count
  } catch { return null }
}

function memoryCount(key) {
  const now = Date.now()
  const entry = hits.get(key) || { count: 0, reset: now + WINDOW }
  if (now > entry.reset) { entry.count = 0; entry.reset = now + WINDOW }
  entry.count += 1
  hits.set(key, entry)
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k)
  return entry.count
}

export async function rateLimited(req, res, chatId) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown'
  for (const key of [`rg:ip:${ip}`, `rg:chat:${chatId}`]) {
    const count = (await kvCount(key)) ?? memoryCount(key)
    if (count > LIMIT) {
      res.status(429).json({ error: 'Alert limit reached. Try again later.' })
      return true
    }
  }
  return false
}

export function chatAllowed(chatId) {
  return ALLOWED_CHATS.size === 0 || ALLOWED_CHATS.has(String(chatId))
}

export function botToken() {
  return TOKEN
}

/** The server owns the wording — clients cannot inject arbitrary text. */
export function buildAlertText(body = {}) {
  const rawName = String(body.name ?? '').trim()
  const name = /^[A-Za-z0-9 ]{1,60}$/.test(rawName) ? rawName : 'A citizen'
  const head = `Possible accident detected for ${name}. `
  if (body.demo) return `${head}DEMO TEST — coordinates are simulated, not a real location.`
  if (body.unavailable || body.lat == null || body.lon == null) return `${head}Location unavailable at the time of the alert.`
  const lat = Number(body.lat)
  const lon = Number(body.lon)
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return `${head}Location unavailable at the time of the alert.`
  }
  const link = `https://maps.google.com/?q=${lat},${lon}`
  const mins = Math.max(0, Math.min(1440, Number(body.minutesAgo) || 0))
  const text = mins > 2
    ? `${head}Last known location (${mins} min ago, not live): ${link}`
    : `${head}Location: ${link}`
  return text.slice(0, 800)
}

export async function telegramApi(method, payload) {
  if (!TOKEN) throw Object.assign(new Error('Bot token is not configured on the server.'), { status: 503 })
  const response = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  let data = {}
  try { data = await response.json() } catch { /* non-JSON reply */ }
  if (!response.ok) {
    const err = new Error(data.description || `Telegram returned ${response.status}.`)
    err.status = response.status
    throw err
  }
  return data
}
