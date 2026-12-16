// Kept as a compatibility shim so existing imports keep working.
export { haversineKm as distanceKm, formatDistance } from './haversine.js'

export const CITY_CENTER = { lat: 12.9716, lon: 77.5946, label: 'City centre' }

export const SAMPLE_AREAS = [
  { label: 'City centre', lat: 12.9716, lon: 77.5946 },
  { label: 'MG Road', lat: 12.9750, lon: 77.6100 },
  { label: 'Richmond Road', lat: 12.9680, lon: 77.6020 },
  { label: 'Hosur Road underpass', lat: 12.9590, lon: 77.6250 },
  { label: 'Airport Road', lat: 12.9200, lon: 77.6600 },
]
