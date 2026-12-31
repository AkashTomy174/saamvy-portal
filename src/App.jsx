import { lazy, Suspense, useEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { useLang } from './i18n/lang.jsx'
import { Header, Hero, Band } from './components/Top.jsx'
import { About, Services, Products, Process, Reasons, Serve, Partner, Faq } from './components/Sections.jsx'
import { Contact, Footer, Floaters } from './components/Bottom.jsx'
import { api } from './data/api.js'
import { SIGNED_OUT } from './data/http.js'
import { AuthCtx, ToastHost, go, useHash } from './portal/ui.jsx'
import { BecomePartner, ForgotPassword, Login, ResetPassword } from './portal/Public.jsx'
import { Palette } from './components/Palette.jsx'

// The palette menu shows only in builds made with VITE_SHOW_PALETTES=true (the private preview).
const SHOW_PALETTES = import.meta.env.VITE_SHOW_PALETTES === 'true'

const Admin = lazy(() => import('./portal/Admin.jsx'))
const PartnerPortal = lazy(() => import('./portal/Partner.jsx'))

// Views are plain #names so a link or the address bar can open one.
const isAdmin = (h) => h === 'admin' || /^admin-[a-z0-9-]+$/.test(h)
const PORTAL = ['login', 'become-partner', 'partner', 'forgot-password']
const isReset = (h) => h.startsWith('reset-password/') // #reset-password/<uid>/<token>, from the email

function Site() {
  const { t } = useLang()
  return (
    <>
      <a className="skip" href="#main">{t.skip}</a>
      <Header />
      <main id="main">
        <Hero />
        <Band />
        <About />
        <Services />
        <Products />
        <Process />
        <Reasons />
        <Serve />
        <Partner />
        <Faq />
        <Contact />
      </main>
      <Footer />
      <Floaters />
    </>
  )
}

export default function App() {
  const hash = useHash()
  const [user, setUser] = useState(undefined) // undefined while checking
  useEffect(() => { api.currentUser().then(setUser, () => setUser(null)) }, [])

  useEffect(() => {
    const out = () => setUser(null) // the sign-in expired or the account was disabled
    addEventListener(SIGNED_OUT, out)
    return () => removeEventListener(SIGNED_OUT, out)
  }, [])

  const inPortal = PORTAL.includes(hash) || isAdmin(hash) || isReset(hash)
  useEffect(() => { if (inPortal) window.scrollTo(0, 0) }, [hash, inPortal])

  // Guards: admin views need the admin, the partner view needs an approved partner.
  useEffect(() => {
    if (user === undefined) return
    if (isAdmin(hash) && user?.role !== 'admin') go('login')
    else if (hash === 'partner' && user?.role !== 'partner') go('login')
    else if (hash === 'login' && user) go(user.role === 'admin' ? 'admin' : 'partner')
  }, [hash, user])

  let view = <Site />
  if (inPortal) {
    if (user === undefined) view = <div className="boot" aria-busy="true" />
    else if (hash === 'become-partner') view = <BecomePartner />
    else if (hash === 'forgot-password') view = <ForgotPassword />
    else if (isReset(hash)) view = <ResetPassword route={hash} />
    else if (isAdmin(hash) && user?.role === 'admin') view = <Admin route={hash} />
    else if (hash === 'partner' && user?.role === 'partner') view = <PartnerPortal />
    else view = <Login />
  }
  return (
    <MotionConfig reducedMotion="user">
    <AuthCtx.Provider value={{ user, setUser }}>
      <ToastHost>
        <Suspense fallback={<div className="boot" aria-busy="true" />}>{view}</Suspense>
      </ToastHost>
      {SHOW_PALETTES && <Palette />}
    </AuthCtx.Provider>
    </MotionConfig>
  )
}
