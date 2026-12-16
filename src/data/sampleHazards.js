// Realistic seed data: a citizen-facing hazard map around a city centre.
// x/y are coordinates on the stylised 900×600 SVG map; lat/lon power "nearby" distances.
export const SAMPLE_HAZARDS = [
  {
    id: 'h-1', type: 'pothole', severity: 'critical', status: 'open',
    title: 'Deep pothole near the flyover', location: 'MG Road, near Trinity Circle', landmark: 'Opposite the metro pillar 42',
    description: 'A wide, deep pothole in the right lane after the flyover. Two-wheelers are swerving into oncoming traffic to avoid it.',
    x: 410, y: 240, lat: 12.9750, lon: 77.6100, reports: 14, confirmations: 9, reportedBy: 'Anonymous',
    createdAt: '2026-11-29T08:10:00.000Z', updatedAt: '2026-12-05T15:20:00.000Z',
  },
  {
    id: 'h-2', type: 'signal', severity: 'high', status: 'verified',
    title: 'Traffic signal not working', location: 'Richmond Road × Residency Road', landmark: 'Main junction',
    description: 'All three signal heads are dark during peak hours. Traffic is entering the junction from all sides at once.',
    x: 300, y: 330, lat: 12.9680, lon: 77.6020, reports: 8, confirmations: 6, reportedBy: 'Riya M.',
    createdAt: '2026-12-01T09:30:00.000Z', updatedAt: '2026-12-04T10:00:00.000Z',
  },
  {
    id: 'h-3', type: 'flood', severity: 'high', status: 'open',
    title: 'Waterlogging after light rain', location: 'Hosur Road underpass', landmark: 'Under the railway bridge',
    description: 'Drain is blocked and water rises to knee level even after short showers. Cars stall in the middle of the underpass.',
    x: 640, y: 420, lat: 12.9590, lon: 77.6250, reports: 11, confirmations: 7, reportedBy: 'Anonymous',
    createdAt: '2026-11-26T16:45:00.000Z', updatedAt: '2026-12-05T07:30:00.000Z',
  },
  {
    id: 'h-4', type: 'turn', severity: 'high', status: 'open',
    title: 'Blind curve with no warning sign', location: 'Hill View Road, 2 km mark', landmark: 'Near the old water tank',
    description: 'A sharp blind curve at the crest of the hill. No caution board or mirror is installed; vehicles often cross the centre line.',
    x: 175, y: 165, lat: 12.9890, lon: 77.5850, reports: 6, confirmations: 4, reportedBy: 'Karthik S.',
    createdAt: '2026-12-02T06:20:00.000Z', updatedAt: '2026-12-04T18:00:00.000Z',
  },
  {
    id: 'h-5', type: 'debris', severity: 'medium', status: 'verified',
    title: 'Broken concrete slabs on the road', location: 'Outer Ring Road, south bound', landmark: 'After the bus stop',
    description: 'Loose concrete pieces scattered across the shoulder and one lane. Especially dangerous for cyclists at night.',
    x: 770, y: 300, lat: 12.9450, lon: 77.6410, reports: 5, confirmations: 3, reportedBy: 'Anonymous',
    createdAt: '2026-11-30T11:00:00.000Z', updatedAt: '2026-12-03T09:00:00.000Z',
  },
  {
    id: 'h-6', type: 'signage', severity: 'medium', status: 'open',
    title: 'Stop sign knocked down', location: 'School Street × 5th Cross', landmark: 'Primary school gate',
    description: 'The stop sign is bent and unreadable. Children cross this junction between 7:30 and 8:30 AM.',
    x: 520, y: 140, lat: 12.9820, lon: 77.6180, reports: 4, confirmations: 2, reportedBy: 'Ananya P.',
    createdAt: '2026-12-03T14:15:00.000Z', updatedAt: '2026-12-05T08:00:00.000Z',
  },
  {
    id: 'h-7', type: 'animal', severity: 'medium', status: 'open',
    title: 'Stray cattle on the highway', location: 'Airport Road, 8 km', landmark: 'Near the toll plaza approach',
    description: 'A small herd frequently sits on the road at dusk. Drivers brake suddenly with no warning.',
    x: 830, y: 180, lat: 12.9200, lon: 77.6600, reports: 7, confirmations: 5, reportedBy: 'Anonymous',
    createdAt: '2026-11-28T17:40:00.000Z', updatedAt: '2026-12-02T19:10:00.000Z',
  },
  {
    id: 'h-8', type: 'roadwork', severity: 'low', status: 'resolved',
    title: 'Road excavation with no barricade', location: 'Commercial Street', landmark: 'Outside the post office',
    description: 'Utility trench had no barricade or reflector at night. The contractor has now fenced the area and added lamps.',
    x: 235, y: 460, lat: 12.9740, lon: 77.6060, reports: 3, confirmations: 3, reportedBy: 'Suresh K.',
    createdAt: '2026-11-20T10:00:00.000Z', updatedAt: '2026-12-01T12:00:00.000Z',
  },
  {
    id: 'h-9', type: 'pothole', severity: 'medium', status: 'open',
    title: 'Cluster of small potholes', location: 'Old Airport Road', landmark: 'Before the signal',
    description: 'A series of small potholes across the left lane. Cyclists are forced into moving traffic.',
    x: 700, y: 520, lat: 12.9500, lon: 77.6350, reports: 6, confirmations: 3, reportedBy: 'Anonymous',
    createdAt: '2026-12-04T07:25:00.000Z', updatedAt: '2026-12-05T09:00:00.000Z',
  },
  {
    id: 'h-10', type: 'signal', severity: 'critical', status: 'open',
    title: 'Pedestrian crossing flasher dead', location: 'Court Road × Tank Road', landmark: 'Outside the district court',
    description: 'The pedestrian blurbing beacon is dead. Elderly pedestrians are crossing during fast-moving traffic.',
    x: 480, y: 370, lat: 12.9690, lon: 77.6150, reports: 12, confirmations: 8, reportedBy: 'Meera N.',
    createdAt: '2026-11-25T13:05:00.000Z', updatedAt: '2026-12-05T11:45:00.000Z',
  },
]

export const DEFAULT_PROFILE = {
  name: 'A citizen',
  emergencyContacts: ['112 — National emergency', '108 — Ambulance'],
  checklistDate: '',
  checklist: {},
}
