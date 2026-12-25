import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { mockApi, player, signedInHandlers } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { hasSailedBefore } from './sailor'

const signedOut = { 'POST auth/refresh': () => ({ status: 401 }) }
const isOpen = () => screen.getByTestId('screen-auth').dataset.open
const field = (name: string) => screen.getByTestId(`auth-${name}`) as HTMLInputElement

it('greets newcomers with the title, then hands them the slip', async () => {
  mockApi(signedOut)
  renderApp('/login')
  const sail = await screen.findByTestId('auth-tab-register')
  expect(sail.textContent).toBe('Set sail')
  expect(isOpen()).toBe('false')
  expect(field('username').tabIndex).toBe(-1)

  fireEvent.click(sail)
  expect(isOpen()).toBe('true')
  expect(field('username').tabIndex).toBe(0)
  await waitFor(() => expect(document.activeElement).toBe(field('username')))
  expect(field('password').autocomplete).toBe('new-password')

  // First out of the field, then back to the title
  fireEvent.keyDown(field('username'), { key: 'Escape' })
  expect(isOpen()).toBe('true')
  fireEvent.keyDown(document.body, { key: 'Escape' })
  await waitFor(() => expect(isOpen()).toBe('false'))
  expect(document.activeElement).toBe(screen.getByTestId('auth-tab-register'))
})

it('opens by itself when a password manager fills the fields', async () => {
  mockApi(signedOut)
  renderApp('/login')
  await screen.findByTestId('auth-tab-login')
  fireEvent.input(field('username'), { target: { value: 'Marlow' } })
  expect(isOpen()).toBe('true')
  expect(field('password').autocomplete).toBe('current-password')

  fireEvent.click(screen.getByTestId('auth-tab-register'))
  expect(field('username').value).toBe('Marlow')
})

it('shows the slip at once to somebody who was here before', async () => {
  mockApi({ ...signedInHandlers, ...signedOut, 'POST auth/login': () => ({ body: { accessToken: 'token-1', player } }) })
  const { router } = renderApp('/login')
  fireEvent.click(await screen.findByTestId('auth-tab-login'))
  fireEvent.input(field('username'), { target: { value: 'Marlow' } })
  fireEvent.input(field('password'), { target: { value: 'something-long' } })
  fireEvent.click(screen.getByTestId('auth-submit'))
  await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  expect(hasSailedBefore()).toBe(true)
})

it('starts open for a returning player', async () => {
  localStorage.setItem('hollowtide.sailed', 'yes')
  mockApi(signedOut)
  renderApp('/login')
  await screen.findByTestId('auth-submit')
  expect(isOpen()).toBe('true')
})
