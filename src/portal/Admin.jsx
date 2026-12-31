// Admin panel: analytics, sales report (with PDF), partner requests and accounts,
// products, and the manual entry log. Staff-only, in English.
//
// Page patterns (VectorLab page-patterns):
//   #admin            Analytics / Reporting, analytical
//   #admin-sales      Analytics / Reporting, report runner (parameters, results, PDF)
//   #admin-partners   Inbox / Activity feed, standalone inbox (accept / reject)
//   #admin-products   List / Index (photo cards: visual-first media)
//   #admin-entries    List / Index (table) with an activity feed tab
//   #admin-product-*, #admin-entry-*   Form, page layout
import { useEffect, useMemo, useState } from 'react'
import { api, DEMO } from '../data/api.js'
import { CHANNELS, PARTNER_TYPES, day, inr, kg, num, stamp, today } from '../lib/format.js'
import { salesPdf } from '../lib/pdf.js'
import { saveFile } from '../lib/save.js'
import { ChannelSplit, DailyBars, RankBars } from './charts.jsx'
import {
  Dialog, DraftNote, EmptyState, Kpi, Pager, RangePicker, SearchField, Skeleton, Tabs,
  failText, go, useAuth, useDraft, useLoad, usePaged, useRange, useToast,
} from './ui.jsx'
import { productImage } from './productImage.js'
import { ArrowLeftIcon, ArrowRightIcon } from '../components/bits.jsx'
import { BrandMark } from '../components/Brand.jsx'

const NAV = [
  ['admin', 'Analytics'],
  ['admin-sales', 'Sales report'],
  ['admin-partners', 'Partners'],
  ['admin-products', 'Products'],
  ['admin-entries', 'Entry log'],
]

// "admin-product-12" -> { base: 'admin-products', id: 12 }
function parse(route) {
  let m = route.match(/^admin-product-(new|\d+)$/)
  if (m) return { base: 'admin-products', form: 'product', id: m[1] === 'new' ? null : Number(m[1]) }
  m = route.match(/^admin-entry-(new|\d+)$/)
  if (m) return { base: 'admin-entries', form: 'entry', id: m[1] === 'new' ? null : Number(m[1]) }
  return { base: NAV.some(([n]) => n === route) ? route : 'admin' }
}

export default function Admin({ route }) {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [pending, setPending] = useState(0)
  const [resetOpen, setResetOpen] = useState(false)
  const [rev, setRev] = useState(0) // bump to refetch after a demo reset
  const refreshPending = () => api.listPartners().then((ps) => setPending(ps.filter((p) => p.status === 'pending').length)).catch(() => {})
  useEffect(() => { refreshPending() }, [route, rev])
  const r = parse(route)

  const signOut = async () => { await api.logout(); setUser(null); go('login') }
  const reset = async () => { await api.resetDemo(); setResetOpen(false); setRev((x) => x + 1); toast('Demo data reset to the starting sample') }

  let page
  if (r.form === 'product') page = <ProductFormPage key={route + rev} id={r.id} />
  else if (r.form === 'entry') page = <SaleFormPage key={route + rev} id={r.id} />
  else page = {
    admin: <Analytics key={rev} />,
    'admin-sales': <SalesReport key={rev} />,
    'admin-partners': <Partners key={rev} onChange={refreshPending} />,
    'admin-products': <Products key={rev} />,
    'admin-entries': <Entries key={rev} />,
  }[r.base]

  return (
    <div className="admin">
      <aside className="side">
        <a href="#top" className="side__logo" aria-label="Open the Saamvy website">
          <BrandMark size="sm" />
          <span className="side__role">Admin</span>
        </a>
        <nav className="side__nav" aria-label="Admin">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} className={r.base === id ? 'is-on' : ''} aria-current={r.base === id ? 'page' : undefined}>
              {label}
              {id === 'admin-partners' && pending > 0 && <span className="badge" aria-label={`${pending} waiting`}>{pending}</span>}
            </a>
          ))}
        </nav>
        <div className="side__foot">
          <span className="side__user">{user.email}</span>
          <button type="button" className="side__btn" onClick={signOut}>Sign out</button>
          {DEMO && <button type="button" className="side__btn side__btn--quiet" onClick={() => setResetOpen(true)}>Reset demo data</button>}
        </div>
      </aside>
      <main className="admin__main" id="main">
        {DEMO && <p className="sample-note">Sample data for the demo. Changes stay in this browser only.</p>}
        {page}
      </main>
      <Dialog open={resetOpen} title="Reset the demo data?" onClose={() => setResetOpen(false)}
        actions={<><button className="b b--quiet" data-autofocus onClick={() => setResetOpen(false)}>Cancel</button><button className="b b--danger" onClick={reset}>Reset demo data</button></>}>
        <p>Every partner, product and sales entry goes back to the starting sample. Changes made in this browser are lost.</p>
      </Dialog>
    </div>
  )
}

function PageHead({ title, intro, children, back }) {
  return (
    <header className="phead">
      <div>
        {back}
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
      {children && <div className="phead__actions">{children}</div>}
    </header>
  )
}

function LoadError({ what, onRetry }) {
  return (
    <EmptyState title={`${what} did not load.`} body="The connection may have dropped. Nothing was changed."
      action={<button type="button" className="b b--primary" onClick={onRetry}>Try again</button>} />
  )
}

// ---------------- Analytics ----------------

