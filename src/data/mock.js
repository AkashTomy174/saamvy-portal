// In-browser stand-in for the Django/DRF API, used by the demo preview.
// Same function names and result shapes as http.js, so the screens do not care which
// one runs. Data lives in localStorage (or memory when storage is blocked) and starts
// from the SAMPLE DATA in seed.js. Nothing leaves the browser.

import { SEED_PARTNERS, SEED_PRODUCTS, SEED_VERSION, seedSales, isoDay } from './seed.js'

const DB_KEY = 'saamvy-demo-db'
const SESSION_KEY = 'saamvy-demo-session'

// Demo admin login. A real deployment uses Django users (see backend/README).
export const DEMO_ADMIN = { email: 'admin@saamvy.example', password: 'admin-demo', name: 'Saamvy admin' }

let memory = null
let memSession = null

function fresh() {
  const today = new Date()
  const ago = (n, h = 10) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n, h, 12).toISOString()
  const partners = SEED_PARTNERS.map(({ requestedDaysAgo, ...p }) => ({
    ...p,
    requestedAt: ago(requestedDaysAgo, 9),
    reviewedAt: p.status === 'pending' ? null : ago(Math.max(requestedDaysAgo - 1, 0), 15),
    rejectReason: p.rejectReason || '',
  }))
  const activity = [
    { id: 1, at: ago(30, 11), actor: 'admin', action: 'Disabled partner', detail: 'Coastline Brokers' },
    { id: 2, at: ago(2, 9), actor: 'system', action: 'Partner request received', detail: 'Thrissur Fish Mart' },
    { id: 3, at: ago(0, 8), actor: 'system', action: 'Partner request received', detail: 'Al Noor Foods' },
  ]
  return {
    version: SEED_VERSION,
    createdOn: isoDay(today),
    products: SEED_PRODUCTS.map((p) => ({ ...p, image: null, deleted: false })),
    partners,
    sales: seedSales(today),
    activity,
    nextId: { product: 100, partner: 100, sale: 10000, activity: 100 },
  }
}

function load() {
  if (memory) return memory
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const db = JSON.parse(raw)
      if (db.version === SEED_VERSION) return (memory = db)
    }
  } catch { /* storage blocked or bad JSON: start fresh */ }
  memory = fresh()
  save()
  return memory
}

function save() {
  try { localStorage.setItem(DB_KEY, JSON.stringify(memory)) } catch { /* memory only */ }
}

const wait = (ms = 180) => new Promise((r) => setTimeout(r, ms))

export class ApiError extends Error {
  constructor(code, message) { super(message || code); this.code = code }
}

function log(actor, action, detail) {
  const db = load()
  db.activity.unshift({ id: db.nextId.activity++, at: new Date().toISOString(), actor, action, detail })
  db.activity = db.activity.slice(0, 400)
}

// ---------- session ----------

function readSession() {
  if (memSession) return memSession
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') } catch { return null }
}
function writeSession(s) {
  memSession = s
  try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY) } catch { /* ignore */ }
}

export async function currentUser() {
  const s = readSession()
  if (!s) return null
  if (s.role === 'admin') return { role: 'admin', name: DEMO_ADMIN.name, email: DEMO_ADMIN.email }
  const p = load().partners.find((x) => x.id === s.partnerId)
  if (!p || p.status !== 'approved' || !p.enabled) { writeSession(null); return null }
  return { role: 'partner', name: p.contact, email: p.email, partnerId: p.id, company: p.company }
}

export async function login({ email, password }) {
  await wait(350)
  const e = String(email || '').trim().toLowerCase()
  if (e === DEMO_ADMIN.email && password === DEMO_ADMIN.password) {
    writeSession({ role: 'admin' })
    return currentUser()
  }
  const p = load().partners.find((x) => x.email.toLowerCase() === e)
  if (!p || p.password !== password) throw new ApiError('invalid')
  if (p.status === 'pending') throw new ApiError('pending')
  if (p.status === 'rejected') throw new ApiError('rejected')
  if (!p.enabled) throw new ApiError('disabled')
  writeSession({ role: 'partner', partnerId: p.id })
  return currentUser()
}

export async function logout() { writeSession(null) }

