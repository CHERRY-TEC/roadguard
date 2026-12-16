import { SEVERITY_META, STATUS_META, HAZARD_TYPES } from './format.js'

function download(content, filename, type) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = filename
  document.body.appendChild(link); link.click(); link.remove()
  URL.revokeObjectURL(url)
}

export function exportJSON(hazards, profile) {
  download(JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), profile, hazards }, null, 2), 'roadguard-report.json', 'application/json')
}

export function exportCSV(hazards) {
  const headers = ['type', 'severity', 'status', 'title', 'location', 'landmark', 'description', 'lat', 'lon', 'reports', 'confirmations']
  const cell = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  const rows = hazards.map((h) => headers.map((key) => cell(h[key])).join(','))
  download([headers.join(','), ...rows].join('\n'), 'roadguard-hazards.csv', 'text/csv;charset=utf-8')
}

/** Accepts this app's JSON export or a CSV with the exported column names. */
export function parseImport(text, isCSV) {
  if (!isCSV) {
    const parsed = JSON.parse(text)
    const list = Array.isArray(parsed) ? parsed : parsed.hazards
    if (!Array.isArray(list)) throw new Error('JSON must contain a hazards array.')
    return {
      hazards: list.map((h, i) => ({
        ...h,
        id: h.id || `import-${Date.now()}-${i}`,
        type: HAZARD_TYPES.some((t) => t.id === h.type) ? h.type : 'pothole',
        severity: SEVERITY_META[h.severity] ? h.severity : 'medium',
        status: STATUS_META[h.status] ? h.status : 'open',
        lat: Number(h.lat) || 12.9716, lon: Number(h.lon) || 77.5946,
        x: Number(h.x) || 450, y: Number(h.y) || 300,
        reports: Number(h.reports) || 1, confirmations: Number(h.confirmations) || 0,
      })),
      profile: parsed.profile || null,
    }
  }
  const lines = text.split(/\r?\n/).filter(Boolean)
  if (lines.length < 2) throw new Error('CSV file has no hazard rows.')
  const headers = lines[0].split(',').map((h) => h.trim())
  const hazards = lines.slice(1).map((line, i) => {
    const values = line.match(/("([^"]|"")*"|[^,]*)/g)?.map((v) => v.replace(/^"|"$/g, '').replace(/""/g, '"')) || []
    const row = Object.fromEntries(headers.map((h, j) => [h, (values[j] || '').trim()]))
    return {
      id: `import-${Date.now()}-${i}`,
      type: HAZARD_TYPES.some((t) => t.id === row.type) ? row.type : 'pothole',
      severity: SEVERITY_META[row.severity] ? row.severity : 'medium',
      status: STATUS_META[row.status] ? row.status : 'open',
      title: row.title || 'Imported hazard', location: row.location || 'Location not given',
      landmark: row.landmark || '', description: row.description || '',
      lat: Number(row.lat) || 12.9716, lon: Number(row.lon) || 77.5946,
      x: 450, y: 300, reports: Number(row.reports) || 1, confirmations: Number(row.confirmations) || 0,
      reportedBy: 'Imported', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }
  })
  return { hazards, profile: null }
}