function Analytics() {
  const r = useRange('week')
  const { data, loading, error, reload } = useLoad(() => api.analytics(r.range), [r.range.from, r.range.to])
  return (
    <>
      <PageHead title="Analytics" intro="Sales across every partner and direct buyer." />
      <div className="filters"><RangePicker r={r} idBase="an" /></div>
      {error && !data && <LoadError what="Analytics" onRetry={reload} />}
      {!data && !error && <Skeleton />}
      {data && (
        <div className={loading ? 'is-loading' : ''}>
          {data.pending > 0 && (
            <a className="callout" href="#admin-partners">
              <strong>{data.pending} partner request{data.pending > 1 ? 's' : ''} waiting</strong>
              <span className="withicon">Review the requests <ArrowRightIcon /></span>
            </a>
          )}
          <div className="kpis">
            <Kpi label="Sales value" value={inr(data.totals.amount)} cur={data.totals.amount} prev={data.prevTotals.amount} />
            <Kpi label="Quantity" value={kg(data.totals.qtyKg)} cur={data.totals.qtyKg} prev={data.prevTotals.qtyKg} />
            <Kpi label="Entries" value={num(data.totals.count)} cur={data.totals.count} prev={data.prevTotals.count} />
            <Kpi label="Average rate" value={`${inr(data.totals.avgRate)} / kg`} cur={data.totals.avgRate} prev={data.prevTotals.avgRate} />
          </div>
          <div className="cards">
            <section className="card card--wide">
              <h2>Sales by day</h2>
              <p className="card__sub">{day(data.from)} to {day(data.to)} · compared with {day(data.prevFrom)} to {day(data.prevTo)}</p>
              <DailyBars data={data.byDay} />
              <details className="tableview">
                <summary>Show as a table</summary>
                <div className="scroll">
                  <table className="tbl"><thead><tr><th>Date</th><th className="n">Quantity</th><th className="n">Sales value</th></tr></thead>
                    <tbody>{data.byDay.map((d) => <tr key={d.date}><td>{day(d.date)}</td><td className="n">{kg(d.qtyKg)}</td><td className="n">{inr(d.amount)}</td></tr>)}</tbody></table>
                </div>
              </details>
            </section>
            <section className="card">
              <h2>By product</h2>
              <RankBars items={data.byProduct.map((p) => ({ label: p.name, value: p.amount, sub: p.qtyKg }))} sub={kg} empty="No sales in this period." />
            </section>
            <section className="card">
              <h2>By channel</h2>
              <ChannelSplit items={data.byChannel} names={CHANNELS} />
              <h2 className="card__h2b">Top partners</h2>
              <RankBars items={data.byPartner.slice(0, 5).map((p) => ({ label: p.name, value: p.amount }))} empty="No sales in this period." />
            </section>
          </div>
          <p className="muted small">Active partners: {data.activePartners}</p>
        </div>
      )}
    </>
  )
}

// ---------------- Sales report ----------------

const REPORT_COLS = [
  { key: 'date', label: 'Date' },
  { key: 'productName', label: 'Product' },
  { key: 'buyer', label: 'Buyer' },
  { key: 'partnerName', label: 'Partner' },
  { key: 'channelName', label: 'Channel' },
  { key: 'qty', label: 'Qty (kg)', num: true },
  { key: 'rate', label: 'Rate / kg', num: true },
  { key: 'amount', label: 'Amount', num: true },
]
const NO_FILTERS = { partnerId: '', productId: '', channel: '' }

function usePickLists() {
  const { data, error, reload } = useLoad(() => Promise.all([api.listPartners(), api.listProducts({ includeHidden: true })]), [])
  return useMemo(() => ({
    partners: (data?.[0] || []).filter((p) => p.status === 'approved'), products: data?.[1] || [], ready: !!data, error, reload,
  }), [data, error, reload])
}

