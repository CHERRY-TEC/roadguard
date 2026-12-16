/** Haversine formula: great-circle distance between two lat/lng points, in km. */
const EARTH_RADIUS_KM = 6371

export function haversineKm(a, b) {
  if (![a?.lat, a?.lon, b?.lat, b?.lon].every(Number.isFinite)) return null
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const t = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(t))
}

export function formatDistance(km) {
  if (km === null || km === undefined) return 'Location unknown'
  if (km < 1) return `${Math.max(1, Math.round(km * 1000))} m away`
  return `${km.toFixed(1)} km away`
}
