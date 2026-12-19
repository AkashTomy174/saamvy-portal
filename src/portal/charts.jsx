// Small hand-made charts for the portals: daily bars, ranked bars and the channel split.
// One y-axis, thin marks, values in text colour, hover and focus tooltips.
import { useEffect, useRef, useState } from 'react'
import { day, inr, inrShort } from '../lib/format.js'

function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(640)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.floor(e.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

function niceMax(v) {
  if (v <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}

// Sales per day as columns. Every column is a hover and keyboard target.
export function DailyBars({ data, label = 'Sales by day', valueKey = 'amount', fmt = inr, fmtShort = inrShort }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const h = 220
  const pad = { l: 52, r: 8, t: 12, b: 26 }
  const iw = w - pad.l - pad.r
  const ih = h - pad.t - pad.b
  const max = niceMax(Math.max(0, ...data.map((d) => d[valueKey])))
  const step = iw / Math.max(1, data.length)
  const bw = Math.max(2, Math.min(28, step - 2))
  const ticks = [0, max / 2, max]
  const every = Math.ceil(data.length / Math.max(2, Math.floor(iw / 64)))
  const hd = hover != null ? data[hover] : null
  return (
    <div className="chart" ref={ref}>
      <svg width={w} height={h} role="img" aria-label={label} onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => {
          const y = pad.t + ih - (t / max) * ih
          return (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={y} y2={y} className="chart__grid" />
              <text x={pad.l - 8} y={y + 4} textAnchor="end" className="chart__tick">{fmtShort(t)}</text>
            </g>
          )
        })}
        {data.map((d, i) => {
          const v = d[valueKey]
          const bh = (v / max) * ih
          const x = pad.l + i * step + (step - bw) / 2
          const y = pad.t + ih - bh
          const r = Math.min(4, bw / 2, bh)
          return (
            <g key={d.date}>
              {bh > 0 && (
                <path
                  className={'chart__bar' + (hover === i ? ' is-on' : '')}
                  d={`M${x},${pad.t + ih} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${pad.t + ih} Z`}
                />
              )}
              <rect
                x={pad.l + i * step} y={pad.t} width={step} height={ih} fill="transparent" tabIndex={0}
                aria-label={`${day(d.date)}: ${fmt(v)}`}
                onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
              />
              {i % every === 0 && (
                <text x={pad.l + i * step + step / 2} y={h - 8} textAnchor="middle" className="chart__tick">{day(d.date, false)}</text>
              )}
            </g>
          )
        })}
        <line x1={pad.l} x2={w - pad.r} y1={pad.t + ih} y2={pad.t + ih} className="chart__base" />
      </svg>
      {hd && (
        <div className="chart__tip" style={{ left: Math.min(w - 150, Math.max(0, pad.l + hover * step + step / 2 - 70)) }}>
          <strong>{fmt(hd[valueKey])}</strong>
          <span>{day(hd.date)}</span>
          {hd.qtyKg != null && valueKey === 'amount' && <span>{new Intl.NumberFormat('en-IN').format(hd.qtyKg)} kg</span>}
        </div>
      )}
    </div>
  )
}

// Ranked horizontal bars (by product, by partner). Plain HTML rows.
export function RankBars({ items, fmt = inr, sub, empty = 'No data' }) {
  const max = Math.max(0, ...items.map((i) => i.value))
  if (!items.length || max === 0) return <p className="muted">{empty}</p>
  return (
    <ul className="rank">
      {items.map((it) => (
        <li key={it.label} className="rank__row" tabIndex={0} title={`${it.label}: ${fmt(it.value)}`}>
          <div className="rank__head">
            <span className="rank__label">{it.label}</span>
            <span className="rank__val">{fmt(it.value)}{sub && it.sub != null && <small> · {sub(it.sub)}</small>}</span>
          </div>
          <div className="rank__track"><span style={{ width: `${(it.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

// Share of sales by channel: one stacked bar with a legend that carries the numbers.
const CH_COLORS = { export: 'var(--s1)', wholesale: 'var(--s2)', distribution: 'var(--s3)' }
export function ChannelSplit({ items, names }) {
  const total = items.reduce((a, i) => a + i.amount, 0)
  if (!total) return <p className="muted">No sales in this period.</p>
  return (
    <div className="split">
      <div className="split__bar" role="img" aria-label={items.map((i) => `${names[i.channel]} ${Math.round((i.amount / total) * 100)}%`).join(', ')}>
        {items.filter((i) => i.amount > 0).map((i) => (
          <span key={i.channel} style={{ width: `${(i.amount / total) * 100}%`, background: CH_COLORS[i.channel] }} title={`${names[i.channel]}: ${inr(i.amount)}`} />
        ))}
      </div>
      <ul className="split__legend">
        {items.map((i) => (
          <li key={i.channel}>
            <i style={{ background: CH_COLORS[i.channel] }} aria-hidden="true" />
            <span>{names[i.channel]}</span>
            <strong>{Math.round((i.amount / total) * 100)}%</strong>
            <small>{inr(i.amount)}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
