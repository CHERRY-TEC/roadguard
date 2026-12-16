/**
 * Single localStorage gateway for the whole app.
 * Every read/write is wrapped so private browsing, quota limits or corrupted
 * JSON can never crash the app. All other modules should use these helpers.
 */

export function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return { value: fallback, error: null }
    return { value: JSON.parse(raw), error: null }
  } catch {
    return { value: fallback, error: 'corrupted' }
  }
}

export function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
