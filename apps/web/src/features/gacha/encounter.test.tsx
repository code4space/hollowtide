import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import type { EncounterView, GachaState, Tier } from '@hollowtide/contracts'
import { mockApi, player, signedInHandlers, species } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'

const guest = (tier: Tier, patch: Partial<EncounterView> = {}): EncounterView => ({
  id: `guest-${tier}`, species: { ...species, tier }, failedThrows: 0, chances: { reed: 40, shell: 60, pearl: 80, moon: 100 }, ...patch,
})
const state = (encounter: EncounterView | null, drawsSinceRare = 3): GachaState => ({
  encounter, balances: player.balances, pity: { drawsSinceRare, guaranteedAt: 20, rareTier: 6 },
})

let current: GachaState
let answers: { draw?: GachaState; throw?: unknown }

function open(first: GachaState) {
  current = first
  answers = {}
  return mockApi({
    ...signedInHandlers,
    'GET gacha': () => ({ body: current }),
    'POST gacha/draw': () => ({ body: answers.draw }),
    'POST gacha/throw': () => ({ body: answers.throw }),
  })
}

beforeEach(() => localStorage.clear())

it('tells a refusal with the old and the new chance of the server', async () => {
  open(state(guest(3)))
  answers.throw = { caught: false, chance: 40, creature: null, duplicate: null, state: state(guest(3, { failedThrows: 1, chances: { reed: 47, shell: 67, pearl: 87, moon: 100 } })) }
  renderApp('/encounter')

  fireEvent.click(await screen.findByTestId('throw-reed'))
  fireEvent.click(await screen.findByTestId('skip-throw'))
  const result = await screen.findByTestId('throw-result', undefined, { timeout: 500 })
  expect(result.textContent).toContain('40% to 47%')
  expect(screen.getByTestId('throw-reed').textContent).toContain('47%')
})

it('says nothing about guest or lanterns before the guest is there', async () => {
  open(state(null, 3))
  answers.draw = state(guest(7), 0)
  renderApp('/encounter')

  fireEvent.click(await screen.findByTestId('draw-next'))
  const skip = await screen.findByTestId('skip-search')
  expect(screen.getByTestId('pity-count').textContent).toContain('3/20')
  expect(screen.queryByTestId('encounter-card')).toBeNull()

  fireEvent.click(skip)
  await screen.findByTestId('encounter-card', undefined, { timeout: 500 })
  expect(screen.getByTestId('pity-count').textContent).toContain('0/20')
})

it('asks before a rare guest is sent away, not before a common one', async () => {
  const calls = open(state(guest(7)))
  answers.draw = state(guest(2))
  const draws = () => calls.filter(({ key }) => key === 'POST gacha/draw').length
  renderApp('/encounter')

  const search = await screen.findByTestId('draw-next')
  fireEvent.click(search)
  expect(search.textContent).toContain('Let Testkin go?')
  expect(draws()).toBe(0)

  fireEvent.click(search)
  fireEvent.click(await screen.findByTestId('skip-search'))
  await waitFor(() => expect(screen.getByTestId('draw-next').textContent).toContain('Search again'))
  expect(draws()).toBe(1)

  fireEvent.click(screen.getByTestId('draw-next'))
  await waitFor(() => expect(draws()).toBe(2))
})

it('offers charms and opens the odds from the keyboard', async () => {
  const calls = open(state(guest(3)))
  renderApp('/encounter')
  await screen.findByTestId('throw-reed')

  // The fixture owns no moon charm
  fireEvent.keyDown(document.body, { key: '4' })
  expect(calls.some(({ key }) => key === 'POST gacha/throw')).toBe(false)
  fireEvent.keyDown(document.body, { key: 'o' })
  expect(await screen.findByTestId('odds-sheet')).toBeTruthy()
})
