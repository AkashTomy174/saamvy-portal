import { describe, it, expect, beforeEach } from 'vitest'
import * as api from '../src/data/mock.js'
import { salesPdf } from '../src/lib/pdf.js'
import { rangeFor } from '../src/lib/format.js'

beforeEach(async () => { localStorage.clear(); await api.logout() })

describe('mock API', () => {
  it('keeps admin data behind the admin login', async () => {
    await expect(api.salesReport({})).rejects.toMatchObject({ code: 'forbidden' })
    await api.login({ email: 'gulffresh@example.com', password: 'partner-demo' })
    await expect(api.listPartners()).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('analytics for 1 week and 1 month add up to the report', async () => {
    await api.login({ email: 'admin@saamvy.example', password: 'admin-demo' })
    for (const p of ['week', 'month']) {
      const r = rangeFor(p)
      const a = await api.analytics(r)
      const rep = await api.salesReport(r)
      expect(a.byDay.length).toBe(p === 'week' ? 7 : 30)
      expect(Math.round(a.byDay.reduce((s, d) => s + d.amount, 0))).toBe(Math.round(rep.totals.amount))
      expect(Math.round(a.byChannel.reduce((s, d) => s + d.amount, 0))).toBe(Math.round(rep.totals.amount))
    }
  })

  it('a partner only sees their own sales', async () => {
    await api.login({ email: 'gulffresh@example.com', password: 'partner-demo' })
    const r = await api.mySales(rangeFor('month'))
    expect(r.rows.length).toBeGreaterThan(0)
    expect(r.rows.every((x) => x.partnerId === 1)).toBe(true)
  })

  it('each sale keeps the commission rate it was saved with', async () => {
    await api.login({ email: 'admin@saamvy.example', password: 'admin-demo' })
    const before = (await api.listPartners()).find((x) => x.id === 1)
    expect(Math.round(before.commissionAmount)).toBe(Math.round(before.salesAmount * 0.03))
    await api.setPartnerCommission(1, 5)
    await expect(api.setPartnerCommission(1, 120)).rejects.toMatchObject({ code: 'invalid' })
    const sale = { date: '2026-01-01', productId: 1, partnerId: 1, buyer: 'Test', channel: 'export', qtyKg: 10, ratePerKg: 100 }
    const made = await api.createSale(sale)
    expect(made.commission).toBe(50)
    await api.updateSale(made.id, { ...sale, qtyKg: 20 })
    await api.setPartnerCommission(1, 9)
    const after = (await api.listPartners()).find((x) => x.id === 1)
    // Old sales stay at 3%, the new one at 5%, though the rate is now 9%.
    expect(Math.round(after.commissionAmount)).toBe(Math.round(before.salesAmount * 0.03 + 100))
    await api.updateSale(made.id, { ...sale, partnerId: 2 })
    const moved = (await api.salesReport({ partnerId: 2 })).rows.find((x) => x.id === made.id)
    expect(moved.commission).toBe(25) // Bharat Sea Traders' 2.5%
  })

  it('builds a PDF', async () => {
    await api.login({ email: 'admin@saamvy.example', password: 'admin-demo' })
    const r = rangeFor('month')
    const rep = await api.salesReport(r)
    const blob = await salesPdf({ title: 'Sales report', scope: 'All', ...r, rows: rep.rows, totals: rep.totals, sample: true,
      columns: [{ key: 'date', label: 'Date' }, { key: 'productName', label: 'Product' }, { key: 'qty', label: 'Qty', num: true }, { key: 'amount', label: 'Amount', num: true }] })
    expect(blob.size).toBeGreaterThan(3000)
    const head = new TextDecoder().decode(new Uint8Array(await blob.arrayBuffer()).slice(0, 5))
    expect(head).toBe('%PDF-')
  })
})
