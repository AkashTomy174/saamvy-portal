// Enquiry form submission.
//
// With VITE_USE_API=true (the same switch as the portals, see data/api.js) it POSTs to
// `${VITE_API_URL}/api/enquiries/`. In the demo nothing leaves the browser.

const USE_API = import.meta.env.VITE_USE_API === 'true'
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function submitEnquiry(data) {
  if (!USE_API) {
    await new Promise((r) => setTimeout(r, 700))
    return { ok: true, local: true }
  }
  const res = await fetch(`${API_URL}/api/enquiries/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error(`Enquiry failed: ${res.status}`)
  return res.json()
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateEnquiry(v) {
  const e = {}
  for (const k of ['product', 'quantity', 'destination', 'contact']) {
    if (!String(v[k] || '').trim()) e[k] = 'required'
  }
  if (!e.contact) {
    const c = v.contact.trim()
    const digits = c.replace(/\D/g, '')
    const looksPhone = /^[+\d\s()-]+$/.test(c) && digits.length >= 8 && digits.length <= 15
    if (!EMAIL.test(c) && !looksPhone) e.contact = 'contact'
  }
  return e
}
