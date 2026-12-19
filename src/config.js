// Company contact details. The client has not supplied these yet, so the site shows
// the [COMPANY NUMBER] and [COMPANY EMAIL] placeholders from the design.
// Fill these in and the WhatsApp, Call and email links start working everywhere.
export const COMPANY = {
  phone: '',        // e.g. '+91 98xxxxxxxx' (shown on the page and used for tel: links)
  whatsapp: '',     // digits only with country code, e.g. '9198xxxxxxxx' (used for wa.me links)
  email: '',        // e.g. 'sales@example.com'
  phonePlaceholder: '[COMPANY NUMBER]',
  emailPlaceholder: '[COMPANY EMAIL]',
}

export const telHref = () => (COMPANY.phone ? `tel:${COMPANY.phone.replace(/[^+\d]/g, '')}` : null)
export const waHref = (text = '') =>
  COMPANY.whatsapp ? `https://wa.me/${COMPANY.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}` : null
export const mailHref = () => (COMPANY.email ? `mailto:${COMPANY.email}` : null)
