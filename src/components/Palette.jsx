import { useEffect, useState } from 'react'

// Preview-only menu: lets Akash and the client compare designs and colour schemes on the real
// site and portals. Palettes live in styles.css (html[data-palette]), designs in designs.css (html[data-design]).
export const PALETTES = [
  { id: 'navy', name: 'Navy and gold (current)', chips: ['#071a3d', '#f6c35a', '#eef5f8'] },
  { id: 'backwater', name: 'Kerala backwater', chips: ['#0f3b3a', '#e0684b', '#e8dcc4'] },
  { id: 'cold', name: 'Cold chain', chips: ['#0b1220', '#ff6a2b', '#cfe6f2'] },
  { id: 'dawn', name: 'Fish market at dawn', chips: ['#2b2d33', '#f08a6b', '#f4f1ea'] },
  { id: 'monsoon', name: 'Monsoon sea', chips: ['#3a4a55', '#d9a02b', '#f6f5f1'] },
]
export const DESIGNS = [
  { id: 'classic', name: 'Classic (current)' },
  { id: 'editorial', name: 'Editorial magazine' },
  { id: 'swiss', name: 'Swiss trade sheet' },
  { id: 'craft', name: 'Kerala craft' },
  { id: 'cold', name: 'Live cold chain' },
  { id: 'brutal', name: 'Brutalist bold' },
]
const KEY = 'saamvy-palette'
const DKEY = 'saamvy-design'

function read(key, list, fallback) {
  try { const v = localStorage.getItem(key); return list.some((p) => p.id === v) ? v : fallback } catch { return fallback }
}

// Sets (or clears, for the default) one data attribute on <html> and remembers it.
function useRootChoice(attr, key, list, fallback) {
  const [id, setId] = useState(() => read(key, list, fallback))
  useEffect(() => {
    const root = document.documentElement
    if (id === fallback) delete root.dataset[attr]
    else root.dataset[attr] = id
    try { localStorage.setItem(key, id) } catch { /* private mode */ }
  }, [id, attr, key, fallback])
  return [id, setId]
}

export function Palette() {
  const [id, setId] = useRootChoice('palette', KEY, PALETTES, 'navy')
  const [design, setDesign] = useRootChoice('design', DKEY, DESIGNS, 'classic')
  const cur = PALETTES.find((p) => p.id === id)
  return (
    <div className="palette" role="group" aria-label="Preview options">
      <div className="palette__field">
        <label className="palette__label" htmlFor="design-select">Design</label>
        <select id="design-select" value={design} onChange={(e) => setDesign(e.target.value)}>
          {DESIGNS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div className="palette__field">
        <span className="palette__chips" aria-hidden="true">{cur.chips.map((c) => <i key={c} style={{ background: c }} />)}</span>
        <label className="palette__label" htmlFor="palette-select">Palette</label>
        <select id="palette-select" value={id} onChange={(e) => setId(e.target.value)}>
          {PALETTES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
    </div>
  )
}
