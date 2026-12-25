import { render, screen, fireEvent } from '@testing-library/react'
import { Palette } from '../src/components/Palette.jsx'

describe('preview menu', () => {
  beforeEach(() => { localStorage.clear(); delete document.documentElement.dataset.design; delete document.documentElement.dataset.palette })

  it('sets the design and palette on the page and remembers them', () => {
    render(<Palette />)
    fireEvent.change(screen.getByLabelText('Design'), { target: { value: 'swiss' } })
    fireEvent.change(screen.getByLabelText('Palette'), { target: { value: 'cold' } })
    expect(document.documentElement.dataset.design).toBe('swiss')
    expect(document.documentElement.dataset.palette).toBe('cold')
    expect(localStorage.getItem('saamvy-design')).toBe('swiss')
    fireEvent.change(screen.getByLabelText('Design'), { target: { value: 'classic' } })
    expect(document.documentElement.dataset.design).toBeUndefined()
  })
})
