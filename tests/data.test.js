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
