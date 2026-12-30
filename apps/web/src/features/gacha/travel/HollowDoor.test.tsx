import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import type { Feature } from '@hollowtide/contracts'
import { api } from '../../../api/endpoints'
import { createStore } from '../../../app/store'
import { mockApi, player } from '../../../test/fixtures'
import { HollowDoor } from './HollowDoor'

async function onIsland(islandId: string, open: Feature[]) {
  mockApi({ 'GET player': () => ({ body: { ...player, journey: { step: null, open } } }) })
  const store = createStore()
  await store.dispatch(api.endpoints.getPlayer.initiate())
  render(<Provider store={store}><MemoryRouter><HollowDoor islandId={islandId} /></MemoryRouter></Provider>)
  return screen.queryByTestId('hollow-door')
}

it.each([['lanternmire', 'stair', 'The Sunken Stair'], ['vane', 'orrery', 'The Broken Orrery']] as const)('leads from %s to its hollow', async (island, place, name) => {
  const door = await onIsland(island, [place])
  expect(door!.getAttribute('href')).toBe(`/encounter?place=${place}`)
  expect(door!.textContent).toContain(name)
})
it.each([['lanternmire', ['orrery']], ['vane', ['stair']], ['drybell', ['stair', 'orrery']]] as [string, Feature[]][])('stays shut on %s with only %s', async (island, open) => {
  expect(await onIsland(island, open)).toBeNull()
})
