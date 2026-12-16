import { useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { CITY_CENTER } from '../utils/geo.js'

const CrashDetection = registerPlugin('CrashDetection')

/**
 * Requests browser location on demand. In Demo Mode it never asks for GPS —
 * it returns the fixed city centre so Travel Mode works offline.
 */
export default function useGeolocation(demoMode = false) {
  const [point, setPoint] = useState(CITY_CENTER)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const request = async () => {
    if (demoMode) return
    setError('')
    setLoading(true)

    // On Android app, explicitly request runtime GPS/location permission first.
    if (Capacitor.isNativePlatform()) {
      try {
        const perm = await CrashDetection.requestLocation()
        if (!perm?.granted) {
          setError('Location permission was denied. Allow GPS/location for RoadGuard in Android Settings, then try again.')
          setLoading(false)
          return
        }
      } catch {
        // Fall through to browser geolocation attempt.
      }
    }

    if (!navigator.geolocation) {
      setError('Location is not available on this device. Choose a demo or manual location below.')
      setLoading(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPoint({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your location' })
        setError('')
        setLoading(false)
      },
      (err) => {
        setError(err?.code === 1
          ? 'Location permission was denied. Allow GPS/location for RoadGuard and try again.'
          : 'Could not get your location. Turn on GPS, then try again (or use Demo Mode/manual pick).')
        setLoading(false)
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    )
  }

  const pickManual = (next) => {
    setPoint({ ...next, label: next.label || 'Picked location' })
    setError('')
  }

  return { point: demoMode ? CITY_CENTER : point, error: demoMode ? '' : error, loading, request, pickManual }
}
