import { useLang } from '../i18n/lang.jsx'

// Extra pieces that only show in one design (see designs.css). Hidden everywhere else,
// so screen readers skip them too.
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }

// Kerala craft: a vallam (country boat) with a single oarsman, drawn as line art.
export function CraftBoat({ className = '' }) {
  return (
    <svg className={`deco deco--craft ${className}`} viewBox="0 0 320 140" aria-hidden="true" {...stroke}>
      <path d="M12 92c40 18 100 26 148 26s108-8 148-26" />
      <path d="M12 92c-2-8 2-14 10-16M308 92c2-8-2-14-10-16" />
      <path d="M26 96c36 10 86 15 134 15s98-5 134-15" />
      <path d="M150 88V48M150 48l-8 10M150 48l8 10" />
      <circle cx="150" cy="38" r="7" />
      <path d="M150 62l34 52M186 116l10 8" />
      <path d="M4 128c20-6 40 6 60 0s40-6 60 0 40 6 60 0 40-6 60 0 40 6 60 0" />
    </svg>
  )
}

// Kerala craft: a Chinese fishing net frame, the Kochi landmark, as line art.
export function CraftNet({ className = '' }) {
  return (
    <svg className={`deco deco--craft ${className}`} viewBox="0 0 260 200" aria-hidden="true" {...stroke}>
      <path d="M20 180L130 40L240 180" />
      <path d="M130 40v130" />
      <path d="M60 130c22 30 118 30 140 0" />
      <path d="M60 130l140 0M80 152l100 0M100 130l-12 30M160 130l12 30M130 130v34" />
      <path d="M130 40L30 16M30 16l-14 20" />
      <path d="M4 190c22-6 44 6 66 0s44-6 66 0 44 6 66 0 44-6 58 0" />
    </svg>
  )
}

// Kerala craft: one Malayalam word as large decorative lettering.
export function CraftWord({ word, className = '' }) {
  return <span className={`deco deco--craft deco-ml ${className}`} aria-hidden="true" lang="ml">{word}</span>
}

// Live cold chain: the five process steps as a shipment tracker in the hero.
export function ColdTracker() {
  const { t } = useLang()
  return (
    <div className="deco deco--cold tracker">
      <p className="tracker__head">{t.process.title}</p>
      <ol className="tracker__steps">
        {t.process.steps.map((s, i) => (
          <li key={i} className="tracker__step">
            <span className="tracker__dot" aria-hidden="true" />
            <span className="tracker__name">{s.t}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
