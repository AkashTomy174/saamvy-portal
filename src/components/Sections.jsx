import { useEffect, useState } from 'react'
import { api } from '../data/api.js'
import { productImage } from '../portal/productImage.js'
import { useLang } from '../i18n/lang.jsx'
import { SectionHead, Ornament, Diamond } from './bits.jsx'
import { CraftNet, CraftWord } from './Deco.jsx'
import aboutImg from '../assets/about-tuna.jpg'
import svcExport from '../assets/svc-export.jpg'
import svcWholesale from '../assets/svc-wholesale.jpg'
import svcDistribution from '../assets/svc-distribution.jpg'
import pTuna from '../assets/p-tuna.jpg'
import pAyakoora from '../assets/p-ayakoora.jpg'
import pLobster from '../assets/p-lobster.jpg'
import pMass from '../assets/p-mass.jpg'


export function About() {
  const { t } = useLang()
  return (
    <section className="about sec sec--navy" id="about">
      <div className="wrap about__grid">
        <figure className="about__art">
          <img src={aboutImg} alt={t.about.imgAlt} width="1024" height="768" loading="lazy" />
        </figure>
        <div className="about__copy">
          <CraftWord word="കടൽ" className="about__word" />
          <h2 className="shead__title">{t.about.title}</h2>
          <Ornament />
          <p>{t.about.p1}</p>
          <p>{t.about.p2}</p>
          <a href="#services" className="textlink">{t.about.more}</a>
        </div>
      </div>
    </section>
  )
}

const SVC_IMG = [svcExport, svcWholesale, svcDistribution]
const SVC_ID = ['export', 'wholesale', 'distribution']

export function Services() {
  const { t } = useLang()
  return (
    <section className="sec sec--mist" id="services">
      <div className="wrap">
        <SectionHead title={t.services.title} intro={t.services.intro} />
        <div className="svcs">
          {t.services.items.map((s, i) => (
            <article className="svc" key={i} id={`svc-${SVC_ID[i]}`}>
              <div className="svc__img"><img src={SVC_IMG[i]} alt={s.alt} width="740" height="552" loading="lazy" /></div>
              <div className="svc__body">
                <h3 className="svc__title">{s.t}</h3>
                <span className="svc__rule" aria-hidden="true" />
                <p>{s.d}</p>
                <ul className="ticks">
                  {s.list.map((x, j) => <li key={j}><Diamond />{x}</li>)}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

// The product cards read the admin's product list, so adding, editing, hiding or
// deleting a product in the admin panel changes this section.
const pickLang = (p, lang, f) => (lang === 'ml' ? p[f + 'Ml'] : lang === 'hi' ? p[f + 'Hi'] : '') || p[f]

export function Products() {
  const { t, lang } = useLang()
  const [items, setItems] = useState(null)
  useEffect(() => { api.listProducts().then(setItems, () => setItems(null)) }, [])
  // Before the list loads (or if it fails) show the design's four products.
  const cards = items || t.products.items.map((p, i) => ({ id: i, name: p.t, description: p.d, image: [pTuna, pAyakoora, pLobster, pMass][i] }))
  return (
    <section className="sec sec--deep" id="products">
      <div className="wrap">
        <div className="shead-row">
          <SectionHead title={t.products.title} intro={t.products.intro} />
          <a href="#contact" className="btn btn--gold">{t.products.cta}</a>
        </div>
        <div className="prods">
          {cards.map((p) => {
            const img = items ? productImage(p) : p.image
            return (
              <article className="prod" key={p.id}>
                {img ? <img src={img} alt="" width="1408" height="768" loading="lazy" /> : <div className="prod__noimg" aria-hidden="true" />}
                <div className="prod__body">
                  <h3 className="prod__title">{items ? pickLang(p, lang, 'name') : p.name}</h3>
                  <span className="prod__rule" aria-hidden="true" />
                  <p>{items ? pickLang(p, lang, 'description') : p.description}</p>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function Process() {
  const { t } = useLang()
  return (
    <section className="sec sec--teal" id="process">
      <div className="wrap">
        <SectionHead title={t.process.title} />
        <ol className="steps">
          {t.process.steps.map((s, i) => (
            <li className="step" key={i}>
              <div className="step__head"><span className="step__num">{i + 1}</span><span className="step__line" aria-hidden="true" /></div>
              <h3 className="step__title">{s.t}</h3>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Reasons() {
  const { t } = useLang()
  return (
    <section className="sec sec--white">
      <div className="wrap">
        <SectionHead title={t.reasons.title} />
        <div className="reasons">
          {t.reasons.items.map((r, i) => (
            <article className="reason" key={i}>
              <h3 className="reason__title">{r.t}</h3>
              <p>{r.d}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Serve() {
  const { t } = useLang()
  return (
    <section className="sec sec--navy sec--serve">
      <div className="wrap">
        <SectionHead title={t.serve.title} />
        <div className="serve">
          {t.serve.items.map((s, i) => (
            <article className="who" key={i}>
              <Diamond />
              <h3 className="who__title">{s.t}</h3>
              <span className="who__rule" aria-hidden="true" />
              <p>{s.d}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Partner() {
  const { t } = useLang()
  return (
    <section className="partner">
      <div className="partner__rings" aria-hidden="true" />
      <CraftNet className="partner__net" />
      <div className="wrap partner__in">
        <div>
          <h2 className="partner__title">{t.partner.title}</h2>
          <p>{t.partner.body}</p>
        </div>
        <div className="partner__ctas">
          <a href="#become-partner" className="btn btn--navy">{t.portal.apply}</a>
          <a href="#contact" className="textlink textlink--dark">{t.partner.cta}</a>
        </div>
      </div>
    </section>
  )
}

export function Faq() {
  const { t } = useLang()
  const [open, setOpen] = useState(0)
  return (
    <section className="sec sec--mist" id="faq">
      <div className="wrap faq">
        <div className="faq__head">
          <h2 className="shead__title">{t.faq.title}</h2>
          <Ornament />
        </div>
        <div className="faq__list">
          {t.faq.items.map((f, i) => {
            const on = open === i
            return (
              <div className={`qa${on ? ' is-open' : ''}`} key={i}>
                <h3>
                  <button type="button" id={`faq-q${i}`} aria-expanded={on} aria-controls={`faq-a${i}`} onClick={() => setOpen(on ? -1 : i)}>
                    <span className="qa__tri" aria-hidden="true" />
                    <span>{f.q}</span>
                  </button>
                </h3>
                <div className="qa__a" id={`faq-a${i}`} role="region" aria-labelledby={`faq-q${i}`} hidden={!on}>
                  <p>{f.a}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