function SalesReport() {
  const r = useRange('month')
  const [f, setF] = useState(() => {
    let partnerId = ''
    try { partnerId = sessionStorage.getItem('saamvy-report-partner') || ''; sessionStorage.removeItem('saamvy-report-partner') } catch { /* ignore */ }
    return { ...NO_FILTERS, partnerId }
  })
  const lists = usePickLists()
  const { data, loading, error, reload } = useLoad(() => api.salesReport({ ...r.range, ...f }), [r.range.from, r.range.to, f.partnerId, f.productId, f.channel])
  const [pdfState, setPdfState] = useState('')
  const toast = useToast()
  const filtered = f.partnerId || f.productId || f.channel

  const scope = useMemo(() => {
    const parts = []
    if (f.partnerId) parts.push(f.partnerId === 'direct' ? 'Direct buyers only' : `Partner: ${lists.partners.find((p) => String(p.id) === String(f.partnerId))?.company || ''}`)
    if (f.productId) parts.push(`Product: ${lists.products.find((p) => String(p.id) === String(f.productId))?.name || ''}`)
    if (f.channel) parts.push(`Channel: ${CHANNELS[f.channel]}`)
    return parts.length ? parts.join(' · ') : 'All partners, products and channels'
  }, [f, lists])

  const download = async () => {
    if (!data?.rows.length) return toast('There are no sales in this period to put in a PDF. Pick a longer period first.', 'warn')
    setPdfState('busy')
    let res
    try {
      const blob = await salesPdf({
        title: 'Sales report', scope, ...r.range, sample: DEMO,
        rows: data.rows.map((x) => ({ ...x, partnerName: x.partnerName || 'Direct', channelName: CHANNELS[x.channel] })),
        totals: data.totals, columns: REPORT_COLS,
      })
      res = await saveFile(`saamvy-sales-${r.range.from}-to-${r.range.to}.pdf`, blob)
    } catch { toast('The PDF could not be made. Reload the page and try again.', 'warn') } finally { setPdfState('') }
    if (res === 'saved') toast('Sales report PDF saved')
    else if (res === 'unavailable') toast('Downloads are not available in this view. Open the page on a computer to save the PDF.', 'warn')
  }

  return (
    <>
      <PageHead title="Sales report" intro="Every sales entry for the period and filters you pick.">
        <button className="b b--primary" onClick={download} aria-busy={pdfState === 'busy'}>
          {pdfState === 'busy' ? 'Preparing PDF…' : 'Download PDF'}
        </button>
      </PageHead>
      <div className="filters">
        <RangePicker r={r} idBase="sr" />
        <label className="sel"><span>Partner</span>
          <select value={f.partnerId} onChange={(e) => setF({ ...f, partnerId: e.target.value })}>
            <option value="">All partners</option>
            <option value="direct">Direct buyers only</option>
            {lists.partners.map((p) => <option key={p.id} value={p.id}>{p.company}{p.enabled ? '' : ' (disabled)'}</option>)}
          </select>
        </label>
        <label className="sel"><span>Product</span>
          <select value={f.productId} onChange={(e) => setF({ ...f, productId: e.target.value })}>
            <option value="">All products</option>
            {lists.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="sel"><span>Channel</span>
          <select value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })}>
            <option value="">All channels</option>
            {Object.entries(CHANNELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {filtered && <button type="button" className="b b--link" onClick={() => setF(NO_FILTERS)}>Clear all filters</button>}
      </div>
      {error && !data && <LoadError what="The sales report" onRetry={reload} />}
      {!data && !error && <Skeleton card={false} rows={6} />}
      {data && (
        <div className={loading ? 'is-loading' : ''}>
          <div className="kpis kpis--plain">
            <Kpi label="Sales value" value={inr(data.totals.amount)} />
            <Kpi label="Quantity" value={kg(data.totals.qtyKg)} />
            <Kpi label="Entries" value={num(data.totals.count)} />
            <Kpi label="Average rate" value={`${inr(data.totals.avgRate)} / kg`} />
          </div>
          <SalesTable rows={data.rows} totals={data.totals}
            empty={<EmptyState title="No sales match this period and filters."
              body="Sales appear here as soon as they are added in the entry log."
              action={filtered
                ? <button type="button" className="b b--primary" onClick={() => setF(NO_FILTERS)}>Clear all filters</button>
                : <button type="button" className="b b--primary" onClick={() => r.setPreset('month')}>Show the last month</button>} />} />
        </div>
      )}
    </>
  )
}

function SalesTable({ rows, totals, empty }) {
  return (
    <div className="scroll tblwrap">
      {!rows.length ? empty : (
        <table className="tbl stack">
          <thead><tr><th>Date</th><th>Product</th><th>Buyer</th><th>Channel</th><th className="n">Qty</th><th className="n">Rate / kg</th><th className="n">Amount</th></tr></thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id}>
                <td>{day(x.date)}</td>
                <td>{x.productName}</td>
                <td>{x.buyer}{x.partnerName && <span className="muted"> · partner</span>}</td>
                <td>{CHANNELS[x.channel]}{x.destination ? <span className="muted"> · {x.destination}</span> : null}</td>
                <td className="n">{kg(x.qtyKg)}</td>
                <td className="n">{inr(x.ratePerKg)}</td>
                <td className="n"><strong>{inr(x.amount)}</strong></td>
              </tr>
            ))}
          </tbody>
          {totals && <tfoot><tr><td>Total</td><td /><td /><td /><td className="n">{kg(totals.qtyKg)}</td><td /><td className="n">{inr(totals.amount)}</td></tr></tfoot>}
        </table>
      )}
    </div>
  )
}

// ---------------- Partners (inbox of requests, plus accounts) ----------------

const TABS = [
  ['pending', 'Requests'],
  ['active', 'Active'],
  ['disabled', 'Disabled'],
  ['rejected', 'Rejected'],
]
const bucket = (p) => (p.status === 'pending' ? 'pending' : p.status === 'rejected' ? 'rejected' : p.enabled ? 'active' : 'disabled')
const EMPTY_TEXT = {
  pending: ['No partner requests waiting.', 'New requests from the website’s partner form land here for you to accept or reject.'],
  active: ['No active partners yet.', 'Accept a request and the partner can sign in and see their sales.'],
  disabled: ['No disabled partners.', 'Partners you disable show here, ready to enable again.'],
  rejected: ['No rejected requests.', 'Requests you reject show here, in case you change your mind.'],
}

