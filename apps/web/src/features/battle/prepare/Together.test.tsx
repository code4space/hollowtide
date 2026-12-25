import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { TeamView } from '@hollowtide/contracts'
import { creature, mockApi, player, signedInHandlers } from '../../../test/fixtures'
import { renderApp } from '../../../test/renderApp'

const page = { body: { creatures: [creature], total: 1, page: 1, pageCount: 1 } }
function prepare(team: TeamView | null, loadout = ['c1', 'c2']) {
  const asked: string[] = []
  const me = { ...player, loadout }
  mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: me } }),
    'GET player': () => ({ body: me }),
    'GET roster': () => page,
    'GET roster/c2': () => ({ body: { ...creature, id: 'c2', species: { ...creature.species, name: 'Toad' } } }),
    'GET roster/team': (_body, request) => {
      asked.push(new URL(request.url).searchParams.get('ids')!)
      return team ? { body: team } : { status: 500, body: { error: { code: 'x', message: 'x' } } }
    },
  })
  renderApp('/prepare')
  return asked
}

it('never lets a promised Familiar be the wager', async () => {
  prepare(null)
  const pact = { ...creature, id: 'c2', species: { ...creature.species, name: 'Pact', source: 'mission' as const } }
  mockApi({
    ...signedInHandlers, 'GET player': () => ({ body: { ...player, loadout: ['c1', 'c2'] } }), 'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: { ...player, loadout: ['c1', 'c2'] } } }),
    'GET roster': () => page, 'GET roster/c2': () => ({ body: pact }),
  })
  fireEvent.click(await screen.findByRole('radio', { name: /High Stakes/ }))
  expect((await screen.findByTestId('promised-c2')).textContent).toContain('never a wager')
  expect(screen.getByTestId('wager-c1')).toBeTruthy()
  expect(screen.queryByTestId('wager-c2')).toBeNull()
})

describe('what a team does together', () => {
  it('shows the bonuses and bonds the server found for this team', async () => {
    const asked = prepare({
      bonuses: ['Kindred: attack +8%'], gap: null,
      bonds: [
        { id: 'flashpoint', kind: 'reaction', icon: 'flashpoint', name: 'Flashpoint', from: ['Toad'], to: ['Ram', 'Kid'], status: 'poison' },
        { id: 'marked-c1', kind: 'gain', icon: 'marked', name: 'Night Hunter', from: ['Toad'], to: ['Toad'], status: 'marked' },
        { id: 'kilnHeat', kind: 'weather', icon: 'kilnHeat', name: 'Kiln Heat', from: ['Ram'], to: [], status: null },
      ],
    })
    expect((await screen.findByTestId('team-bonuses')).textContent).toBe('Kindredattack +8%')
    expect(within(screen.getByTestId('bonds')).getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      'FlashpointToad poisons foes, Ram or Kid sets it off.', 'Night HunterToad marks foes and gains from it alone.', 'Kiln HeatRam brings it.',
    ])
    expect(asked).toEqual(['c1,c2'])
  })

  it('names the element that is missing', async () => {
    prepare({ bonuses: [], bonds: [], gap: { reaction: 'Shatter', icon: 'shatter', status: 'chill', from: 'Wisp', element: 'stone' } })
    expect((await screen.findByTestId('bond-gap')).textContent).toBe('Wisp chills foes. Someone with stone would set off Shatter.')
  })

  it('never calls a team unremarkable when the server did not answer', async () => {
    prepare(null)
    expect(await screen.findByText(/Could not check/)).toBeTruthy()
    expect(screen.queryByText(/Nothing special/)).toBeNull()
  })

  it('asks nothing for an empty team', async () => {
    const asked = prepare({ bonuses: [], bonds: [], gap: null }, [])
    expect(await screen.findByText('Two or more can help each other.')).toBeTruthy()
    expect(asked).toEqual([])
  })
})
