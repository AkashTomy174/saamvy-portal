import { isoDay } from '../data/seed.js'

const inrFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
export const inr = (n) => '₹' + inrFmt.format(Math.round(n || 0))
// Short form for chart axes: ₹1.2L, ₹3.4Cr
export function inrShort(n) {
  const v = Math.abs(n)
  if (v >= 1e7) return '₹' + (n / 1e7).toFixed(v >= 1e8 ? 0 : 1).replace(/\.0$/, '') + 'Cr'
  if (v >= 1e5) return '₹' + (n / 1e5).toFixed(v >= 1e6 ? 0 : 1).replace(/\.0$/, '') + 'L'
  if (v >= 1e3) return '₹' + (n / 1e3).toFixed(0) + 'k'
  return '₹' + Math.round(n)
}
export const kg = (n) => inrFmt.format(Math.round(n || 0)) + ' kg'
export const num = (n) => inrFmt.format(Math.round(n || 0))

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function day(iso, withYear = true) {
  if (!iso) return ''
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} ${MON[m - 1]}${withYear ? ' ' + y : ''}`
}
export function stamp(isoTime) {
  if (!isoTime) return ''
  const d = new Date(isoTime)
  return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`
}

export const today = () => isoDay(new Date())
export function daysBack(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return isoDay(d)
}
// Presets for the time picker. "1 week" is the last 7 days including today.
export const PRESETS = { week: 7, month: 30 }
export function rangeFor(preset, custom) {
  if (preset === 'custom' && custom?.from && custom?.to) {
    return custom.from <= custom.to ? { from: custom.from, to: custom.to } : { from: custom.to, to: custom.from }
  }
  return { from: daysBack((PRESETS[preset] || 7) - 1), to: today() }
}

export function change(cur, prev) {
  if (!prev) return null
  return (cur - prev) / prev
}

export const CHANNELS = { export: 'Export', wholesale: 'Wholesale', distribution: 'Distribution' }
export const PARTNER_TYPES = { agent: 'Agent', broker: 'Broker', importer: 'Overseas importer', hotel: 'Hotel or restaurant', retailer: 'Retailer or market' }
