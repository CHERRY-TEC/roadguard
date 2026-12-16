import { useCallback, useEffect, useState } from 'react'

/**
 * Full-screen branded intro that plays once when the app boots.
 * It never blocks the UI for long and can be skipped with a tap.
 */
export default function IntroAnimation({ onDone }) {
  const [leaving, setLeaving] = useState(false)
  const finish = useCallback(() => {
    setLeaving(true)
    window.setTimeout(() => onDone?.(), 520)
  }, [onDone])

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    const hold = reduced ? 700 : 2150
    const leave = window.setTimeout(() => setLeaving(true), hold)
    const done = window.setTimeout(() => onDone?.(), hold + 520)
    return () => { window.clearTimeout(leave); window.clearTimeout(done) }
  }, [onDone])

  return (
    <div
      className={`intro-overlay${leaving ? ' is-leaving' : ''}`}
      onClick={finish}
      role="button"
      tabIndex={0}
      aria-label="Skip introduction"
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') finish() }}
    >
      <div className="intro-glow intro-glow-a" />
      <div className="intro-glow intro-glow-b" />
      <div className="intro-grid" />

      <div className="intro-content">
        <div className="intro-mark">
          <svg viewBox="0 0 240 270" aria-hidden="true">
            <defs>
              <linearGradient id="introShield" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.05" />
              </linearGradient>
              <filter id="introShadow" x="-30%" y="-30%" width="160%" height="170%">
                <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#022c22" floodOpacity="0.45" />
              </filter>
            </defs>

            <g filter="url(#introShadow)">
              <path className="intro-shield-fill" d="M120 26 L198 57 L198 137 C198 196 162 230 120 250 C78 230 42 196 42 137 L42 57 Z" fill="url(#introShield)" />
              <path className="intro-shield-line" d="M120 26 L198 57 L198 137 C198 196 162 230 120 250 C78 230 42 196 42 137 L42 57 Z" />
            </g>

            <path className="intro-road" d="M86 216 C94 186 112 170 126 146 C140 122 136 96 112 76" />
            <path className="intro-road-dash" d="M86 216 C94 186 112 170 126 146 C140 122 136 96 112 76" />

            <g className="intro-pin">
              <path d="M148 92 C168 92 184 107 184 126 C184 148 160 170 148 184 C136 170 112 148 112 126 C112 107 128 92 148 92 Z" fill="#f59e0b" />
              <circle cx="148" cy="126" r="15" fill="#fff7ed" />
              <path d="M148 116 L148 132" stroke="#b45309" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="148" cy="139" r="2.8" fill="#b45309" />
            </g>

            <path className="intro-check" d="M76 150 L98 172 L136 126" />
          </svg>
        </div>

        <h1 className="intro-title">RoadGuard</h1>
        <p className="intro-tagline">Stay alert. Arrive safe.</p>

        <div className="intro-progress"><span /></div>
        <p className="intro-status">Preparing your safer journey…</p>
      </div>

      <span className="intro-skip">Tap to skip</span>
    </div>
  )
}