function Partners({ onChange }) {
  const { data, error, reload } = useLoad(() => api.listPartners(), [])
  const [tab, setTab] = useState('pending')
  const [confirm, setConfirm] = useState(null) // { kind, partner }
  const [reason, setReason] = useState('')
  const [pct, setPct] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const pctOk = /^\d+(\.\d{1,2})?$/.test(pct) && Number(pct) <= 100

  const counts = useMemo(() => Object.fromEntries(TABS.map(([k]) => [k, (data || []).filter((p) => bucket(p) === k).length])), [data])
  const list = (data || []).filter((p) => bucket(p) === tab).sort((a, b) => (a.requestedAt < b.requestedAt ? 1 : -1))

  const act = async (fn, msg) => {
    setBusy(true)
    try { await fn(); toast(msg); setConfirm(null); setReason(''); setPct(''); reload(); onChange() } catch (e) { toast(failText(e), 'warn') } finally { setBusy(false) }
  }
  const accept = (p) => act(() => api.approvePartner(p.id), `${p.company} accepted. They can sign in now.`)
  const close = () => { setConfirm(null); setReason(''); setPct('') }
  const [et, eb] = EMPTY_TEXT[tab]

  return (
    <>
      <PageHead title="Partners" intro="Accept or reject requests, and turn partner accounts on or off." />
      <Tabs label="Partner lists" tabs={TABS.map(([k, l]) => [k, l, counts[k] || 0])} value={tab} onChange={setTab} />
      <div role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {error && !data && <LoadError what="Partners" onRetry={reload} />}
        {!data && !error && <Skeleton kpis={0} />}
        {data && !list.length && (
          <EmptyState title={et} body={eb}
            action={tab === 'pending' ? <a className="b b--primary" href="#become-partner">Open the partner request form</a> : null} />
        )}
        <div className="plist">
          {list.map((p) => (
            <article className="pcard" key={p.id}>
              <header className="pcard__head">
                <h3>{p.company}</h3>
                <p className="muted">{PARTNER_TYPES[p.type]} · {p.city}, {p.country}</p>
              </header>
              <dl className="pcard__facts">
                <div><dt>Contact</dt><dd>{p.contact}</dd></div>
                <div><dt>Email</dt><dd>{p.email}</dd></div>
                <div><dt>Phone</dt><dd>{p.phone}</dd></div>
                <div><dt>Requested</dt><dd>{stamp(p.requestedAt)}</dd></div>
                {p.status === 'approved' && <div><dt>Sales to date</dt><dd>{inr(p.salesAmount)} · {p.salesCount} entries</dd></div>}
                {p.status === 'approved' && <div><dt>Commission</dt><dd>{p.commissionPct || 0}% · {inr(p.commissionAmount)} earned</dd></div>}
                {p.status === 'rejected' && p.rejectReason && <div><dt>Reason given</dt><dd>{p.rejectReason}</dd></div>}
              </dl>
              {p.message && <p className="pcard__msg">“{p.message}”</p>}
              <div className="pcard__actions">
                {p.status === 'pending' && <>
                  <button className="b b--primary" disabled={busy} onClick={() => accept(p)}>Accept</button>
                  <button className="b b--quiet" disabled={busy} onClick={() => setConfirm({ kind: 'reject', partner: p })}>Reject</button>
                </>}
                {bucket(p) === 'active' && <button className="b b--quiet" onClick={() => setConfirm({ kind: 'disable', partner: p })}>Disable</button>}
                {bucket(p) === 'disabled' && <button className="b b--primary" disabled={busy} onClick={() => act(() => api.setPartnerEnabled(p.id, true), `${p.company} enabled`)}>Enable</button>}
                {p.status === 'rejected' && <button className="b b--quiet" disabled={busy} onClick={() => accept(p)}>Accept after all</button>}
                {p.status === 'approved' && <button className="b b--quiet" onClick={() => { setPct(String(p.commissionPct || 0)); setConfirm({ kind: 'commission', partner: p }) }}>Edit commission</button>}
                {p.status === 'approved' && <a className="b b--link" href="#admin-sales" onClick={() => { try { sessionStorage.setItem('saamvy-report-partner', String(p.id)) } catch { /* ignore */ } }}>View sales report</a>}
              </div>
            </article>
          ))}
        </div>
      </div>

      <Dialog open={confirm?.kind === 'reject'} title={`Reject ${confirm?.partner.company}?`} onClose={close}
        actions={<><button className="b b--quiet" data-autofocus onClick={close}>Cancel</button><button className="b b--danger" disabled={busy} onClick={() => act(() => api.rejectPartner(confirm.partner.id, reason), `${confirm.partner.company} rejected`)}>Reject request</button></>}>
        <p>They will not be able to sign in. You can accept them later from the Rejected list.</p>
        <div className="f">
          <label htmlFor="rej-reason">Reason (optional)</label>
          <textarea id="rej-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} aria-describedby="rej-hint" />
          <small id="rej-hint" className="f__hint">The applicant sees this when they check their request status.</small>
        </div>
      </Dialog>
      <Dialog open={confirm?.kind === 'disable'} title={`Disable ${confirm?.partner.company}?`} onClose={close}
        actions={<><button className="b b--quiet" data-autofocus onClick={close}>Cancel</button><button className="b b--danger" disabled={busy} onClick={() => act(() => api.setPartnerEnabled(confirm.partner.id, false), `${confirm.partner.company} disabled`)}>Disable partner</button></>}>
        <p>{confirm?.partner.contact} will be signed out and cannot sign in until you enable the account again. Their past sales stay in the reports.</p>
      </Dialog>
      <Dialog open={confirm?.kind === 'commission'} title={`Commission for ${confirm?.partner.company}`} onClose={close}
        actions={<><button className="b b--quiet" onClick={close}>Cancel</button><button className="b b--primary" disabled={busy || !pctOk} onClick={() => act(() => api.setPartnerCommission(confirm.partner.id, pct), `${confirm.partner.company} commission set to ${Number(pct)}%`)}>Save commission</button></>}>
        <Field id="comm-pct" label="Commission (% of sale value)" hint="Applies to sales recorded from now on. Sales already recorded keep the rate they were saved with." err={pct !== '' && !pctOk ? 'Enter a number from 0 to 100 with up to 2 decimals, like 2.5.' : ''}>
          <input id="comm-pct" type="number" inputMode="decimal" min="0" max="100" step="any" data-autofocus value={pct} onChange={(e) => setPct(e.target.value)} aria-describedby="comm-pct-h" />
        </Field>
      </Dialog>
    </>
  )
}

