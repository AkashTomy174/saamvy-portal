// Company contact details. Leave a value empty and the site shows the
// [COMPANY NUMBER] / [COMPANY EMAIL] placeholder from the design instead.
export const COMPANY = {
  phone: '+91 63697 17520',     // shown on the page and used for tel: links
  whatsapp: '916369717520',     // digits only with country code (used for wa.me links)
  email: 'saamvysales@gmail.com',
  phonePlaceholder: '[COMPANY NUMBER]',
  emailPlaceholder: '[COMPANY EMAIL]',
}

export const telHref = () => (COMPANY.phone ? `tel:${COMPANY.phone.replace(/[^+\d]/g, '')}` : null)
export const waHref = (text = '') =>
  COMPANY.whatsapp ? `https://wa.me/${COMPANY.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}` : null
export const mailHref = () => (COMPANY.email ? `mailto:${COMPANY.email}` : null)
