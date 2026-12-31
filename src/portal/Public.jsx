// Sign in, password reset and the "request to become a partner" page. Partner-facing, so in all three languages.
import { useState } from 'react'
import { useLang } from '../i18n/lang.jsx'
import { Logo, LangSwitch } from '../components/Top.jsx'
import { api, DEMO, DEMO_ADMIN } from '../data/api.js'
import { DraftNote, useAuth, useDraft, go } from './ui.jsx'
import { ArrowLeftIcon, CheckIcon } from '../components/bits.jsx'
import heroWide from '../assets/hero.webp'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function AuthShell({ children, wide }) {
  const { t } = useLang()
  return (
    <div className="ashell">
      <img className="ashell__bg" src={heroWide} alt="" aria-hidden="true" />
      <header className="ashell__top">
        <Logo />
        <div className="ashell__end">
          <LangSwitch />
          <a className="ashell__back" href="#top"><ArrowLeftIcon /> {t.portal.back}</a>
        </div>
      </header>
      <main className={'ashell__main' + (wide ? ' is-wide' : '')} id="main">{children}</main>
    </div>
  )
}

export function Login() {
  const { t } = useLang()
  const L = t.portal.signIn
  const { setUser } = useAuth()
  const [v, setV] = useState({ email: '', password: '' })
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!v.email.trim() || !v.password) return setErr('required')
    setBusy(true)
    setErr('')
    try {
      const u = await api.login(v)
      setUser(u)
      go(u.role === 'admin' ? 'admin' : 'partner')
    } catch (ex) {
      setErr(L.errors[ex.code] ? ex.code : 'error')
    } finally {
      setBusy(false)
    }
  }
  const fill = (email, password) => { setV({ email, password }); setErr('') }

  return (
    <AuthShell>
      <div className="acard">
        <h1>{L.title}</h1>
        <p className="acard__intro">{L.intro}</p>
        <form onSubmit={submit} noValidate className="aform">
          <div className="afield">
            <label htmlFor="li-email">{L.email}</label>
            <input id="li-email" type="email" autoComplete="username" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
          </div>
          <div className="afield">
            <label htmlFor="li-pw">{L.password}</label>
            <div className="afield__pw">
              <input id="li-pw" type={show ? 'text' : 'password'} autoComplete="current-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
              <button type="button" className="afield__eye" onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? L.hide : L.show}</button>
            </div>
          </div>
          {err && <p className="aerr" role="alert">{L.errors[err]}</p>}
          <button className="btn btn--gold" type="submit" aria-busy={busy}>{busy ? L.busy : L.submit}</button>
        </form>
        <p className="acard__alt"><a href="#forgot-password">{L.forgot}</a></p>
        <p className="acard__alt">{L.noAccount} <a href="#become-partner">{t.portal.apply}</a></p>
      </div>
      {DEMO && (
        <aside className="demo-logins" aria-label="Demo logins">
          <p><strong>Demo logins</strong> · sample accounts for this preview</p>
          <ul>
            <li><span>Admin</span><code>{DEMO_ADMIN.email}</code><code>{DEMO_ADMIN.password}</code><button type="button" onClick={() => fill(DEMO_ADMIN.email, DEMO_ADMIN.password)} aria-label="Fill in the admin demo login">Use</button></li>
            <li><span>Partner</span><code>gulffresh@example.com</code><code>partner-demo</code><button type="button" onClick={() => fill('gulffresh@example.com', 'partner-demo')} aria-label="Fill in the partner demo login">Use</button></li>
            <li><span>Pending</span><code>alnoor@example.com</code><code>partner-demo</code><button type="button" onClick={() => fill('alnoor@example.com', 'partner-demo')} aria-label="Fill in the pending request demo login">Use</button></li>
          </ul>
        </aside>
      )}
    </AuthShell>
  )
}