// ---------------- Products (list) ----------------

function Products() {
  const { data, error, reload } = useLoad(() => api.listProducts({ includeHidden: true }), [])
  const [q, setQ] = useState('')
  const [del, setDel] = useState(null)
  const toast = useToast()
  const all = (data || []).slice().sort((a, b) => a.name.localeCompare(b.name))
  const shown = all.filter((p) => !q.trim() || [p.name, p.nameMl, p.nameHi].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  const pg = usePaged(shown, 12)

  const toggle = async (p) => {
    try { await api.saveProduct({ ...p, image: undefined, active: !p.active }) } catch (e) { return toast(failText(e), 'warn') }
    toast(p.active ? `${p.name} hidden from the website` : `${p.name} shown on the website`)
    reload()
  }
  const remove = async () => {
    try { await api.deleteProduct(del.id) } catch (e) { return toast(failText(e), 'warn') }
    toast(`${del.name} deleted`)
    setDel(null)
    reload()
  }

  return (
    <>
      <PageHead title="Products" intro="What the website's Products section shows, and the list used for sales entries.">
        <a className="b b--primary" href="#admin-product-new">Add product</a>
      </PageHead>
      <div className="toolbar"><SearchField id="pr-q" value={q} onChange={setQ} hint="Lobster" /></div>
      {error && !data && <LoadError what="Products" onRetry={reload} />}
      {!data && !error && <Skeleton kpis={0} />}
      {data && (
        <div className="frame">
          {!shown.length ? (
            q ? <EmptyState title={`No products match “${q}”.`} body="Check the spelling, or search by the Malayalam or Hindi name."
                  action={<button type="button" className="b b--primary" onClick={() => setQ('')}>Clear search</button>} />
              : <EmptyState title="No products yet." body="Products you add show on the website and in the sales entry form."
                  action={<a className="b b--primary" href="#admin-product-new">Add product</a>} />
          ) : (
            <div className="prodgrid">
              {pg.rows.map((p) => (
                <article className={'pitem' + (p.active ? '' : ' is-hidden')} key={p.id}>
                  <div className="pitem__img">{productImage(p) ? <img src={productImage(p)} alt="" /> : <span>No photo</span>}</div>
                  <div className="pitem__body">
                    <h3>{p.name}</h3>
                    <p className="muted small">{[p.nameMl, p.nameHi].filter(Boolean).join(' · ') || 'No Malayalam or Hindi name yet'}</p>
                    <p className="pitem__price">{inr(p.pricePerKg)} <small>/ kg</small></p>
                    <label className="switch">
                      <input type="checkbox" checked={p.active} onChange={() => toggle(p)} />
                      <span>{p.active ? 'Shown on website' : 'Hidden from website'}</span>
                    </label>
                  </div>
                  <div className="pitem__actions">
                    <a className="b b--quiet" href={`#admin-product-${p.id}`}>Edit</a>
                    <button className="b b--quiet b--dangertext" onClick={() => setDel(p)}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <Pager {...pg} noun="products" />
        </div>
      )}
      <Dialog open={!!del} title={`Delete ${del?.name}?`} onClose={() => setDel(null)}
        actions={<><button className="b b--quiet" data-autofocus onClick={() => setDel(null)}>Cancel</button><button className="b b--danger" onClick={remove}>Delete product</button></>}>
        <p>It leaves the website and the sales entry form. Past sales of {del?.name} stay in the reports under its name.</p>
      </Dialog>
    </>
  )
}

// Resize an uploaded photo so it stays small (the demo keeps it in the browser).
function shrink(file, max = 900) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s)
      c.height = Math.round(img.height * s)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(img.src)
      resolve(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}

// Blur-first validation: a field shows its error only after it was left once,
// and the error clears as soon as the field is edited.
function useFieldErrors(check, value) {
  const [errs, setErrs] = useState({})
  return {
    errs,
    blur: (k) => () => setErrs((e) => ({ ...e, [k]: check(value)[k] || '' })),
    clear: (k) => setErrs((e) => (e[k] ? { ...e, [k]: '' } : e)),
    all: () => { const e = check(value); setErrs(e); return e },
  }
}

function Field({ id, label, err, optional, hint, children }) {
  return (
    <div className={'f' + (err ? ' is-bad' : '')}>
      <label htmlFor={id}>{label}{optional && <span className="f__opt"> (optional)</span>}</label>
      {children}
      {hint && <small id={`${id}-h`} className="f__hint">{hint}</small>}
      {err && <p className="aerr" id={`${id}-e`}>{err}</p>}
    </div>
  )
}

// ---------------- Product form (page) ----------------

const BLANK = { name: '', nameMl: '', nameHi: '', description: '', descriptionMl: '', descriptionHi: '', pricePerKg: '', active: true }
const checkProduct = (v) => {
  const e = {}
  if (!v.name.trim()) e.name = 'Enter a product name so it can show on the website.'
  if (!(Number(v.pricePerKg) > 0)) e.pricePerKg = 'Enter a price per kg above 0, like 320.'
  return e
}

function ProductFormPage({ id }) {
  const { data, error, reload } = useLoad(() => api.listProducts({ includeHidden: true }), [])
  const existing = id ? (data || []).find((p) => p.id === id) : null
  if (id && !data) return error ? <LoadError what="This product" onRetry={reload} /> : <Skeleton kpis={0} />
  if (id && !existing) return <EmptyState title="This product no longer exists." body="It may have been deleted." action={<a className="b b--primary" href="#admin-products">Go to products</a>} />
  return <ProductForm key={id || 'new'} initial={existing ? { ...BLANK, ...existing, pricePerKg: String(existing.pricePerKg) } : BLANK} id={id} />
}

function ProductForm({ initial, id }) {
  const [v, setV, draft] = useDraft(`saamvy-draft-product-${id || 'new'}`, initial, ['image'])
  const [img, setImg] = useState(undefined) // undefined = unchanged
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const fe = useFieldErrors(checkProduct, v)
  const set = (k) => (e) => { setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); fe.clear(k) }
  const pick = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try { setImg(await shrink(file)) } catch { toast('That photo could not be opened. Pick a JPG, PNG or WebP file.', 'warn') }
  }
  const submit = async (e) => {
    e.preventDefault()
    const found = fe.all()
    if (Object.keys(found).length) return document.getElementById(`pf-${Object.keys(found)[0]}`)?.focus()
    setBusy(true)
    try {
      await api.saveProduct({ ...v, id: id || undefined, pricePerKg: Number(v.pricePerKg), image: img })
      draft.clear()
      toast(id ? `${v.name} saved` : `${v.name} added`)
      go('admin-products')
    } catch (ex) { toast(failText(ex), 'warn') } finally { setBusy(false) }
  }
  const preview = img !== undefined ? img : productImage(initial)
  const text = (k, label, opts = {}) => (
    <Field id={`pf-${k}`} label={label} err={fe.errs[k]} optional={opts.optional} hint={opts.hint}>
      {opts.area
        ? <textarea id={`pf-${k}`} rows={2} value={v[k]} onChange={set(k)} />
        : <input id={`pf-${k}`} type={opts.type || 'text'} inputMode={opts.inputMode} min={opts.min} step={opts.step} value={v[k]}
            onChange={set(k)} onBlur={fe.blur(k)} aria-invalid={fe.errs[k] ? 'true' : undefined} aria-describedby={fe.errs[k] ? `pf-${k}-e` : undefined} />}
    </Field>
  )
  return (
    <div className="formpage">
      <PageHead title={id ? `Edit ${initial.name}` : 'Add product'} back={<a className="backlink" href="#admin-products"><ArrowLeftIcon /> Back to products</a>} />
      <DraftNote draft={draft} />
      <form onSubmit={submit} noValidate className="form">
        <p className="muted small">Fields are required unless marked optional.</p>
        <div className="f">
          <span className="f__label" id="pf-photo-l">Photo <span className="f__opt">(optional)</span></span>
          <div className="photo">
            <div className="photo__img">{preview ? <img src={preview} alt="" /> : <span>No photo</span>}</div>
            <label className="b b--quiet photo__btn">Choose photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="sr" aria-labelledby="pf-photo-l" /></label>
          </div>
        </div>
        {text('name', 'Name in English')}
        <div className="f2">{text('nameMl', 'Name in Malayalam', { optional: true })}{text('nameHi', 'Name in Hindi', { optional: true })}</div>
        {text('description', 'Description in English', { area: true, optional: true })}
        {text('descriptionMl', 'Description in Malayalam', { area: true, optional: true, hint: 'Empty Malayalam or Hindi fields show the English text in that language.' })}
        {text('descriptionHi', 'Description in Hindi', { area: true, optional: true })}
        {text('pricePerKg', 'Price per kg (₹)', { type: 'number', inputMode: 'decimal', min: 0, step: 1 })}
        <label className="switch"><input type="checkbox" checked={v.active} onChange={set('active')} /><span>Show on website</span></label>
        <div className="form__bar">
          <a className="b b--quiet" href="#admin-products">Cancel</a>
          <button className="b b--primary" type="submit" aria-busy={busy}>{busy ? 'Saving…' : id ? 'Save product' : 'Add product'}</button>
        </div>
      </form>
    </div>
  )
}

// ---------------- Entry log (list) + activity ----------------

function Entries() {
  const [tab, setTab] = useState('entries')
  const entries = useLoad(() => api.entryLog({ limit: 1000 }), [])
  const acts = useLoad(() => api.activity({ limit: 400 }), [])
  const [q, setQ] = useState('')
  const [more, setMore] = useState(40)
  const [del, setDel] = useState(null)
  const toast = useToast()
  const all = entries.data || []
  const needle = q.trim().toLowerCase()
  const shown = all.filter((x) => !needle || [x.productName, x.buyer, x.destination, `#${x.id}`].join(' ').toLowerCase().includes(needle))
  const pg = usePaged(shown, 25)

  const remove = async () => {
    try { await api.deleteSale(del.id) } catch (e) { return toast(failText(e), 'warn') }
    toast(`Entry #${del.id} deleted`)
    setDel(null)
    entries.reload(); acts.reload()
  }

  return (
    <>
      <PageHead title="Entry log" intro="Sales keyed in by hand, newest first. Every add, edit and delete is recorded.">
        <a className="b b--primary" href="#admin-entry-new">Add sales entry</a>
      </PageHead>
      <Tabs label="Log" tabs={[['entries', 'Sales entries'], ['activity', 'Activity']]} value={tab} onChange={setTab} />
      {tab === 'entries' && (
        <div role="tabpanel" aria-labelledby="tab-entries">
          <div className="toolbar"><SearchField id="el-q" value={q} onChange={setQ} hint="Gulf Fresh" /></div>
          {entries.error && !entries.data && <LoadError what="The entry log" onRetry={entries.reload} />}
          {!entries.data && !entries.error && <Skeleton kpis={0} card={false} rows={8} />}
          {entries.data && (
            <div className="tblwrap">
              {!shown.length ? (
                q ? <EmptyState title={`No entries match “${q}”.`} body="Search by product, buyer, destination or entry number."
                      action={<button type="button" className="b b--primary" onClick={() => setQ('')}>Clear search</button>} />
                  : <EmptyState title="No sales entries yet." body="Add each sale here and it shows in the reports and the partner's own report."
                      action={<a className="b b--primary" href="#admin-entry-new">Add sales entry</a>} />
              ) : (
                <div className="scroll">
                  <table className="tbl stack">
                    <thead><tr><th>Entered</th><th>Sale date</th><th>Product</th><th>Buyer</th><th className="n">Qty</th><th className="n">Amount</th><th>By</th><th><span className="sr">Actions</span></th></tr></thead>
                    <tbody>
                      {pg.rows.map((x) => (
                        <tr key={x.id}>
                          <td>{stamp(x.createdAt)}{x.updatedAt && <span className="muted"> · edited {stamp(x.updatedAt)}</span>}</td>
                          <td>{day(x.date)}</td>
                          <td>{x.productName}</td>
                          <td>{x.buyer}</td>
                          <td className="n">{kg(x.qtyKg)}</td>
                          <td className="n">{inr(x.amount)}</td>
                          <td className="muted">{x.createdBy}</td>
                          <td className="act">
                            <a className="b b--quiet b--sm" href={`#admin-entry-${x.id}`} aria-label={`Edit entry ${x.id}`}>Edit</a>
                            <button className="b b--quiet b--sm b--dangertext" onClick={() => setDel(x)} aria-label={`Delete entry ${x.id}`}>Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Pager {...pg} />
            </div>
          )}
        </div>
      )}
      {tab === 'activity' && (
        <div role="tabpanel" aria-labelledby="tab-activity">
          {acts.error && !acts.data && <LoadError what="The activity log" onRetry={acts.reload} />}
          {acts.data && (
            <>
              <ol className="feed">
                {acts.data.slice(0, more).map((a) => (
                  <li key={a.id}>
                    <span><strong>{a.action}</strong> · {a.detail}</span>
                    <span className="muted">{a.actor}</span>
                    <time>{stamp(a.at)}</time>
                  </li>
                ))}
              </ol>
              {acts.data.length > more && <button type="button" className="b b--quiet loadmore" onClick={() => setMore((m) => m + 40)}>Load more activity</button>}
            </>
          )}
        </div>
      )}
      <Dialog open={!!del} title={`Delete entry #${del?.id}?`} onClose={() => setDel(null)}
        actions={<><button className="b b--quiet" data-autofocus onClick={() => setDel(null)}>Cancel</button><button className="b b--danger" onClick={remove}>Delete entry</button></>}>
        <p>{del && `${del.productName}, ${kg(del.qtyKg)} for ${del.buyer} on ${day(del.date)} (${inr(del.amount)}).`} It leaves every report. The delete stays in the activity log.</p>
      </Dialog>
    </>
  )
}

// ---------------- Sales entry form (page) ----------------

const checkSale = (v) => {
  const e = {}
  if (!v.date) e.date = 'Pick the sale date.'
  else if (v.date > today()) e.date = 'Pick today or an earlier date. Future sales cannot be logged.'
  if (!v.productId) e.productId = 'Pick a product.'
  if (!v.buyer.trim()) e.buyer = 'Enter who bought it, so the report shows the buyer.'
  if (!(Number(v.qtyKg) > 0)) e.qtyKg = 'Enter a quantity above 0, like 250.'
  if (!(Number(v.ratePerKg) > 0)) e.ratePerKg = 'Enter a rate above 0, like 320.'
  return e
}

function SaleFormPage({ id }) {
  const lists = usePickLists()
  const entries = useLoad(() => (id ? api.entryLog({ limit: 5000 }) : Promise.resolve([])), [id])
  if (!lists.ready || (id && !entries.data)) {
    return lists.error || entries.error
      ? <LoadError what="The entry form" onRetry={() => { lists.reload(); entries.reload() }} />
      : <Skeleton kpis={0} />
  }
  const existing = id ? entries.data.find((x) => x.id === id) : null
  if (id && !existing) return <EmptyState title={`Entry #${id} no longer exists.`} body="It may have been deleted." action={<a className="b b--primary" href="#admin-entries">Go to the entry log</a>} />
  return <SaleForm key={id || 'new'} id={id} existing={existing} lists={lists} />
}

function SaleForm({ id, existing, lists }) {
  const products = lists.products.filter((p) => p.active || p.id === existing?.productId)
  // An old sale keeps its product after the product is deleted.
  if (existing && !products.some((p) => p.id === existing.productId)) products.push({ id: existing.productId, name: `${existing.productName} (deleted)` })
  // Default the product and rate to the last one used, so repeat entries are quick.
  let last = null
  try { last = JSON.parse(localStorage.getItem('saamvy-last-entry') || 'null') } catch { /* ignore */ }
  const firstProduct = products.find((p) => p.id === last?.productId) || products[0]
  const initial = existing ? {
    date: existing.date, productId: String(existing.productId), partnerId: existing.partnerId ? String(existing.partnerId) : '',
    buyer: existing.buyer, channel: existing.channel, qtyKg: String(existing.qtyKg), ratePerKg: String(existing.ratePerKg),
    destination: existing.destination || '', note: existing.note || '',
  } : {
    date: today(), productId: String(firstProduct?.id || ''), partnerId: '', buyer: '', channel: last?.channel || 'wholesale',
    qtyKg: '', ratePerKg: String(firstProduct?.pricePerKg || ''), destination: '', note: '',
  }
  const [v, setV, draft] = useDraft(`saamvy-draft-entry-${id || 'new'}`, initial)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const fe = useFieldErrors(checkSale, v)
  const set = (k) => (e) => {
    const val = e.target.value
    const next = { ...v, [k]: val }
    if (k === 'productId' && !id) next.ratePerKg = String(products.find((p) => String(p.id) === val)?.pricePerKg || v.ratePerKg)
    if (k === 'partnerId') { next.buyer = val ? lists.partners.find((p) => String(p.id) === val)?.company || '' : ''; fe.clear('buyer') }
    setV(next)
    fe.clear(k)
  }
  const amount = (Number(v.qtyKg) || 0) * (Number(v.ratePerKg) || 0)
  const submit = async (e) => {
    e.preventDefault()
    const found = fe.all()
    if (Object.keys(found).length) return document.getElementById(`sf-${Object.keys(found)[0]}`)?.focus()
    setBusy(true)
    try {
      if (id) { await api.updateSale(id, v); toast(`Entry #${id} saved`) }
      else {
        const row = await api.createSale(v)
        toast(`Entry #${row?.id ?? ''} added`)
        try { localStorage.setItem('saamvy-last-entry', JSON.stringify({ productId: Number(v.productId), channel: v.channel })) } catch { /* ignore */ }
      }
      draft.clear()
      go('admin-entries')
    } catch (ex) { toast(failText(ex), 'warn') } finally { setBusy(false) }
  }
  const inp = (k) => ({ id: `sf-${k}`, value: v[k], onChange: set(k), onBlur: fe.blur(k), 'aria-invalid': fe.errs[k] ? 'true' : undefined, 'aria-describedby': fe.errs[k] ? `sf-${k}-e` : undefined })
  return (
    <div className="formpage">
      <PageHead title={id ? `Edit entry #${id}` : 'Add sales entry'} back={<a className="backlink" href="#admin-entries"><ArrowLeftIcon /> Back to the entry log</a>} />
      <DraftNote draft={draft} />
      <form onSubmit={submit} noValidate className="form">
        <p className="muted small">Fields are required unless marked optional.</p>
        <div className="f2">
          <Field id="sf-date" label="Sale date" err={fe.errs.date}><input type="date" max={today()} {...inp('date')} /></Field>
          <Field id="sf-channel" label="Channel"><select {...inp('channel')}>{Object.entries(CHANNELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        </div>
        <Field id="sf-productId" label="Product" err={fe.errs.productId}><select {...inp('productId')}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field id="sf-partnerId" label="Partner" optional hint="Pick a partner and the sale shows in their own report.">
          <select {...inp('partnerId')}>
            <option value="">No partner (direct buyer)</option>
            {lists.partners.filter((p) => p.enabled || String(p.id) === v.partnerId).map((p) => <option key={p.id} value={p.id}>{p.company}</option>)}
          </select>
        </Field>
        <Field id="sf-buyer" label="Buyer" err={fe.errs.buyer}><input autoComplete="organization" {...inp('buyer')} /></Field>
        <div className="f2">
          <Field id="sf-qtyKg" label="Quantity (kg)" err={fe.errs.qtyKg}><input type="number" inputMode="decimal" min="0" step="any" {...inp('qtyKg')} /></Field>
          <Field id="sf-ratePerKg" label="Rate per kg (₹)" err={fe.errs.ratePerKg}><input type="number" inputMode="decimal" min="0" step="any" {...inp('ratePerKg')} /></Field>
        </div>
        <p className="sum">Amount <strong>{inr(amount)}</strong></p>
        <Field id="sf-destination" label="Destination" optional><input {...inp('destination')} /></Field>
        <Field id="sf-note" label="Note" optional><textarea rows={2} {...inp('note')} /></Field>
        <div className="form__bar">
          <a className="b b--quiet" href="#admin-entries">Cancel</a>
          <button className="b b--primary" type="submit" aria-busy={busy}>{busy ? 'Saving…' : id ? 'Save entry' : 'Add entry'}</button>
        </div>
      </form>
    </div>
  )
}
