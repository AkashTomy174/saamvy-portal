import { afterEach, expect, it, vi } from 'vitest'
import { createSale, SIGNED_OUT, listPartners } from '../src/data/http.js'

const reply = (status, data) => ({ status, ok: status < 400, json: async () => data })
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

it('sends a direct sale with no partner as null', async () => {
  const fetch = vi.fn(async () => reply(201, { id: 1 }))
  vi.stubGlobal('fetch', fetch)
  await createSale({ partnerId: '', productId: '2' })
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ partner_id: null, product_id: '2' })
})

it("passes on the server's reason for a refused field", async () => {
  vi.stubGlobal('fetch', async () => reply(400, { qty_kg: ['Too large.'] }))
  await expect(createSale({})).rejects.toMatchObject({ code: 'error', message: 'Too large.' })
})

it('signs out when the refresh is refused, not when the server is down', async () => {
  const out = vi.fn()
  addEventListener(SIGNED_OUT, out)
  for (const [status, times] of [[503, 0], [401, 1]]) {
    localStorage.setItem('saamvy-tokens', '{"access":"a","refresh":"r"}')
    vi.stubGlobal('fetch', async (url) => reply(String(url).includes('refresh') ? status : 401, {}))
    await expect(listPartners()).rejects.toThrow()
    expect(out).toHaveBeenCalledTimes(times)
    expect(localStorage.getItem('saamvy-tokens') === null).toBe(status === 401)
  }
  removeEventListener(SIGNED_OUT, out)
})
