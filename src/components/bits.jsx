export function Ornament({ center }) {
  return (
    <div className={`ornament${center ? ' ornament--center' : ''}`} aria-hidden="true">
      <span /><i /><span />
    </div>
  )
}

export function SectionHead({ title, intro, children }) {
  return (
    <div className="shead">
      <h2 className="shead__title">{title}</h2>
      <Ornament />
      {intro && <p className="shead__intro">{intro}</p>}
      {children}
    </div>
  )
}

export const Diamond = () => <span className="diamond" aria-hidden="true" />

export function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5.1 5.24-1.37A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.1.82.83-3.03-.2-.31a8.2 8.2 0 1 1 6.95 3.85Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.16.25-.63.8-.78.97-.14.16-.29.18-.53.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.72-1.33.08-.16.04-.3-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.3 2.74 2.74 0 0 0-.86 2.04 4.76 4.76 0 0 0 1 2.53 10.9 10.9 0 0 0 4.18 3.69c1.55.67 2.16.73 2.94.61.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  )
}

export function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 1.1 4.2 2 2 0 0 1 3.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L7.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7a2 2 0 0 1 1.7 2.03Z" />
    </svg>
  )
}


// Line icons: one 24px grid, 1.8 stroke, round caps.
const line = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
export const CheckIcon = ({ size = 24 }) => <svg {...line} width={size} height={size}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
export const ArrowLeftIcon = ({ size = 16 }) => <svg {...line} width={size} height={size}><path d="M19 12H5m6-6-6 6 6 6" /></svg>
export const ArrowRightIcon = ({ size = 16 }) => <svg {...line} width={size} height={size}><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
export const TrendIcon = ({ up, size = 14 }) => <svg {...line} width={size} height={size}><path d={up ? 'M12 19V5m-6 6 6-6 6 6' : 'M12 5v14m-6-6 6 6 6-6'} /></svg>
