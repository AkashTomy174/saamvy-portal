// Shared pieces for the admin panel and partner portal.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { change, rangeFor } from '../lib/format.js'
import { TrendIcon } from '../components/bits.jsx'

// ---------- auth ----------
export const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

// ---------- hash route ----------
export function useHash() {
  const read = () => {
    const raw = (location.hash || '').slice(1)
    try { return decodeURIComponent(raw) } catch { return raw } // a stray % in the address
  }
  const [hash, setHash] = useState(read)
  useEffect(() => {
    const on = () => setHash(read())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash
}
export const go = (name) => { location.hash = name }

// ---------- toast ----------
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastHost({ children }) {
  const [msg, setMsg] = useState(null)
  const timer = useRef(0)
  const show = useCallback((text, tone = 'ok') => {
    clearTimeout(timer.current)
    setMsg({ text, tone, id: Date.now() })
    timer.current = setTimeout(() => setMsg(null), 3600)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="toast-wrap" role="status" aria-live="polite">
        {msg && <div key={msg.id} className={`toast toast--${msg.tone}`}>{msg.text}</div>}
      </div>
    </ToastCtx.Provider>
  )
}

// What to tell the user when a save fails: the server's reason if it gave one.
export const failText = (e) => (e?.code && e.message && e.message !== e.code ? e.message : 'That did not work, and nothing was changed. Check your connection and try again.')

// ---------- dialog ----------
// Destructive confirmations only. Cancel (data-autofocus) gets focus first, Escape
// closes, Tab stays inside, focus returns to the button that opened it.
export function Dialog({ open, title, children, onClose, actions }) {
  const ref = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const el = ref.current
    ;(el?.querySelector('[data-autofocus]') || el)?.focus()
    const key = (e) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab' || !el) return
      const f = [...el.querySelectorAll('a[href],button:not([disabled]),input,select,textarea')]
      if (!f.length) return
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus() }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); prev?.focus?.() }
  }, [open])
  if (!open) return null
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-t" ref={ref} tabIndex={-1}>
        <h2 id="dlg-t">{title}</h2>
        <div className="dialog__body">{children}</div>
        <div className="dialog__actions">{actions}</div>
      </div>
    </div>
  )
}

// ---------- tabs (arrow keys move between tabs) ----------
export function Tabs({ tabs, value, onChange, label }) {
  const key = (e) => {
    const i = tabs.findIndex(([k]) => k === value)
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    const list = e.currentTarget // React clears it once this handler returns
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + d + tabs.length) % tabs.length
    onChange(tabs[n][0])
    requestAnimationFrame(() => list.querySelectorAll('[role=tab]')[n]?.focus())
  }
  return (
    <div className="tabs" role="tablist" aria-label={label} onKeyDown={key}>
      {tabs.map(([k, text, n]) => (
        <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={value === k} tabIndex={value === k ? 0 : -1}
          className={value === k ? 'is-on' : ''} onClick={() => onChange(k)}>
          {text}{n != null && <span className="tabs__n">{n}</span>}
        </button>
      ))}
    </div>
  )
}

// ---------- empty state, skeleton, pager, search ----------
export function EmptyState({ title, body, action }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {body && <span>{body}</span>}
      {action}
    </div>
  )
}

// Shown only when a load takes longer than 100 ms, in the shape of what is coming.
export function Skeleton({ kpis = 4, card = true, rows = 0 }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), 100); return () => clearTimeout(t) }, [])
  if (!show) return null
  return (
    <div className="skel" aria-busy="true" aria-label="Loading">
      {kpis > 0 && <div className="kpis">{Array.from({ length: kpis }, (_, i) => <div className="kpi skel__box" key={i} />)}</div>}
      {card && <div className="card skel__chart" />}
      {rows > 0 && <div className="tblwrap">{Array.from({ length: rows }, (_, i) => <div className="skel__row" key={i} />)}</div>}
    </div>
  )
}

export function Pager({ page, pages, total, size, onPage, noun = 'entries' }) {
  const from = total ? page * size + 1 : 0
  const to = Math.min(total, (page + 1) * size)
  return (
    <nav className="pager" aria-label="Pages">
      <span>{from}–{to} of {total} {noun}</span>
      <button type="button" className="b b--quiet" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous page</button>
      <button type="button" className="b b--quiet" disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>Next page</button>
    </nav>
  )
}

export function usePaged(items, size = 25) {
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(items.length / size))
  const p = Math.min(page, pages - 1)
  return { rows: items.slice(p * size, (p + 1) * size), page: p, pages, total: items.length, size, onPage: setPage }
}