// ---------- password reset ----------
// The demo cannot send email, so it hands the reset link straight back as demoLink.
// Only partner accounts can reset here; the demo admin's password is fixed.
const resets = new Map() // token -> partner id

export async function requestPasswordReset(email) {
  await wait(300)
  const p = load().partners.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase())
  if (!p) return { status: 'sent' }
  const token = crypto.randomUUID()
  resets.set(token, p.id)
  return { status: 'sent', demoLink: `#reset-password/demo/${token}` }
}

export async function resetPassword({ token, password }) {
  await wait(300)
  const p = load().partners.find((x) => x.id === resets.get(token))
  if (!p) throw new ApiError('invalid_link')
  if (String(password).length < 8) throw new ApiError('weak')
  p.password = password
  resets.delete(token)
  log(p.email, 'Reset password', p.email)
  save()
  return { status: 'changed' }
}

async function requireAdmin() {
  const u = await currentUser()
  if (!u || u.role !== 'admin') throw new ApiError('forbidden')
  return u
}

// ---------- partner requests (public) ----------

export async function requestPartner(data) {
  await wait(500)
  const db = load()
  const email = data.email.trim().toLowerCase()
  const existing = db.partners.find((p) => p.email.toLowerCase() === email)
  if (existing && existing.status !== 'rejected') throw new ApiError('exists')
  const row = {
    id: existing ? existing.id : db.nextId.partner++,
    company: data.company.trim(), contact: data.contact.trim(), email, password: data.password,
    phone: data.phone.trim(), city: data.city.trim(), country: data.country.trim(), type: data.type,
    message: (data.message || '').trim(), status: 'pending', enabled: true, commissionPct: existing?.commissionPct ?? 0,
    requestedAt: new Date().toISOString(), reviewedAt: null, rejectReason: '',
  }
  if (existing) Object.assign(existing, row)
  else db.partners.push(row)
  log('system', 'Partner request received', row.company)
  save()
  return { status: 'pending' }
}

export async function requestStatus(email) {
  await wait(250)
  const p = load().partners.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase())
  if (!p) return { status: 'none' }
  return { status: p.status === 'approved' && !p.enabled ? 'disabled' : p.status, reason: p.rejectReason || '' }
}

// ---------- products ----------

const strip = ({ password, ...rest }) => rest

export async function listProducts({ includeHidden = false } = {}) {
  await wait(60)
  return load().products.filter((p) => !p.deleted && (includeHidden || p.active)).map((p) => ({ ...p }))
}

export async function saveProduct(input) {
  const u = await requireAdmin()
  await wait()
  const db = load()
  const clean = {
    name: input.name.trim(), nameMl: (input.nameMl || '').trim(), nameHi: (input.nameHi || '').trim(),
    description: (input.description || '').trim(), descriptionMl: (input.descriptionMl || '').trim(), descriptionHi: (input.descriptionHi || '').trim(),
    pricePerKg: Number(input.pricePerKg), unit: 'kg', active: !!input.active,
  }
  if (input.image !== undefined) clean.image = input.image
  if (input.id) {
    const p = db.products.find((x) => x.id === input.id)
    Object.assign(p, clean)
    log(u.email, 'Edited product', p.name)
  } else {
    db.products.push({ id: db.nextId.product++, key: null, image: null, deleted: false, ...clean })
    log(u.email, 'Added product', clean.name)
  }
  save()
}

export async function deleteProduct(id) {
  const u = await requireAdmin()
  await wait()
  const p = load().products.find((x) => x.id === id)
  // Soft delete: past sales keep their product name in reports.
  p.deleted = true
  p.active = false
  log(u.email, 'Deleted product', p.name)
  save()
}

// ---------- partners (admin) ----------

export async function listPartners() {
  await requireAdmin()
  await wait(80)
  const db = load()
  return db.partners.map((p) => {
    const mine = db.sales.filter((s) => s.partnerId === p.id).map((s) => enrich(db, s))
    return { ...strip(p), salesCount: mine.length, salesAmount: mine.reduce((a, s) => a + s.amount, 0), commissionAmount: mine.reduce((a, s) => a + s.commission, 0) }
  })
}

