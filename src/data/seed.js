// SAMPLE DATA for the demo. Every partner, sale, price and log line here is made up
// so the admin and partner portals can be shown before the Django API is connected.
// Dates are generated relative to today, so the charts always show recent activity.

import pTuna from '../assets/p-tuna.jpg'
import pAyakoora from '../assets/p-ayakoora.jpg'
import pLobster from '../assets/p-lobster.jpg'
import pMass from '../assets/p-mass.jpg'
import { STRINGS } from '../i18n/strings.js'

export const SEED_VERSION = 5

// Products 1 to 4 are the four lines on the client's design. Their names and descriptions
// on the public site come from i18n/strings.js; prices are sample figures.
const KEYS = ['tuna', 'ayakoora', 'lobster', 'mass']
const IMGS = [pTuna, pAyakoora, pLobster, pMass]
const PRICES = [320, 620, 1850, 280] // sample prices, INR per kg
export const SEED_PRODUCTS = KEYS.map((key, i) => ({
  id: i + 1,
  key,
  name: STRINGS.en.products.items[i].t,
  nameMl: STRINGS.ml.products.items[i].t,
  nameHi: STRINGS.hi.products.items[i].t,
  description: STRINGS.en.products.items[i].d,
  descriptionMl: STRINGS.ml.products.items[i].d,
  descriptionHi: STRINGS.hi.products.items[i].d,
  pricePerKg: PRICES[i],
  unit: 'kg',
  active: true,
  image: IMGS[i],
}))

// status: pending | approved | rejected. enabled only matters once approved.
// commissionPct: the partner's share of each sale they bring, as a % of the sale value.
export const SEED_PARTNERS = [
  { id: 1, commissionPct: 3, company: 'Gulf Fresh Imports LLC', contact: 'Rashid Al Mansoori', email: 'gulffresh@example.com', password: 'partner-demo', phone: '+971 50 000 0000', city: 'Dubai', country: 'United Arab Emirates', type: 'importer', message: 'We import chilled tuna and lobster for hotels in Dubai.', status: 'approved', enabled: true, requestedDaysAgo: 140 },
  { id: 2, commissionPct: 2.5, company: 'Bharat Sea Traders', contact: 'Anil Kumar', email: 'bharatsea@example.com', password: 'partner-demo', phone: '+91 90000 00001', city: 'Kollam', country: 'India', type: 'agent', message: 'Agent for fish markets across south Kerala.', status: 'approved', enabled: true, requestedDaysAgo: 130 },
  { id: 3, commissionPct: 2, company: 'Malabar Hotels Supply', contact: 'Fathima Riyas', email: 'malabarhotels@example.com', password: 'partner-demo', phone: '+91 90000 00002', city: 'Kozhikode', country: 'India', type: 'hotel', message: 'Supply for 12 hotel kitchens on the Malabar coast.', status: 'approved', enabled: true, requestedDaysAgo: 110 },
  { id: 4, commissionPct: 3, company: 'Coastline Brokers', contact: 'George Mathew', email: 'coastline@example.com', password: 'partner-demo', phone: '+91 90000 00003', city: 'Kochi', country: 'India', type: 'broker', message: 'Broker for export buyers in Singapore.', status: 'approved', enabled: false, requestedDaysAgo: 100 },
  { id: 5, commissionPct: 2, company: 'Thrissur Fish Mart', contact: 'Priya Menon', email: 'thrissurmart@example.com', password: 'partner-demo', phone: '+91 90000 00004', city: 'Thrissur', country: 'India', type: 'retailer', message: 'Retail chain with 3 shops. Looking for weekly Ayakoora and Mass.', status: 'pending', enabled: true, requestedDaysAgo: 2 },
  { id: 6, commissionPct: 2, company: 'Al Noor Foods', contact: 'Salim Hamdan', email: 'alnoor@example.com', password: 'partner-demo', phone: '+968 9000 0000', city: 'Muscat', country: 'Oman', type: 'importer', message: 'Importer for supermarkets in Oman, frozen tuna.', status: 'pending', enabled: true, requestedDaysAgo: 0 },
  { id: 7, commissionPct: 2, company: 'Quick Catch Agencies', contact: 'Rahul Das', email: 'quickcatch@example.com', password: 'partner-demo', phone: '+91 90000 00005', city: 'Mangaluru', country: 'India', type: 'agent', message: 'Agent.', status: 'rejected', enabled: true, rejectReason: 'Could not verify the trade licence.', requestedDaysAgo: 40 },
]

const DESTS = {
  export: ['Dubai', 'Muscat', 'Singapore', 'Doha', 'Kuala Lumpur'],
  wholesale: ['Ernakulam', 'Kollam', 'Kozhikode', 'Thrissur'],
  distribution: ['Aluva', 'Kakkanad', 'Vyttila', 'Edappally', 'Alappuzha'],
}
const DIRECT_BUYERS = ['Walk-in trade buyer', 'Kerala Seafood Retail', 'Harbour Kitchen', 'Lakeside Resort', 'Fort Kochi Grill']

// Small seeded random so every visitor sees the same sample history.
function rng(seed) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

export function isoDay(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function seedSales(today = new Date()) {
  const r = rng(20261219)
  const sales = []
  let id = 1
  const partnerChannel = { 1: 'export', 2: 'wholesale', 3: 'distribution', 4: 'export' }
  for (let back = 120; back >= 0; back--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back)
    const n = 1 + Math.floor(r() * 3) + (d.getDay() === 0 ? -1 : 0)
    for (let k = 0; k < n; k++) {
      const prod = SEED_PRODUCTS[Math.floor(r() * (r() < 0.25 ? 2 : 4))]
      let partnerId = r() < 0.62 ? 1 + Math.floor(r() * 4) : null
      // Coastline Brokers was disabled 30 days ago, so no sales after that.
      if (partnerId === 4 && back < 30) partnerId = 2
      const channel = partnerId ? partnerChannel[partnerId] : ['export', 'wholesale', 'distribution'][Math.floor(r() * 3)]
      const base = channel === 'export' ? 900 : channel === 'wholesale' ? 400 : 120
      const qtyKg = Math.round((base * (0.4 + r() * 1.2)) / (prod.pricePerKg > 1000 ? 6 : 1) / 5) * 5 || 5
      const ratePerKg = Math.round(prod.pricePerKg * (0.92 + r() * 0.16))
      const partner = partnerId ? SEED_PARTNERS.find((p) => p.id === partnerId) : null
      sales.push({
        id: id++,
        date: isoDay(d),
        productId: prod.id,
        partnerId,
        commissionPct: partner ? partner.commissionPct : 0,
        buyer: partner ? partner.company : DIRECT_BUYERS[Math.floor(r() * DIRECT_BUYERS.length)],
        channel,
        qtyKg,
        ratePerKg,
        destination: DESTS[channel][Math.floor(r() * DESTS[channel].length)],
        note: '',
        createdBy: 'admin',
        createdAt: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 17, Math.floor(r() * 59)).toISOString(),
        updatedAt: null,
      })
    }
  }
  return sales
}
