import { applyCors, checkAppKey, rateLimited, chatAllowed, botToken, buildAlertText, telegramApi } from './_telegram.js'

export default async function handler(req, res) {
  applyCors(req, res)
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!checkAppKey(req, res)) return

  if (!botToken()) return res.status(503).json({ error: 'Telegram bot is not configured on the server yet.' })
  const { chatId } = req.body || {}
  if (!chatId || !/^-?\d{6,15}$/.test(String(chatId))) return res.status(400).json({ error: 'A valid numeric chatId is required.' })
  if (!chatAllowed(chatId)) return res.status(403).json({ error: 'This chat is not registered for alerts.' })
  if (await rateLimited(req, res, String(chatId))) return

  const text = buildAlertText(req.body)
  try {
    const data = await telegramApi('sendMessage', { chat_id: String(chatId), text })
    return res.status(200).json({ ok: true, messageId: data.result?.message_id })
  } catch (error) {
    return res.status(error.status >= 400 && error.status < 500 ? 400 : 502).json({ error: error.message })
  }
}
