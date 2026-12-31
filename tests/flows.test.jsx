import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LangProvider } from '../src/i18n/lang.jsx'
import App from '../src/App.jsx'
import * as mock from '../src/data/mock.js'

const goTo = async (h) => { await act(async () => { location.hash = h; window.dispatchEvent(new HashChangeEvent('hashchange')) }) }
const mount = () => render(<LangProvider><App /></LangProvider>)

async function signIn(user, email, pw) {
  await goTo('login')
  await user.type(await screen.findByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password', { selector: 'input' }), pw)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

beforeEach(async () => { localStorage.clear(); await mock.logout(); location.hash = '' })

describe('public site', () => {
  it('shows Saamvy content with the product cards from the product list', async () => {
    mount()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Kerala coast/)
    expect(await screen.findByRole('heading', { name: 'Lobster' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeTruthy()
  })
})

describe('password reset', () => {
  it('resets a forgotten password from the link and signs in with the new one', async () => {
    const user = userEvent.setup()
    mount()
    await goTo('login')
    await user.click(await screen.findByRole('link', { name: 'Forgot your password?' }))
    await user.type(await screen.findByLabelText('Email'), 'gulffresh@example.com')
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
    const link = await screen.findByRole('link', { name: 'Open the reset link' })
    await goTo(link.getAttribute('href').slice(1))

    await user.type(await screen.findByLabelText('New password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Save password' }))
    expect(screen.getByRole('alert').textContent).toBe('Use at least 8 characters.')
    await user.type(screen.getByLabelText('New password'), '-but-long-now')
    await user.click(screen.getByRole('button', { name: 'Save password' }))
    expect(await screen.findByText('Your password is changed. Sign in with the new one.')).toBeTruthy()

    await signIn(user, 'gulffresh@example.com', 'short-but-long-now')
    expect(await screen.findByRole('heading', { name: 'Your sales report' })).toBeTruthy()
  })

  it('says when a link no longer works', async () => {
    const user = userEvent.setup()
    mount()
    await goTo('reset-password/demo/not-a-real-token')
    await user.type(await screen.findByLabelText('New password'), 'long-enough-pass')
    await user.click(screen.getByRole('button', { name: 'Save password' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/expired or was already used/)
    expect(screen.getByRole('link', { name: 'Ask for a new link' }).getAttribute('href')).toBe('#forgot-password')
  })
})

describe('drafts and confirmations', () => {
  it('keeps an unfinished partner request without the password', async () => {
    const user = userEvent.setup()
    const first = mount()
    await goTo('become-partner')
    await user.type(await screen.findByLabelText('Company name'), 'Draft Co')
    await user.type(screen.getByLabelText('Choose a password'), 'secret-pass')
    first.unmount()
    const saved = JSON.parse(localStorage.getItem('saamvy-draft-partner-request'))
    expect(saved.company).toBe('Draft Co')
    expect(saved.password).toBeUndefined()
    mount()
    await goTo('become-partner')
    expect((await screen.findByLabelText('Company name')).value).toBe('Draft Co')
    expect(screen.getByText(/kept from last time/)).toBeTruthy()
  })

  it('focuses Cancel first in a delete confirmation and Escape closes it', async () => {
    const user = userEvent.setup()
    mount()
    await signIn(user, 'admin@saamvy.example', 'admin-demo')
    await screen.findByRole('heading', { name: 'Analytics' })
    await goTo('admin-products')
    const card = (await screen.findByRole('heading', { name: 'Lobster' })).closest('article')
    await user.click(within(card).getByRole('button', { name: 'Delete' }))
    const dlg = await screen.findByRole('dialog')
    expect(document.activeElement.textContent).toBe('Cancel')
    expect(within(dlg).getByRole('heading').textContent).toBe('Delete Lobster?')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('heading', { name: 'Lobster' })).toBeTruthy()
  })
})

describe('partner request to admin approval to partner report', () => {
  it('runs end to end', async () => {
    const user = userEvent.setup()
    mount()
    await goTo('become-partner')
    await user.type(await screen.findByLabelText('Company name'), 'Kayal Traders')
    await user.type(screen.getByLabelText('Contact person'), 'Meera')
    await user.type(screen.getByLabelText('Email', { selector: '#bp-email' }), 'kayal@example.com')
    await user.type(screen.getByLabelText('Phone or WhatsApp'), '+91 90000 00009')
    await user.type(screen.getByLabelText('City'), 'Alappuzha')
    await user.type(screen.getByLabelText('Choose a password'), 'kayal-pass')
    await user.click(screen.getByRole('button', { name: 'Send request' }))
    expect(await screen.findByText('Request sent')).toBeTruthy()

    // pending partner cannot sign in yet
    await signIn(user, 'kayal@example.com', 'kayal-pass')
    expect(await screen.findByText(/still waiting for review/)).toBeTruthy()

    // admin accepts
    await user.clear(screen.getByLabelText('Email'))
    await user.clear(screen.getByLabelText('Password', { selector: 'input' }))
    await user.type(screen.getByLabelText('Email'), 'admin@saamvy.example')
    await user.type(screen.getByLabelText('Password', { selector: 'input' }), 'admin-demo')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('heading', { name: 'Analytics' })).toBeTruthy()
    expect(await screen.findByText(/3 partner requests waiting/)).toBeTruthy()

    await goTo('admin-partners')
    const card = (await screen.findByRole('heading', { name: 'Kayal Traders' })).closest('article')
    await user.click(within(card).getByRole('button', { name: 'Accept' }))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Kayal Traders' })).toBeNull())

    // disable an active partner, with the confirmation dialog
    await user.click(screen.getByRole('tab', { name: /Active/ }))
    const gulf = (await screen.findByRole('heading', { name: 'Malabar Hotels Supply' })).closest('article')
    await user.click(within(gulf).getByRole('button', { name: 'Disable' }))
    await user.click(await screen.findByRole('button', { name: 'Disable partner' }))
    await user.click(screen.getByRole('tab', { name: /Disabled/ }))
    expect(await screen.findByRole('heading', { name: 'Malabar Hotels Supply' })).toBeTruthy()

    // manual sales entry for the new partner
    await goTo('admin-entries')
    expect(await screen.findByRole('link', { name: 'Add sales entry' })).toBeTruthy()
    await goTo('admin-entry-new')
    const partnerSel = await screen.findByLabelText(/^Partner/)
    await user.selectOptions(partnerSel, await screen.findByRole('option', { name: 'Kayal Traders' }))
    await user.type(screen.getByLabelText('Quantity (kg)'), '250')
    await user.click(screen.getByRole('button', { name: 'Add entry' }))
    expect(await screen.findByRole('heading', { name: 'Entry log' })).toBeTruthy()
    expect((await screen.findAllByText('Kayal Traders')).length).toBeGreaterThan(0)
    await user.click(screen.getByRole('tab', { name: 'Activity' }))
    expect(await screen.findByText('Added sales entry')).toBeTruthy()
    expect(screen.getByText('Accepted partner request')).toBeTruthy()

    // product add shows on the public site
    await goTo('admin-products')
    expect(await screen.findByRole('link', { name: 'Add product' })).toBeTruthy()
    await goTo('admin-product-new')
    // blur-first validation: leaving the empty name field shows its error, typing clears it
    const nameInput = await screen.findByLabelText('Name in English')
    await user.click(nameInput)
    await user.tab()
    expect(await screen.findByText(/Enter a product name/)).toBeTruthy()
    await user.type(nameInput, 'Squid')
    expect(screen.queryByText(/Enter a product name/)).toBeNull()
    await user.type(screen.getByLabelText('Price per kg (₹)'), '410')
    await user.click(screen.getByRole('button', { name: 'Add product' }))
    expect(await screen.findByRole('heading', { name: 'Squid' })).toBeTruthy()

    // sales report filters by partner
    await goTo('admin-sales')
    const sel = await screen.findByLabelText('Partner')
    await user.selectOptions(sel, await screen.findByRole('option', { name: 'Kayal Traders' }))
    await waitFor(() => expect(screen.getAllByRole('row').length).toBe(3)) // head + 1 + foot

    // sign out, partner signs in and sees one entry
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    await signIn(user, 'kayal@example.com', 'kayal-pass')
    expect(await screen.findByRole('heading', { name: 'Your sales report' })).toBeTruthy()
    await waitFor(() => expect(screen.getAllByText('250').length).toBeGreaterThan(0))

    // Malayalam
    await user.click(screen.getByRole('button', { name: 'മലയാളം' }))
    expect(await screen.findByRole('heading', { name: 'നിങ്ങളുടെ വിൽപ്പന റിപ്പോർട്ട്' })).toBeTruthy()

    // the disabled partner is refused
    await user.click(screen.getByRole('button', { name: 'സൈൻ ഔട്ട്' }))
    await user.click(await screen.findByRole('button', { name: 'EN' }))
    await signIn(user, 'malabarhotels@example.com', 'partner-demo')
    expect(await screen.findByText(/account is paused/)).toBeTruthy()

    // public site lists the new product
    await goTo('top')
    expect(await screen.findByRole('heading', { name: 'Squid' })).toBeTruthy()
  }, 30000)
})