export function ForgotPassword() {
  const { t } = useLang()
  const F = t.portal.forgot
  const [email, setEmail] = useState('')
  const [err, setErr] = useState('')
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!email.trim()) return setErr(F.required)
    if (!EMAIL.test(email.trim())) return setErr(F.emailBad)
    setBusy(true)
    setErr('')
    try { setRes(await api.requestPasswordReset(email.trim())) } catch { setErr(F.error) } finally { setBusy(false) }
  }

  return (
    <AuthShell>
      <div className="acard">
        <h1>{F.title}</h1>
        {res ? (
          <div className="adone" role="status">
            <span className="enq__check" aria-hidden="true"><CheckIcon /></span>
            <p>{F.sent}</p>
            {res.demoLink && <p className="astatus__msg">{F.demo} <a href={res.demoLink}>{F.demoLink}</a></p>}
            <a className="btn btn--ghost-dark" href="#login">{F.back}</a>
          </div>
        ) : (
          <>
            <p className="acard__intro">{F.intro}</p>
            <form onSubmit={submit} noValidate className="aform">
              <div className={'afield' + (err ? ' is-bad' : '')}>
                <label htmlFor="fp-email">{F.email}</label>
                <input id="fp-email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr('') }}
                  aria-invalid={err ? 'true' : undefined} aria-describedby={err ? 'fp-email-e' : undefined} />
                {err && <p className="aerr" id="fp-email-e" role="alert">{err}</p>}
              </div>
              <button className="btn btn--gold" type="submit" aria-busy={busy}>{busy ? F.busy : F.submit}</button>
            </form>
            <p className="acard__alt"><a href="#login">{F.back}</a></p>
          </>
        )}
      </div>
    </AuthShell>
  )
}

export function ResetPassword({ route }) {
  const { t } = useLang()
  const R = t.portal.reset
  const [, uid = '', token = ''] = route.split('/')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState('')
  const [state, setState] = useState('idle') // idle | saving | done

  const submit = async (e) => {
    e.preventDefault()
    if (state === 'saving') return
    if (!pw) return setErr('required')
    if (pw.length < 8) return setErr('short')
    setState('saving')
    setErr('')
    try {
      await api.resetPassword({ uid, token, password: pw })
      setState('done')
    } catch (ex) {
      setErr(R.errors[ex.code] ? ex.code : 'error')
      setState('idle')
    }
  }

  return (
    <AuthShell>
      <div className="acard">
        <h1>{R.title}</h1>
        {state === 'done' ? (
          <div className="adone" role="status">
            <span className="enq__check" aria-hidden="true"><CheckIcon /></span>
            <p>{R.done}</p>
            <a className="btn btn--gold" href="#login">{R.signIn}</a>
          </div>
        ) : (
          <>
            <p className="acard__intro">{R.intro}</p>
            <form onSubmit={submit} noValidate className="aform">
              <div className={'afield' + (err && err !== 'invalid_link' ? ' is-bad' : '')}>
                <label htmlFor="rp-pw">{R.password}</label>
                <div className="afield__pw">
                  <input id="rp-pw" type={show ? 'text' : 'password'} autoComplete="new-password" value={pw} onChange={(e) => { setPw(e.target.value); setErr('') }}
                    aria-invalid={err && err !== 'invalid_link' ? 'true' : undefined} aria-describedby={err ? 'rp-pw-h rp-pw-e' : 'rp-pw-h'} />
                  <button type="button" className="afield__eye" onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? t.portal.signIn.hide : t.portal.signIn.show}</button>
                </div>
                <small id="rp-pw-h" className="afield__hint">{R.hint}</small>
              </div>
              {err && (
                <p className="aerr" id="rp-pw-e" role="alert">
                  {R.errors[err]}{err === 'invalid_link' && <> <a href="#forgot-password">{R.again}</a></>}
                </p>
              )}
              <button className="btn btn--gold" type="submit" aria-busy={state === 'saving'}>{state === 'saving' ? R.busy : R.submit}</button>
            </form>
          </>
        )}
      </div>
    </AuthShell>
  )
}

const EMPTY = { company: '', contact: '', email: '', phone: '', city: '', country: 'India', type: 'agent', message: '', password: '' }

