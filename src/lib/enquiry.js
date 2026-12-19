// Enquiry form submission.
//
// The client asked for the UI first, so for now this only validates and resolves
// locally: nothing leaves the browser. When the Django/DRF backend is ready:
//   1. set VITE_API_URL in .env (e.g. https://api.example.com)
//   2. set VITE_USE_API=true (the same switch as the portals, see data/api.js)
// It will POST JSON to `${VITE_API_URL}/api/enquiries/` with the fields
// { product, quantity, destination, contact, language }.

const USE_API = import.meta.env.VITE_USE_API === 'true'
const API_URL = import.meta.env.VITE_API_URL || ''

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
