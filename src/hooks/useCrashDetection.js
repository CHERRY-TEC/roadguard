import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Crash detection using DeviceMotion.
 * A sharp acceleration spike (> threshold m/s²) followed by ~1.5 seconds of
 * near-stillness is treated as a possible crash. iOS requires an explicit
 * permission request, handled by `request()`.
 *
 * Nothing runs unless the user enables it, and unsupported devices are
 * reported through `supported` instead of throwing.
 */
export default function useCrashDetection({ enabled, threshold = 28, onPossibleCrash }) {
  const [supported] = useState(() => typeof window !== 'undefined' && 'DeviceMotionEvent' in window)
  const [permission, setPermission] = useState(() => {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return 'unsupported'
    return typeof window.DeviceMotionEvent.requestPermission === 'function' ? 'default' : 'granted'
  })
  const [acceleration, setAcceleration] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const callbackRef = useRef(onPossibleCrash)
  const lastPaint = useRef(0)
  callbackRef.current = onPossibleCrash

  const request = useCallback(async () => {
    if (!supported) return { ok: false, message: 'Motion sensors are not available on this device.' }
    try {
      if (typeof window.DeviceMotionEvent.requestPermission === 'function') {
        const result = await window.DeviceMotionEvent.requestPermission()
        setPermission(result)
        return { ok: result === 'granted', message: result === 'granted' ? '' : 'Motion permission was denied.' }
      }
      setPermission('granted')
      return { ok: true, message: '' }
    } catch {
      setPermission('denied')
      return { ok: false, message: 'Could not get motion permission.' }
    }
  }, [supported])

  useEffect(() => {
    if (!enabled || !supported || permission !== 'granted') return undefined

    let impactAt = null
    let lowSince = null
    let pending = false

    const handleMotion = (event) => {
      // Prefer linear acceleration (no gravity). Fall back to including-gravity.
      const linear = event.acceleration
      const hasLinear = linear && (linear.x !== null || linear.y !== null || linear.z !== null)
      const a = hasLinear ? linear : (event.accelerationIncludingGravity || event.acceleration)
      if (!a) return
      const total = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2)

      // Gravity-included baseline is ~9.8; linear baseline is ~0.
      const impactLimit = hasLinear ? threshold : Math.max(threshold, 35)
      const settleLimit = hasLinear ? Math.max(3, threshold * 0.2) : 14

      if (Date.now() - lastPaint.current > 400) {
        lastPaint.current = Date.now()
        setAcceleration(Math.round(total))
      }

      if (total > impactLimit && !pending) {
        // A stationary phone dropping on a table is not a road crash. If we
        // have a recent speed fix, require that the user was travelling.
        try {
          const raw = localStorage.getItem('roadguard:last-location')
          const fix = raw ? JSON.parse(raw) : null
          if (fix && Date.now() - fix.at < 2 * 60 * 1000 && Number.isFinite(fix.speed) && fix.speed < 2) return
        } catch { /* no cached speed — allow the trigger */ }
        pending = true
        impactAt = Date.now()
        lowSince = null
        return
      }

      if (pending && total < settleLimit) {
        if (!lowSince) lowSince = Date.now()
        else if (Date.now() - lowSince >= 1500) {
          pending = false
          lowSince = null
          impactAt = null
          callbackRef.current?.()
        }
      } else if (pending) {
        lowSince = null // movement resumed — not a crash
        if (impactAt && Date.now() - impactAt > 10000) {
          pending = false
          impactAt = null
        }
      }
    }

    window.addEventListener('devicemotion', handleMotion)
    setIsListening(true)
    return () => {
      window.removeEventListener('devicemotion', handleMotion)
      setIsListening(false)
    }
  }, [enabled, supported, permission, threshold])

  return { supported, permission, request, acceleration, isListening }
}
