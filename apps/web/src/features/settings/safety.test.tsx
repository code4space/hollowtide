import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { mockApi, player, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'

const session = { accessToken: 'token-2', player }
const type = (id: string, value: string) => fireEvent.input(screen.getByTestId(id), { target: { value } })
const press = (id: string) => fireEvent.click(screen.getByTestId(id))

async function open(recovery: object, handlers = {}) {
  const calls = mockApi({
    ...signedInHandlers, 'GET account': () => ({ body: { username: 'Marlow', createdAt: '2026-01-01T00:00:00Z', recovery: { left: 6, of: 6, saved: true, ...recovery } } }), ...handlers,
  })
  const app = renderApp('/settings')
  await waitFor(() => expect(screen.getByTestId('codes-left').textContent).not.toBe('Looking...'))
  return { ...app, calls: (key: string) => calls.filter((call) => call.key === key).map(({ body }) => body) }
}

it.each([
  [{ left: 6 }, /^6 of 6 left/, false], [{ left: 2 }, /^Only 2 left/, true], [{ left: 0 }, /no way back/, true], [{ left: 6, saved: false }, /have not said/, true],
])('says how things stand with the codes: %j', async (recovery, words, warns) => {
  await open(recovery)
  expect(screen.getByTestId('codes-left').textContent).toMatch(words)
  expect(screen.getByTestId('nav-settings').textContent).toBe(warns ? '!' : '')
})

it('changes the password, and goes on with the new session', async () => {
  const { calls, store } = await open({}, { 'POST account/password': () => ({ body: session }) })
  press('safety-password')
  type('safety-current', 'quiet harbour 9')
  type('safety-new', 'louder harbour 9')
  type('safety-again', 'louder harbour 8')
  press('safety-save')
  expect(await screen.findByText('The two passwords are not the same')).toBeTruthy()
  type('safety-again', 'louder harbour 9')
  press('safety-save')
  await waitFor(() => expect(screen.queryByTestId('password-sheet')).toBeNull())
  expect(calls('POST account/password')).toEqual([{ current: 'quiet harbour 9', password: 'louder harbour 9' }])
  expect(store.getState().session.accessToken).toBe('token-2')
})

it('puts a wrong password at its field', async () => {
  await open({}, { 'POST account/password': () => ({ status: 422, body: { error: { code: 'wrong_password', message: 'x', fields: { current: 'That is not your password' } } } }) })
  press('safety-password')
  type('safety-current', 'nope')
  type('safety-new', 'louder harbour 9')
  type('safety-again', 'louder harbour 9')
  press('safety-save')
  expect(await screen.findByText('That is not your password')).toBeTruthy()
})

it('gives new codes for the password, and notes that they were kept', async () => {
  const codes = ['AAAA-BBBB-CCCC', 'DDDD-EEEE-FFFF']
  const { calls } = await open({ left: 1 }, { 'POST account/codes': () => ({ body: { codes, recovery: { left: 6, of: 6, saved: false } } }), 'POST account/codes/saved': () => ({}) })
  press('safety-codes')
  type('safety-current', 'quiet harbour 9')
  press('codes-renew')
  expect((await screen.findByTestId('recovery-codes')).textContent).toBe(codes.join(''))
  press('codes-done')
  await waitFor(() => expect(calls('POST account/codes/saved')).toHaveLength(1))
  expect(calls('POST account/codes')).toEqual([{ password: 'quiet harbour 9' }])
})

it('signs out every other device', async () => {
  const { calls, store } = await open({}, { 'POST account/elsewhere': () => ({ body: session }) })
  press('safety-elsewhere')
  press('elsewhere-go')
  await waitFor(() => expect(store.getState().session.accessToken).toBe('token-2'))
  expect(calls('POST account/elsewhere')).toHaveLength(1)
})
