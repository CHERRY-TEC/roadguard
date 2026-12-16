import { useCallback, useEffect, useReducer, useState } from 'react'
import { readJSON, writeJSON } from '../utils/storage.js'

/**
 * Safe localStorage state. Returns [value, setValue, error].
 * A corrupt payload is replaced with the fallback and reported via `error`.
 */
export function useLocalStorage(key, initialValue) {
  const [entry, setEntry] = useState(() => readJSON(key, initialValue))

  useEffect(() => { writeJSON(key, entry.value) }, [key, entry.value])

  const setValue = useCallback((next) => {
    setEntry((prev) => ({ value: typeof next === 'function' ? next(prev.value) : next, error: null }))
  }, [])

  return [entry.value, setValue, entry.error]
}

export function usePersistentReducer(reducer, key, initialState, normalize = (s) => s) {
  const [stored, setStored, error] = useLocalStorage(key, initialState)
  const [state, dispatch] = useReducer(reducer, normalize(stored))

  useEffect(() => { setStored(state) }, [state, setStored])

  return [state, dispatch, error]
}