async function changePartner(id, fn, action) {
  const u = await requireAdmin()
  await wait()
  const p = load().partners.find((x) => x.id === id)
  fn(p)
  p.reviewedAt = new Date().toISOString()
  log(u.email, action, p.company)
  save()
}

export const approvePartner = (id) => changePartner(id, (p) => { p.status = 'approved'; p.enabled = true; p.rejectReason = '' }, 'Accepted partner request')
export const rejectPartner = (id, reason = '') => changePartner(id, (p) => { p.status = 'rejected'; p.rejectReason = reason.trim() }, 'Rejected partner request')
export const setPartnerEnabled = (id, enabled) => changePartner(id, (p) => { p.enabled = enabled }, enabled ? 'Enabled partner' : 'Disabled partner')

export async function setPartnerCommission(id, pct) {
  const n = Number(pct)
  if (!(n >= 0 && n <= 100) || Math.round(n * 100) !== n * 100) throw new ApiError('invalid', 'Commission must be from 0 to 100, with up to 2 decimals')
  return changePartner(id, (p) => { p.commissionPct = n }, `Set commission to ${n}%`)
}

// ---------- sales ----------

function enrich(db, s) {
  const prod = db.products.find((p) => p.id === s.productId)
  const partner = s.partnerId ? db.partners.find((p) => p.id === s.partnerId) : null
  const amount = s.qtyKg * s.ratePerKg
  const commission = amount * (s.commissionPct || 0) / 100
  return { ...s, productName: prod ? prod.name : 'Deleted product', partnerName: partner ? partner.company : '', amount, commission }
}

function filterSales(db, { from, to, partnerId, productId, channel } = {}) {
  return db.sales
    .filter((s) => (!from || s.date >= from) && (!to || s.date <= to)
      && (!partnerId || (partnerId === 'direct' ? !s.partnerId : s.partnerId === Number(partnerId)))
      && (!productId || s.productId === Number(productId))
      && (!channel || s.channel === channel))
    .map((s) => enrich(db, s))
    .sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1))
}

function totals(rows) {
  const amount = rows.reduce((a, r) => a + r.amount, 0)
  const qtyKg = rows.reduce((a, r) => a + r.qtyKg, 0)
  const commission = rows.reduce((a, r) => a + r.commission, 0)
  return { amount, qtyKg, count: rows.length, avgRate: qtyKg ? amount / qtyKg : 0, commission }
}

export async function salesReport(filters) {
  await requireAdmin()
  await wait(120)
  const rows = filterSales(load(), filters)
  return { rows, totals: totals(rows) }
}

function cleanSale(input) {
  return {
    date: input.date, productId: Number(input.productId), partnerId: input.partnerId ? Number(input.partnerId) : null,
    buyer: input.buyer.trim(), channel: input.channel, qtyKg: Number(input.qtyKg), ratePerKg: Number(input.ratePerKg),
    destination: (input.destination || '').trim(), note: (input.note || '').trim(),
  }
}

// The partner's rate at the time of the sale. Saved on the sale so later rate changes
// do not alter what past sales earned.
const rateFor = (db, partnerId) => (partnerId ? db.partners.find((p) => p.id === partnerId)?.commissionPct || 0 : 0)

export async function createSale(input) {
  const u = await requireAdmin()
  await wait()
  const db = load()
  const clean = cleanSale(input)
  const row = { id: db.nextId.sale++, ...clean, commissionPct: rateFor(db, clean.partnerId), createdBy: u.email, createdAt: new Date().toISOString(), updatedAt: null }
  db.sales.push(row)
  log(u.email, 'Added sales entry', `#${row.id} · ${enrich(db, row).productName} · ${row.qtyKg} kg`)
  save()
  return enrich(db, row)
}

export async function updateSale(id, input) {
  const u = await requireAdmin()
  await wait()
  const db = load()
  const row = db.sales.find((s) => s.id === id)
  const clean = cleanSale(input)
  // Keep the rate the sale was saved with, unless it moves to a different partner.
  const commissionPct = clean.partnerId === row.partnerId ? row.commissionPct : rateFor(db, clean.partnerId)
  Object.assign(row, clean, { commissionPct, updatedAt: new Date().toISOString(), updatedBy: u.email })
  log(u.email, 'Edited sales entry', `#${row.id} · ${enrich(db, row).productName} · ${row.qtyKg} kg`)
  save()
}

