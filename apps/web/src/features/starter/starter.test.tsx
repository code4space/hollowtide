import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { Role } from '@hollowtide/contracts'
import { mockApi, player, signedInHandlers, species } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { viewFor } from '../../stage/view'
import { frameOf } from './scene/places'

const young = (id: number, name: string, role: Role, hp: number) => ({ ...species, id, name, role, base: { ...species.base, hp } })
const options = [young(1, 'Cairnlet', 'Tanker', 80), young(2, 'Kitelet', 'Combat', 40), young(3, 'Thimbloom', 'Support', 55)]
const newcomer = { ...player, needsStarter: true }

function open(found: typeof options) {
  const calls = mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: newcomer } }),
    'GET player': () => ({ body: newcomer }),
    'GET starter': () => ({ body: { options: found } }),
  })
  renderApp('/starter')
  return calls
}

it('opens the page of whoever is picked and sets out with it', async () => {
  const calls = open(options)
  const confirm = (await screen.findByTestId('starter-confirm')) as HTMLButtonElement
  expect(confirm.disabled).toBe(true)
  expect(screen.getAllByTestId('starter-card')).toHaveLength(3)

  fireEvent.click(screen.getByTestId('starter-pick-combat'))
  expect(screen.getByRole('heading', { name: 'Kitelet' })).toBeTruthy()
  expect(screen.getByRole('meter', { name: 'Health' }).getAttribute('aria-valuemax')).toBe('80')

  fireEvent.keyDown(document.body, { key: '3' })
  await waitFor(() => expect(confirm.textContent).toContain('Set out with Thimbloom'))
  expect(screen.getByTestId('starter-pick-support').getAttribute('aria-pressed')).toBe('true')

  fireEvent.click(confirm)
  await waitFor(() => expect(calls.some(({ key }) => key.startsWith('POST') && key.includes('starter'))).toBe(true))
})

it('offers another look when the shore is empty', async () => {
  open([])
  expect((await screen.findByTestId('empty-state')).textContent).toContain('The shore is empty')
})

it('keeps every friend reachable on all sizes', () => {
  for (const [width, height] of [[320, 568], [375, 667], [375, 812], [768, 1024], [812, 375], [1280, 720], [1440, 900], [1920, 1080], [2560, 1300]] as const) {
    const frames = [0, 1, 2].map((i) => frameOf(viewFor(width, height), i, 3))
    for (const { left, top, width: wide, height: high } of frames) {
      expect(wide).toBeGreaterThanOrEqual(44)
      expect(left + wide / 2).toBeGreaterThan(22)
      expect(left + wide / 2).toBeLessThan(width - 22)
      expect(top).toBeGreaterThanOrEqual(0)
      expect(top + high).toBeLessThan(height)
    }
  }
})
