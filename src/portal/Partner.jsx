// Partner portal: the partner's own sales report, in English, Malayalam or Hindi.
import { useState } from 'react'
import { useLang } from '../i18n/lang.jsx'
import { LangSwitch } from '../components/Top.jsx'
import { BrandMark } from '../components/Brand.jsx'
import { api, DEMO } from '../data/api.js'
import { day, inr, inrShort, kg, num } from '../lib/format.js'
import { salesPdf } from '../lib/pdf.js'
import { saveFile } from '../lib/save.js'
import { DailyBars, RankBars } from './charts.jsx'
import { EmptyState, Kpi, RangePicker, Skeleton, go, useAuth, useLoad, useRange } from './ui.jsx'

const pick = (p, lang) => (lang === 'ml' ? p.nameMl : lang === 'hi' ? p.nameHi : '') || p.name

export default function Partner() {
  const { t, lang } = useLang()
  const D = t.portal.dash
  const { user, setUser } = useAuth()
  const r = useRange('month')
  const { data, loading, error, reload } = useLoad(() => api.mySales(r.range), [r.range.from, r.range.to])
  const products = useLoad(() => api.listProducts({}), [])
  const [pdf, setPdf] = useState('')

  const nameOf = (n) => {
    const p = (products.data || []).find((x) => x.name === n)
    return p ? pick(p, lang) : n
  }
  const signOut = async () => { await api.logout(); setUser(null); go('login') }

  const download = async () => {
    if (pdf === 'busy') return
    if (!data?.rows.length) { setPdf('none'); setTimeout(() => setPdf(''), 3500); return }
    setPdf('busy')
    let res
    try {
      const blob = await salesPdf({
        title: 'Partner sales report', scope: user.company, ...r.range, rows: data.rows, totals: data.totals, sample: DEMO,
        commissionLabel: 'Commission',
        columns: [
          { key: 'date', label: 'Date' }, { key: 'productName', label: 'Product' }, { key: 'destination', label: 'Destination' },
          { key: 'qty', label: 'Qty (kg)', num: true }, { key: 'rate', label: 'Rate / kg', num: true }, { key: 'amount', label: 'Amount', num: true },
        ],
      })
      res = await saveFile(`saamvy-${r.range.from}-to-${r.range.to}.pdf`, blob)
    } catch { res = 'unavailable' }
    setPdf(res === 'saved' ? 'done' : res === 'unavailable' ? 'no' : '')
    setTimeout(() => setPdf(''), 3500)
  }

  return (
    <div className="pportal">
      <header className="pbar">
        <a href="#top" className="side__logo" aria-label="Open the Saamvy website"><BrandMark size="sm" /><span className="side__role">{t.portal.partnerWord}</span></a>
        <div className="pbar__end">
          <LangSwitch className="langs--dark" />
          <span className="pbar__who">{user.company}</span>
          <button type="button" className="b b--quiet" onClick={signOut}>{D.signOut}</button>
        </div>
      </header>
      <main className="pportal__main" id="main">
        {DEMO && <p className="sample-note">Sample data for the demo.</p>}
        <header className="phead">
          <div>
            <p className="muted">{D.hello.replace('{name}', user.name)} · {D.status}{data && ` · ${D.rate.replace('{pct}', data.commissionPct)}`}</p>
            <h1>{D.title}</h1>
          </div>
          <div className="phead__actions">
            <button className="b b--primary" onClick={download} aria-busy={pdf === 'busy'}>
              {pdf === 'busy' ? D.pdfBusy : pdf === 'done' ? D.pdfDone : D.pdf}
            </button>
          </div>
        </header>
        {pdf === 'no' && <p className="aerr" role="status">{D.pdfNo}</p>}
        {pdf === 'none' && <p className="aerr" role="status">{D.empty}</p>}
        <div className="filters"><RangePicker r={r} labels={D} idBase="pp" /></div>
        {error && !data && <EmptyState title={D.loadErr} action={<button type="button" className="b b--primary" onClick={reload}>{D.retry}</button>} />}
        {!data && !error && <Skeleton />}
        {data && (
          <div className={loading ? 'is-loading' : ''}>
            <div className="kpis kpis--5">
              <Kpi label={D.commission} value={inr(data.totals.commission)} cur={data.totals.commission} prev={data.prevTotals.commission} vsLabel={D.vsPrev} noPrev={D.noPrev} />
              <Kpi label={D.sales} value={inr(data.totals.amount)} cur={data.totals.amount} prev={data.prevTotals.amount} vsLabel={D.vsPrev} noPrev={D.noPrev} />
              <Kpi label={D.qty} value={kg(data.totals.qtyKg)} cur={data.totals.qtyKg} prev={data.prevTotals.qtyKg} vsLabel={D.vsPrev} noPrev={D.noPrev} />
              <Kpi label={D.count} value={num(data.totals.count)} cur={data.totals.count} prev={data.prevTotals.count} vsLabel={D.vsPrev} noPrev={D.noPrev} />
              <Kpi label={D.avg} value={`${inr(data.totals.avgRate)} / kg`} />
            </div>
            <div className="cards">
              <section className="card card--wide">
                <h2>{D.byDay}</h2>
                <p className="card__sub">{day(data.from)} – {day(data.to)}</p>
                <DailyBars data={data.byDay} label={D.byDay} fmtShort={inrShort} />
              </section>
              <section className="card">
                <h2>{D.byProduct}</h2>
                <RankBars items={data.byProduct.map((p) => ({ label: nameOf(p.name), value: p.amount, sub: p.qtyKg }))} sub={kg} empty={D.empty} />
              </section>
            </div>
            {data.rows.length ? (
              <div className="scroll tblwrap">
                <table className="tbl stack">
                  <thead><tr><th>{D.table.date}</th><th>{D.table.product}</th><th>{D.table.dest}</th><th className="n">{D.table.qty}</th><th className="n">{D.table.rate}</th><th className="n">{D.table.amount}</th></tr></thead>
                  <tbody>
                    {data.rows.map((x) => (
                      <tr key={x.id}><td>{day(x.date)}</td><td>{nameOf(x.productName)}</td><td>{x.destination}</td><td className="n">{num(x.qtyKg)}</td><td className="n">{inr(x.ratePerKg)}</td><td className="n"><strong>{inr(x.amount)}</strong></td></tr>
                    ))}
                  </tbody>
                  <tfoot><tr><td>{D.total}</td><td /><td /><td className="n">{num(data.totals.qtyKg)}</td><td /><td className="n">{inr(data.totals.amount)}</td></tr></tfoot>
                </table>
              </div>
            ) : (
              <div className="tblwrap">
                <EmptyState title={D.empty} body={D.emptyBody}
                  action={r.preset !== 'month' ? <button type="button" className="b b--primary" onClick={() => r.setPreset('month')}>{D.longer}</button> : null} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