export function BecomePartner() {
  const { t } = useLang()
  const R = t.portal.req
  const [v, setV, draft] = useDraft('saamvy-draft-partner-request', EMPTY, ['password'])
  const [errs, setErrs] = useState({})
  const [state, setState] = useState('idle') // idle | sending | done | error | exists

  const check = (x) => {
    const e = {}
    for (const k of ['company', 'contact', 'email', 'phone', 'city', 'country']) if (!x[k].trim()) e[k] = R.required
    if (!e.email && !EMAIL.test(x.email.trim())) e.email = R.emailBad
    if (x.password.length < 8) e.password = R.pwShort
    return e
  }
  const set = (k) => (e) => {
    const next = { ...v, [k]: e.target.value }
    setV(next)
    if (errs[k]) setErrs((p) => ({ ...p, [k]: '' }))
  }
  const blur = (k) => () => setErrs((p) => ({ ...p, [k]: check(v)[k] }))

  const submit = async (e) => {
    e.preventDefault()
    const found = check(v)
    setErrs(found)
    const first = Object.keys(EMPTY).find((k) => found[k])
    if (first) return document.getElementById(`bp-${first}`)?.focus()
    if (state === 'sending') return
    setState('sending')
    try {
      await api.requestPartner(v)
      draft.clear()
      setState('done')
    } catch (ex) {
      if (ex.fields?.password) { // too easy to guess: only the server can tell
        setErrs({ password: t.portal.reset.errors.weak })
        setState('idle')
        return document.getElementById('bp-password')?.focus()
      }
      setState(ex.code === 'exists' ? 'exists' : 'error')
    }
  }

  const field = (k, type = 'text', ac = 'off', full = false) => (
    <div className={'afield' + (errs[k] ? ' is-bad' : '') + (full ? ' afield--full' : '')} key={k}>
      <label htmlFor={`bp-${k}`}>{R[k]}</label>
      <input id={`bp-${k}`} type={type} autoComplete={ac} value={v[k]} onChange={set(k)} onBlur={blur(k)}
        aria-invalid={errs[k] ? 'true' : undefined} aria-describedby={errs[k] ? `bp-${k}-e` : k === 'password' ? 'bp-pw-h' : undefined} />
      {k === 'password' && <small id="bp-pw-h" className="afield__hint">{R.passwordHint}</small>}
      {errs[k] && <p className="aerr" id={`bp-${k}-e`}>{errs[k]}</p>}
    </div>
  )

  return (
    <AuthShell wide>
      <div className="acard acard--wide">
        <h1>{R.title}</h1>
        <p className="acard__intro">{R.intro}</p>
        {state !== 'done' && <DraftNote draft={draft} text={R.draft} discardLabel={R.discard} />}
        {state === 'done' ? (
          <div className="adone" role="status">
            <span className="enq__check" aria-hidden="true"><CheckIcon /></span>
            <h2>{R.doneTitle}</h2>
            <p>{R.doneBody}</p>
            <a className="btn btn--ghost-dark" href="#top">{t.portal.back}</a>
          </div>
        ) : (
          <form className="aform aform--grid" onSubmit={submit} noValidate>
            <p className="afield--full afield__hint">{R.requiredNote}</p>
            {field('company', 'text', 'organization')}
            {field('contact', 'text', 'name')}
            {field('email', 'email', 'email')}
            {field('phone', 'tel', 'tel')}
            {field('city', 'text', 'address-level2')}
            {field('country', 'text', 'country-name')}
            <div className="afield">
              <label htmlFor="bp-type">{R.type}</label>
              <select id="bp-type" value={v.type} onChange={set('type')}>
                {Object.entries(R.types).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </div>
            {field('password', 'password', 'new-password')}
            <div className="afield afield--full">
              <label htmlFor="bp-message">{R.message} <span className="afield__opt">{R.optional}</span></label>
              <textarea id="bp-message" rows={3} value={v.message} onChange={set('message')} aria-describedby="bp-message-h" />
              <small id="bp-message-h" className="afield__hint">{R.messageHint}</small>
            </div>
            {state === 'exists' && <p className="aerr afield--full" role="alert">{R.exists}</p>}
            {state === 'error' && <p className="aerr afield--full" role="alert">{R.failed}</p>}
            <div className="afield--full">
              <button className="btn btn--gold" type="submit" aria-busy={state === 'sending'}>{state === 'sending' ? R.busy : R.submit}</button>
            </div>
          </form>
        )}
      </div>
      <StatusCheck />
    </AuthShell>
  )
}

function StatusCheck() {
  const { t } = useLang()
  const R = t.portal.req
  const [email, setEmail] = useState('')
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!EMAIL.test(email.trim())) return setRes({ status: 'bad' })
    setBusy(true)
    try { setRes(await api.requestStatus(email.trim())) } catch { setRes({ status: 'failed' }) } finally { setBusy(false) }
  }
  return (
    <section className="acard acard--wide astatus" aria-labelledby="st-h">
      <h2 id="st-h">{R.statusTitle}</h2>
      <p className="acard__intro">{R.statusIntro}</p>
      <form className="astatus__row" onSubmit={submit} noValidate>
        <div className="afield">
          <label htmlFor="st-email">{R.statusEmail}</label>
          <input id="st-email" type="email" autoComplete="email" placeholder="name@company.com" value={email} onChange={(e) => { setEmail(e.target.value); setRes(null) }} />
        </div>
        <button type="submit" className="btn btn--navy" aria-busy={busy}>{R.statusBtn}</button>
      </form>
      {res && (
        <p className={`astatus__msg is-${res.status}`} role="status">
          {res.status === 'bad' ? R.emailBad : res.status === 'failed' ? R.failed : R.status[res.status]}
          {res.status === 'rejected' && res.reason ? ` ${res.reason}` : ''}
          {res.status === 'approved' && <> <a href="#login">{t.portal.login}</a></>}
        </p>
      )}
    </section>
  )
}
