// Client for the Django/DRF API in ../../backend. Same functions and result shapes as
// mock.js. The API speaks snake_case; this file converts keys both ways.
// Turn it on in api.js (USE_API) and set VITE_API_URL in .env.

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const TOKENS = 'saamvy-tokens'
export const SIGNED_OUT = 'saamvy-signed-out'

export class ApiError extends Error {
  constructor(code, message, fields = {}) { super(message || code); this.code = code; this.fields = fields }
}

const toCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
const toSnake = (s) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())
function mapKeys(v, f) {
  if (Array.isArray(v)) return v.map((x) => mapKeys(x, f))
  if (v && typeof v === 'object' && !(v instanceof Blob)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [f(k), mapKeys(x, f)]))
  return v
}

const tokens = () => { try { return JSON.parse(localStorage.getItem(TOKENS) || 'null') } catch { return null } }
const setTokens = (t) => { try { t ? localStorage.setItem(TOKENS, JSON.stringify(t)) : localStorage.removeItem(TOKENS) } catch { /* ignore */ } }

async function call(path, { method = 'GET', body, query, form, retry = true } = {}) {
  const url = new URL(API + path, location.href)
  if (query) for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') url.searchParams.set(toSnake(k), v)
  const headers = { Accept: 'application/json' }
  const t = tokens()
  if (t?.access) headers.Authorization = `Bearer ${t.access}`
  let payload
  if (form) payload = form
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(mapKeys(body, toSnake)) }
  const res = await fetch(url, { method, headers, body: payload })
  if (res.status === 401 && retry && t?.refresh) {
    const r = await fetch(`${API}/api/auth/refresh/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh: t.refresh }) })
    if (r.ok) { setTokens({ ...t, access: (await r.json()).access }); return call(path, { method, body, query, form, retry: false }) }
    // Only a refusal ends the sign-in; a server error or a dropped connection does not.
    if (r.status === 401) { setTokens(null); dispatchEvent(new Event(SIGNED_OUT)) }
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // Django answers a bad field as { field: ['why'] }.
    const why = data.detail || Object.values(data).flat().find((x) => typeof x === 'string')
    throw new ApiError(data.code || (res.status === 403 ? 'forbidden' : 'error'), data.code ? data.detail : why, data)
  }
  return mapKeys(data, toCamel)
}

export async function currentUser() { return tokens() ? call('/api/auth/me/').catch(() => null) : null }
export async function login({ email, password }) {
  const data = await call('/api/auth/login/', { method: 'POST', body: { email, password } })
  setTokens({ access: data.access, refresh: data.refresh })
  return data.user
}
export async function logout() { setTokens(null) }
export const requestPasswordReset = (email) => call('/api/auth/password-reset/', { method: 'POST', body: { email } })
export const resetPassword = ({ uid, token, password }) => call('/api/auth/password-reset/confirm/', { method: 'POST', body: { uid, token, password } })

export const requestPartner = (data) => call('/api/partners/request/', { method: 'POST', body: data })
export const requestStatus = (email) => call('/api/partners/request-status/', { query: { email } })

export const listProducts = ({ includeHidden = false } = {}) => call(includeHidden ? '/api/admin/products/' : '/api/products/')
export async function saveProduct(p) {
  // Images go up as multipart; the API stores them in MEDIA_ROOT.
  const form = new FormData()
  for (const [k, v] of Object.entries(p)) {
    if (k === 'id' || k === 'image' || v === undefined || v === null) continue
    form.append(toSnake(k), typeof v === 'boolean' ? (v ? 'true' : 'false') : v)
  }
  let img = p.image
  if (typeof img === 'string' && img.startsWith('data:')) img = await (await fetch(img)).blob()
  if (img instanceof Blob) form.append('image', img, 'product.jpg')
  return call(p.id ? `/api/admin/products/${p.id}/` : '/api/admin/products/', { method: p.id ? 'PATCH' : 'POST', form })
}
export const deleteProduct = (id) => call(`/api/admin/products/${id}/`, { method: 'DELETE' })

export const listPartners = () => call('/api/admin/partners/')
export const approvePartner = (id) => call(`/api/admin/partners/${id}/approve/`, { method: 'POST' })
export const rejectPartner = (id, reason = '') => call(`/api/admin/partners/${id}/reject/`, { method: 'POST', body: { reason } })
export const setPartnerEnabled = (id, enabled) => call(`/api/admin/partners/${id}/${enabled ? 'enable' : 'disable'}/`, { method: 'POST' })
export const setPartnerCommission = (id, pct) => call(`/api/admin/partners/${id}/`, { method: 'PATCH', body: { commissionPct: Number(pct) } })

export const salesReport = (filters) => call('/api/admin/sales/report/', { query: filters })
// The form's "No partner" is an empty string; the API wants null.
const saleBody = (s) => ({ ...s, partnerId: s.partnerId || null })
export const createSale = (s) => call('/api/admin/sales/', { method: 'POST', body: saleBody(s) })
export const updateSale = (id, s) => call(`/api/admin/sales/${id}/`, { method: 'PATCH', body: saleBody(s) })
export const deleteSale = (id) => call(`/api/admin/sales/${id}/`, { method: 'DELETE' })
export const entryLog = ({ limit = 200 } = {}) => call('/api/admin/sales/', { query: { limit } })
export const activity = ({ limit = 200 } = {}) => call('/api/admin/activity/', { query: { limit } })
export const analytics = (range) => call('/api/admin/analytics/', { query: range })
export const mySales = (range) => call('/api/partner/sales/', { query: range })

export async function resetDemo() { throw new ApiError('unavailable', 'Reset only exists in the demo') }