export async function deleteSale(id) {
  const u = await requireAdmin()
  await wait()
  const db = load()
  const row = db.sales.find((s) => s.id === id)
  db.sales = db.sales.filter((s) => s.id !== id)
  log(u.email, 'Deleted sales entry', `#${id} · ${enrich(db, row).productName} · ${row.qtyKg} kg`)
  save()
}

// Entries keyed in by hand, newest first (the "manual entry log").
export async function entryLog({ limit = 200 } = {}) {
  await requireAdmin()
  await wait(80)
  const db = load()
  return [...db.sales].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, limit).map((s) => enrich(db, s))
}

export async function activity({ limit = 200 } = {}) {
  await requireAdmin()
  await wait(60)
  return load().activity.slice(0, limit)
}

// ---------- analytics ----------

function days(from, to) {
  const out = []
  const d = new Date(from + 'T00:00:00')
  const end = new Date(to + 'T00:00:00')
  while (d <= end) { out.push(isoDay(d)); d.setDate(d.getDate() + 1) }
  return out
}

function shift(from, to) {
  const n = days(from, to).length
  const a = new Date(from + 'T00:00:00')
  const pTo = new Date(a); pTo.setDate(a.getDate() - 1)
  const pFrom = new Date(a); pFrom.setDate(a.getDate() - n)
  return [isoDay(pFrom), isoDay(pTo)]
}

function summarise(db, rows, from, to) {
  const byDay = days(from, to).map((d) => ({ date: d, amount: 0, qtyKg: 0 }))
  const idx = Object.fromEntries(byDay.map((r, i) => [r.date, i]))
  const prod = new Map(), chan = new Map(), part = new Map()
  for (const r of rows) {
    const day = byDay[idx[r.date]]
    if (day) { day.amount += r.amount; day.qtyKg += r.qtyKg }
    const p = prod.get(r.productName) || { name: r.productName, amount: 0, qtyKg: 0 }
    p.amount += r.amount; p.qtyKg += r.qtyKg; prod.set(r.productName, p)
    chan.set(r.channel, (chan.get(r.channel) || 0) + r.amount)
    const key = r.partnerName || 'Direct buyers'
    part.set(key, (part.get(key) || 0) + r.amount)
  }
  return {
    byDay,
    byProduct: [...prod.values()].sort((a, b) => b.amount - a.amount),
    byChannel: ['export', 'wholesale', 'distribution'].map((c) => ({ channel: c, amount: chan.get(c) || 0 })),
    byPartner: [...part.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
  }
}

export async function analytics({ from, to }) {
  await requireAdmin()
  await wait(140)
  const db = load()
  const rows = filterSales(db, { from, to })
  const [pFrom, pTo] = shift(from, to)
  const prev = filterSales(db, { from: pFrom, to: pTo })
  const pending = db.partners.filter((p) => p.status === 'pending').length
  const activePartners = db.partners.filter((p) => p.status === 'approved' && p.enabled).length
  return { from, to, prevFrom: pFrom, prevTo: pTo, totals: totals(rows), prevTotals: totals(prev), pending, activePartners, ...summarise(db, rows, from, to) }
}

// ---------- partner's own report ----------

export async function mySales({ from, to }) {
  const u = await currentUser()
  if (!u || u.role !== 'partner') throw new ApiError('forbidden')
  await wait(140)
  const db = load()
  const rows = filterSales(db, { from, to, partnerId: u.partnerId })
  const [pFrom, pTo] = shift(from, to)
  const prev = filterSales(db, { from: pFrom, to: pTo, partnerId: u.partnerId })
  const commissionPct = db.partners.find((p) => p.id === u.partnerId).commissionPct || 0
  return { from, to, rows, totals: totals(rows), prevTotals: totals(prev), commissionPct, ...summarise(db, rows, from, to) }
}

// ---------- demo only ----------

export async function resetDemo() {
  const u = await requireAdmin()
  memory = fresh()
  save()
  writeSession({ role: u.role })
}
