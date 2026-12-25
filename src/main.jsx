import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/jost/latin-400.css'
import '@fontsource/jost/latin-500.css'
import '@fontsource/noto-serif-malayalam/malayalam-400.css'
import '@fontsource/noto-serif-malayalam/malayalam-500.css'
import '@fontsource/noto-sans-malayalam/malayalam-400.css'
import '@fontsource/noto-sans-malayalam/malayalam-500.css'
import '@fontsource/noto-serif-devanagari/devanagari-400.css'
import '@fontsource/noto-serif-devanagari/devanagari-500.css'
import '@fontsource/noto-sans-devanagari/devanagari-400.css'
import '@fontsource/noto-sans-devanagari/devanagari-500.css'
import '@fontsource/playfair-display/latin-900.css'
import '@fontsource/montserrat/latin-600.css'
import './styles.css'
import './designs.css'
import { LangProvider } from './i18n/lang.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LangProvider>
      <App />
    </LangProvider>
  </React.StrictMode>
)

// Labels each cell of a .stack table with its column name, for the phone layout.
new MutationObserver(() => {
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
    let i = 0, p = c
    while ((p = p.previousElementSibling)) i += p.colSpan
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''
  }
}).observe(document.documentElement, { childList: true, subtree: true })
