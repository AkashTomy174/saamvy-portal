import { useEffect, useState } from 'react'
import { useLang } from '../i18n/lang.jsx'
import { LANGS } from '../i18n/strings.js'
import { CraftBoat, ColdTracker } from './Deco.jsx'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { Ornament } from './bits.jsx'
import heroWide from '../assets/hero.webp'
import heroPhone from '../assets/hero-phone.webp'

const NAV = ['about', 'services', 'products', 'process', 'faq', 'contact']

export function Logo() {
  const { t } = useLang()
  return (
    <a href="#top" className="logo" aria-label="Saamvy Marine Export International, back to top">
      <span className="logo__name">SAAMVY</span>
      <span className="logo__sub">{t.brandSub}</span>
      <span className="logo__sub logo__sub--2">{t.brandSub2}</span>
    </a>
  )
}

export function LangSwitch({ className = '' }) {
  const { lang, setLang } = useLang()
  return (
    <div className={`langs ${className}`} role="group" aria-label="Language">
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.html}
          className={`langs__btn${lang === l.code ? ' is-on' : ''}`}
          aria-pressed={lang === l.code}
          onClick={() => setLang(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}

export function Header() {
  const { t } = useLang()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 60)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <header className={`header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="header__in">
        <Logo />
        <nav className="nav" aria-label="Main">
          {NAV.map((k) => <a key={k} href={`#${k}`}>{t.nav[k]}</a>)}
        </nav>
        <div className="header__end">
          <LangSwitch />
          <a href="#login" className="header__login">{t.portal.login}</a>
          <a href="#contact" className="btn btn--gold btn--sm">{t.enquire}</a>
        </div>
      </div>
    </header>
  )
}

// Hero picture taken from the Oceanic Exports demo: a container ship at sunrise
// (AI-generated, see README). It drifts and settles as the page scrolls.
function HeroPicture() {
  const { scrollY } = useScroll()
  const reduce = useReducedMotion()
  const vh = typeof window === 'undefined' ? 900 : window.innerHeight
  const scale = useTransform(scrollY, [0, vh], reduce ? [1, 1] : [1.14, 1])
  const y = useTransform(scrollY, [0, vh], reduce ? ['0%', '0%'] : ['-3%', '3%'])
  return (
    <div className="hero__pic" aria-hidden="true">
      <motion.picture style={{ scale, y }}>
        <source media="(max-width: 820px)" srcSet={heroPhone} />
        <img src={heroWide} alt="" fetchpriority="high" decoding="async" />
      </motion.picture>
      <div className="hero__shade" />
    </div>
  )
}

export function Hero() {
  const { t } = useLang()
  const ease = 'easeOut'
  // 300 ms ease-out entrance, 30 ms stagger (VectorLab motion tokens). Reduced motion: MotionConfig in App.
  const up = (i) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.3, ease, delay: 0.1 + i * 0.03 } })
  return (
    <section className="hero" id="top">
      <HeroPicture />
      <div className="hero__frame">
        <div className="hero__copy">
          <motion.h1 className="hero__title" {...up(1)}>
            <span>{t.hero.title[0]}</span> <span>{t.hero.title[1]}</span>
          </motion.h1>
          <motion.div {...up(2)}><Ornament /></motion.div>
          <motion.p className="hero__body" {...up(3)}>{t.hero.body}</motion.p>
          <motion.div className="hero__ctas" {...up(4)}>
            <a href="#contact" className="btn btn--gold">{t.hero.quote}</a>
            <a href="#about" className="btn btn--ghost">{t.hero.more}</a>
          </motion.div>
        </div>
        <ColdTracker />
      </div>
      <CraftBoat className="hero__boat" />
      <a className="hero__cue" href="#about" aria-label={t.hero.more}><span /></a>
    </section>
  )
}

export function Band() {
  const { t } = useLang()
  const row = (hidden) => (
    <ul className="band__row" aria-hidden={hidden || undefined}>
      {t.band.map((w, i) => (
        <li key={i}><span>{w}</span><i className="band__dot" aria-hidden="true" /></li>
      ))}
    </ul>
  )
  return (
    <div className="band">
      <div className="band__track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  )
}
