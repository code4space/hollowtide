import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { act } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import type { LiveEvent } from '@hollowtide/contracts'
import { mockApi, player, say, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'

const signedOut = { 'POST auth/refresh': () => ({ status: 401 }) }
const session = { accessToken: 'token-1', player }
const CODES = ['AAAA-BBBB-CCCC', 'DDDD-EEEE-FFFF', 'GGGG-HHHH-JJJJ']
const account = (recovery: object) => ({ 'GET account': () => ({ body: { username: 'Marlow', createdAt: '2026-01-01T00:00:00Z', recovery: { left: 6, of: 6, saved: true, ...recovery } } }) })
const type = (id: string, value: string) => fireEvent.input(screen.getByTestId(id), { target: { value } })
const press = (id: string) => fireEvent.click(screen.getByTestId(id))
const sent = (calls: { key: string; body: unknown }[], key: string) => calls.filter((call) => call.key === key).map(({ body }) => body)

beforeEach(() => localStorage.setItem('hollowtide.sailed', 'yes'))

async function openRegister(handlers = {}) {
  const calls = mockApi({ ...signedInHandlers, ...signedOut, ...account({}), 'POST auth/register': () => ({ status: 201, body: { ...session, recoveryCodes: CODES } }), 'POST account/codes/saved': () => ({}), ...handlers })
  const { router } = renderApp('/login')
  fireEvent.click(await screen.findByTestId('auth-tab-register'))
  return { calls, router }
}
function fill(password: string, again = password) {
  type('auth-username', 'Marlow')
  type('auth-password', password)
  type('auth-again', again)
  press('auth-submit')
}

it('asks for the password twice, and sends nothing until both are the same', async () => {
  const { calls } = await openRegister()
  fill('quiet harbour 9', 'quiet harbour 8')
  expect(await screen.findByText('The two passwords are not the same')).toBeTruthy()
  fill('short')
  expect(await screen.findByText('Use at least 8 characters')).toBeTruthy()
  expect(sent(calls, 'POST auth/register')).toEqual([])
})

it('shows the codes once, and opens the game when they are kept', async () => {
  const { calls } = await openRegister()
  fill('quiet harbour 9')
  const list = await screen.findByTestId('recovery-codes')
  expect(within(list).getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual(CODES)
  expect(screen.getByText(/lose your account and every Familiar/)).toBeTruthy()
  expect(sent(calls, 'POST auth/register')).toEqual([{ username: 'Marlow', password: 'quiet harbour 9' }])

  const go = screen.getByTestId('codes-done') as HTMLButtonElement
  expect(go.disabled).toBe(true)
  press('codes-kept')
  fireEvent.click(go)
  await screen.findByTestId('screen-hub')
  expect(sent(calls, 'POST account/codes/saved')).toHaveLength(1)
  expect(document.body.textContent).not.toContain(CODES[0])
})

it('lets a player go on without keeping them, and reminds at the harbour', async () => {
  const { calls } = await openRegister(account({ saved: false }))
  fill('quiet harbour 9')
  await screen.findByTestId('recovery-codes')
  press('codes-later')
  await screen.findByTestId('screen-hub')
  expect(sent(calls, 'POST account/codes/saved')).toEqual([])
  await waitFor(() => expect(screen.getByTestId('nav-settings').getAttribute('aria-label')).toMatch(/recovery codes/))
})

it('says which name is taken at its field', async () => {
  await openRegister({ 'POST auth/register': () => ({ status: 409, body: { error: { code: 'username_taken', message: 'x', fields: { username: 'That name is already taken' } } } }) })
  fill('quiet harbour 9')
  const error = await screen.findByText('That name is already taken')
  expect(screen.getByTestId('auth-username').getAttribute('aria-describedby')).toBe(error.id)
})

it('shows and hides what is typed as a password', async () => {
  await openRegister()
  const field = screen.getByTestId('auth-password') as HTMLInputElement
  fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
  expect(field.type).toBe('text')
  fireEvent.click(screen.getByRole('button', { name: 'Hide password' }))
  expect(field.type).toBe('password')
})

it('opens the account with a recovery code', async () => {
  const calls = mockApi({ ...signedInHandlers, ...signedOut, ...account({}), 'POST auth/recover': () => ({ body: session }) })
  renderApp('/login')
  fireEvent.click(await screen.findByTestId('auth-lost'))
  type('auth-username', ' Marlow ')
  type('auth-code', ' aaaa bbbb cccc ')
  type('auth-password', 'louder harbour 9')
  type('auth-again', 'louder harbour 9')
  press('auth-submit')
  await screen.findByTestId('screen-hub')
  expect(sent(calls, 'POST auth/recover')).toEqual([{ username: 'Marlow', code: 'aaaa bbbb cccc', password: 'louder harbour 9' }])
  expect(screen.getByText(/new password is set/)).toBeTruthy()
})

it('tells somebody who is blocked why, on the page to sign in', async () => {
  const blocked = { status: 403, body: { error: { code: 'account_blocked', message: 'This account is closed. Unkind to friends.' } } }
  mockApi({ ...signedInHandlers, 'POST auth/refresh': () => blocked })
  renderApp('/')
  expect((await screen.findByTestId('auth-notice')).textContent).toBe('This account is closed. Unkind to friends.')
})

const office = (event: Partial<Extract<LiveEvent, { t: 'office' }>>) => act(async () => say({ t: 'office', text: null, next: 'stay', ...event }))

it('hears the office, asks for everything again and says what came', async () => {
  const calls = mockApi({ ...signedInHandlers, ...account({}) })
  renderApp('/')
  await screen.findByTestId('screen-hub')
  const before = sent(calls, 'GET player').length
  await office({ text: 'The harbour office sends you 500 dust' })
  expect(await screen.findByText('The harbour office sends you 500 dust')).toBeTruthy()
  await waitFor(() => expect(sent(calls, 'GET player').length).toBeGreaterThan(before))
})

it('signs out when the office says so, with the reason', async () => {
  mockApi({ ...signedInHandlers, ...account({}) })
  renderApp('/')
  await screen.findByTestId('screen-hub')
  await office({ text: 'This account is suspended.', next: 'leave' })
  expect((await screen.findByTestId('auth-notice')).textContent).toBe('This account is suspended.')
})

it('starts over when the office reset or restored the game', async () => {
  const assign = vi.fn()
  const { origin, href } = window.location
  vi.stubGlobal('location', { origin, href, assign })
  mockApi({ ...signedInHandlers, ...account({}) })
  renderApp('/')
  await screen.findByTestId('screen-hub')
  await office({ next: 'reload' })
  expect(assign).toHaveBeenCalledExactlyOnceWith('/')
})

it('shows new codes after a code from the office', async () => {
  mockApi({ ...signedInHandlers, ...signedOut, ...account({}), 'POST auth/recover': () => ({ body: { ...session, recoveryCodes: CODES } }) })
  renderApp('/login')
  fireEvent.click(await screen.findByTestId('auth-lost'))
  type('auth-username', 'Marlow')
  type('auth-code', 'AAAA-BBBB-CCCC')
  type('auth-password', 'louder harbour 9')
  type('auth-again', 'louder harbour 9')
  press('auth-submit')
  expect(within(await screen.findByTestId('recovery-codes')).getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByText(/Codes you had before no longer work/)).toBeTruthy()
})
