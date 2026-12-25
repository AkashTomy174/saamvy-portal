// Saamvy International logo, rebuilt as text from the brand book (page 04, "Logo versions").
// Wordmark: Playfair Display Black. Name extension: Montserrat SemiBold, wide tracking.
// variant: primary (ocean gradient or deep ocean), light (white or pale backgrounds),
//          white (one colour: photographs, stamps, single-colour print).
// The header switches from white (over the hero photo) to primary once it gets its dark bar.
export function BrandMark({ variant = 'primary', size = 'md', className = '' }) {
  return (
    <span className={`brand brand--${variant} brand--${size} ${className}`}>
      <span className="brand__name">SAAMVY</span>
      <span className="brand__rule" aria-hidden="true" />
      <span className="brand__ext">International</span>
    </span>
  )
}
