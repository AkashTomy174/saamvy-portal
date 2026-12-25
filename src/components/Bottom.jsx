import { useState } from 'react'
import { useLang } from '../i18n/lang.jsx'
import { COMPANY, telHref, waHref, mailHref } from '../config.js'
import { submitEnquiry, validateEnquiry } from '../lib/enquiry.js'
import { Ornament, WhatsAppIcon, PhoneIcon, CheckIcon } from './bits.jsx'
import { Logo } from './Top.jsx'

// A WhatsApp or Call link. Until the client gives a number it shows a short note instead.
function ContactLink({ kind, className, label, note }) {
  const href = kind === 'wa' ? waHref('Hello Saamvy, I would like a quote.') : telHref()
  const [pending, setPending] = useState(false)
  const inner = <>{kind === 'wa' ? <WhatsAppIcon /> : <PhoneIcon />}<span>{label}</span></>
  if (href) {
    return <a className={className} href={href} target={kind === 'wa' ? '_blank' : undefined} rel="noopener">{inner}</a>
  }
  return (
    <span className="cl">
      <button type="button" className={className} onClick={() => setPending((p) => !p)} aria-describedby={pending ? `note-${kind}` : undefined}>{inner}</button>
      {pending && <span className="cl__note" id={`note-${kind}`} role="status">{note}</span>}
    </span>
  )
}

const EMPTY = { product: '', quantity: '', destination: '', contact: '' }

function EnquiryForm() {
  const { t, lang } = useLang()
  const f = t.contact.form
  const [v, setV] = useState(EMPTY)
  const [touched, setTouched] = useState({})
  const [errs, setErrs] = useState({})
  const [state, setState] = useState('idle') // idle | sending | done | error

  const msg = (k) => (errs[k] === 'contact' ? f.errContact : errs[k] ? f.errRequired : '')

  const change = (k) => (e) => {
    const next = { ...v, [k]: e.target.value }
    setV(next)
    if (errs[k]) setErrs((p) => ({ ...p, [k]: validateEnquiry(next)[k] }))
  }
  const blur = (k) => () => {
    setTouched((p) => ({ ...p, [k]: true }))
    setErrs((p) => ({ ...p, [k]: validateEnquiry(v)[k] }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const found = validateEnquiry(v)
    setErrs(found)
    setTouched({ product: true, quantity: true, destination: true, contact: true })
    const first = Object.keys(EMPTY).find((k) => found[k])
    if (first) { document.getElementById(`enq-${first}`)?.focus(); return }
    if (state === 'sending') return
    setState('sending')
    try {
      await submitEnquiry({ ...v, language: lang })
      setState('done')
    } catch {
      setState('error')
    }
  }

  if (state === 'done') {
    return (
      <div className="enq enq--done" role="status">
        <span className="enq__check" aria-hidden="true"><CheckIcon /></span>
        <h3>{f.okTitle}</h3>
        <p>{f.okBody}</p>
        <button type="button" className="btn btn--ghost" onClick={() => { setV(EMPTY); setTouched({}); setErrs({}); setState('idle') }}>{f.again}</button>
      </div>
    )
  }

  const fields = [
    ['product', f.product, f.productPh, 'text', 'off'],
    ['quantity', f.quantity, f.quantityPh, 'text', 'off'],
    ['destination', f.destination, f.destinationPh, 'text', 'country-name'],
    ['contact', f.contact, f.contactPh, 'text', 'email'],
  ]
  return (
    <form className="enq" onSubmit={submit} noValidate>
      {fields.map(([k, label, ph, type, ac]) => {
        const bad = touched[k] && errs[k]
        return (
          <div className={`field${bad ? ' is-bad' : ''}`} key={k}>
            <label htmlFor={`enq-${k}`}>{label}</label>
            <input
              id={`enq-${k}`} name={k} type={type} placeholder={ph} autoComplete={ac}
              value={v[k]} onChange={change(k)} onBlur={blur(k)}
              aria-invalid={bad ? 'true' : undefined}
              aria-describedby={bad ? `enq-${k}-err` : undefined}
              list={k === 'product' ? 'enq-products' : undefined}
            />
            {bad && <p className="field__err" id={`enq-${k}-err`}>{msg(k)}</p>}
          </div>
        )
      })}
      <datalist id="enq-products">
        {t.products.items.map((p) => <option key={p.t} value={p.t} />)}
      </datalist>
      {state === 'error' && <p className="field__err" role="alert">{f.errSend}</p>}
      <button type="submit" className="btn btn--gold" aria-busy={state === 'sending'}>
        {state === 'sending' ? f.sending : f.send}
      </button>
    </form>
  )
}

export function Contact() {
  const { t } = useLang()
  const c = t.contact
  const mail = mailHref()
  return (
    <section className="contact" id="contact">
      <div className="wrap">
        <div className="contact__box">
          <div className="contact__info">
            <h2 className="shead__title">{c.title}</h2>
            <Ornament />
            <dl className="facts">
              <div><dt>{c.office}</dt><dd>{c.officeVal}</dd></div>
              <div><dt>{c.phone}</dt><dd className={COMPANY.phone ? '' : 'ph'}>{COMPANY.phone || COMPANY.phonePlaceholder}</dd></div>
              <div><dt>{c.email}</dt><dd className={COMPANY.email ? '' : 'ph'}>{mail ? <a href={mail}>{COMPANY.email}</a> : COMPANY.emailPlaceholder}</dd></div>
            </dl>
            <div className="contact__btns">
              <ContactLink kind="wa" className="btn btn--gold btn--icon" label={c.whatsapp} note={c.pending} />
              <ContactLink kind="tel" className="btn btn--ghost btn--icon" label={c.call} note={c.pending} />
            </div>
          </div>
          <EnquiryForm />
        </div>
      </div>
    </section>
  )
}

export function Floaters() {
  const { t } = useLang()
  return (
    <div className="floaters">
      <ContactLink kind="wa" className="pill pill--gold" label={t.contact.whatsapp} note={t.contact.pending} />
      <ContactLink kind="tel" className="pill" label={t.contact.callShort} note={t.contact.pending} />
    </div>
  )
}

export function Footer() {
  const { t } = useLang()
  const L = t.footer.links
  const cols = [
    [t.footer.company, [['#about', L.about], ['#products', L.products], ['#process', L.process]]],
    [t.footer.servicesH, [['#svc-export', L.export], ['#svc-wholesale', L.wholesale], ['#svc-distribution', L.distribution]]],
    [t.footer.help, [['#faq', L.faq], ['#contact', L.contact], ['#contact', L.quote]]],
  ]
  return (
    <footer className="footer">
      <div className="wrap footer__top">
        <div className="footer__brand">
          <Logo size="lg" />
          <p>{t.footer.tagline}</p>
        </div>
        <div className="footer__cols">
          {cols.map(([h, links]) => (
            <nav key={h} aria-label={h}>
              <h3>{h}</h3>
              <ul>{links.map(([href, label]) => <li key={label}><a href={href}>{label}</a></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="wrap footer__bottom">
        <p>© SAAMVY MARINE EXPORT INTERNATIONAL LLP. {t.footer.rights}</p>
      </div>
    </footer>
  )
}