// Visible "Search" label; "/" focuses it from anywhere on the page.
export function SearchField({ id, value, onChange, hint }) {
  const ref = useRef(null)
  useEffect(() => {
    const k = (e) => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName || '')) { e.preventDefault(); ref.current?.focus() }
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])
  return (
    <div className="search">
      <label htmlFor={id}>Search</label>
      <input ref={ref} id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={hint} />
      <kbd aria-hidden="true">/</kbd>
    </div>
  )
}

// ---------- drafts ----------
// Keeps an unfinished form in this browser so a refresh or a wrong click loses nothing.
// Fields named in `skip` (passwords) are never stored.
export function useDraft(key, initial, skip = []) {
  const [restored, setRestored] = useState(false)
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) { const d = JSON.parse(raw); setTimeout(() => setRestored(true)); return { ...initial, ...d } }
    } catch { /* storage blocked */ }
    return initial
  })
  useEffect(() => {
    const changed = Object.keys(initial).some((k) => !skip.includes(k) && value[k] !== initial[k])
    try {
      if (changed) {
        const keep = Object.fromEntries(Object.entries(value).filter(([k]) => !skip.includes(k)))
        localStorage.setItem(key, JSON.stringify(keep))
      } else localStorage.removeItem(key)
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, value])
  const discard = () => { try { localStorage.removeItem(key) } catch { /* ignore */ } setValue(initial); setRestored(false) }
  const clear = () => { try { localStorage.removeItem(key) } catch { /* ignore */ } setRestored(false) }
  return [value, setValue, { restored, discard, clear }]
}

export function DraftNote({ draft, text = 'Draft restored from your last visit.', discardLabel = 'Discard draft' }) {
  if (!draft.restored) return null
  return (
    <p className="draftnote" role="status">{text} <button type="button" className="b b--link" onClick={draft.discard}>{discardLabel}</button></p>
  )
}

// ---------- time picker ----------
// 1 week / 1 month presets first, custom range behind them.
export function useRange(initial = 'week') {
  const [preset, setPreset] = useState(initial)
  const [custom, setCustom] = useState(() => rangeFor('month'))
  const range = rangeFor(preset, custom)
  return { preset, setPreset, custom, setCustom, range }
}

export function RangePicker({ r, labels = { period: 'Period', week: '1 week', month: '1 month', custom: 'Custom', from: 'From', to: 'To' }, idBase = 'rng' }) {
  return (
    <div className="range">
      <div className="seg" role="group" aria-label={labels.period}>
        {['week', 'month', 'custom'].map((p) => (
          <button key={p} type="button" className={r.preset === p ? 'is-on' : ''} aria-pressed={r.preset === p} onClick={() => r.setPreset(p)}>
            {labels[p]}
          </button>
        ))}
      </div>
      {r.preset === 'custom' && (
        <div className="range__custom">
          <label htmlFor={`${idBase}-from`}>{labels.from}</label>
          <input id={`${idBase}-from`} type="date" value={r.custom.from} max={r.custom.to} onChange={(e) => r.setCustom((c) => ({ ...c, from: e.target.value }))} />
          <label htmlFor={`${idBase}-to`}>{labels.to}</label>
          <input id={`${idBase}-to`} type="date" value={r.custom.to} min={r.custom.from} onChange={(e) => r.setCustom((c) => ({ ...c, to: e.target.value }))} />
        </div>
      )}
    </div>
  )
}

// ---------- stat tile ----------
export function Kpi({ label, value, cur, prev, vsLabel = 'vs previous period', noPrev = 'no sales in the previous period' }) {
  const c = change(cur, prev)
  return (
    <div className="kpi">
      <span className="kpi__label">{label}</span>
      <strong className="kpi__value">{value}</strong>
      {prev !== undefined && (
        <span className={'kpi__delta' + (c == null ? '' : c >= 0 ? ' is-up' : ' is-down')}>
          {c == null ? noPrev : <><TrendIcon up={c >= 0} /><span className="sr">{c >= 0 ? 'Up' : 'Down'}</span> {`${Math.abs(c * 100).toFixed(0)}% ${vsLabel}`}</>}
        </span>
      )}
    </div>
  )
}

// Keeps the last result on screen (dimmed) while new data loads.
export function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const tick = useRef(0)
  const run = useCallback(() => {
    const id = ++tick.current
    setState((s) => ({ ...s, loading: true }))
    fn().then(
      (data) => id === tick.current && setState({ data, loading: false, error: null }),
      (error) => id === tick.current && setState((s) => ({ ...s, loading: false, error })),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { run() }, [run])
  return { ...state, reload: run }
}
