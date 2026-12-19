import { createContext, useContext, useEffect, useState } from 'react'
import { STRINGS, LANGS } from './strings.js'
import { PORTAL } from './portal.js'

const Ctx = createContext(null)
const KEY = 'saamvy-lang'

function initial() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && STRINGS[saved]) return saved
  } catch { /* storage may be blocked */ }
  return 'en'
}

export function LangProvider({ children }) {
  const [lang, setLang] = useState(initial)
  useEffect(() => {
    const meta = LANGS.find((l) => l.code === lang)
    document.documentElement.lang = meta.html
    document.documentElement.dataset.lang = lang
    try { localStorage.setItem(KEY, lang) } catch { /* ignore */ }
  }, [lang])
  return <Ctx.Provider value={{ lang, setLang, t: { ...STRINGS[lang], portal: PORTAL[lang] } }}>{children}</Ctx.Provider>
}

export const useLang = () => useContext(Ctx)
