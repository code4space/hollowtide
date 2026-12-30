import { vi } from 'vitest'
import type { CreatureView, LookView, Role, ShiftView, SwapView, TeamReport, WorryView } from '@hollowtide/contracts'
import { creature, makeLook, makeReport, makeSwap, mockApi, player, scoutedIds, signedInHandlers } from './fixtures'

export const kin = (id: string, name: string, role: Role, power: number, number: number, patch: Partial<CreatureView> = {}): CreatureView => ({
  ...creature, id, power, species: { ...creature.species, id: number, name, role, weakTo: [] }, ...patch,
})
export const crowd = [
  kin('a', 'Ash', 'Combat', 500, 1), kin('b', 'Bay', 'Combat', 400, 2),
  kin('c', 'Cob', 'Support', 300, 3, { gist: 'Keeps the others up: heals.', talents: ['heals'] }),
  kin('d', 'Dell', 'Tanker', 450, 4, { gist: 'Stands in front: draws the hits.', talents: ['taunts'] }), kin('b2', 'Bay', 'Combat', 420, 2),
]
const known = (id: string) => crowd.find((one) => one.id === id)!

const FULL_CREW: ShiftView = { id: 'crew', kind: 'bonus', icon: null, name: 'Full Crew', text: 'All stats +8%.' }
const NO_TANKER: WorryView = { id: 'Tanker', kind: 'worry', icon: 'Tanker', name: 'No Tanker', text: 'Nobody stands in front.', seek: { role: 'Tanker' } }
const rolesOf = (ids: readonly string[]) => new Set(ids.map((id) => known(id).species.role))
const isFull = (ids: readonly string[]) => rolesOf(ids).size === 3
const powerOf = (ids: readonly string[]) => ids.reduce((sum, id) => sum + known(id).power, 0)

const reportOn = (ids: string[]): TeamReport => makeReport({
  bonuses: isFull(ids) ? ['Full Crew: all stats +8%'] : [], worries: ids.length === 3 && !rolesOf(ids).has('Tanker') ? [NO_TANKER] : [], power: powerOf(ids),
})
function swapAt(team: string[], place: number, id: string): SwapView {
  const after = [...team]
  after[place] = id
  const gains = isFull(after) && !isFull(team) ? [FULL_CREW] : []
  const leaves = team[place] ? { id: team[place], name: known(team[place]).species.name } : null
  return makeSwap(place, leaves, { gains, power: powerOf(after) - powerOf(team), verdict: gains.length ? 'better' : 'worse', why: gains.length ? 'Brings Full Crew.' : 'Costs power.' })
}
function lookAt(team: string[], id: string): LookView {
  const numbers = { ...makeLook(id).numbers, power: known(id).power }
  if (team.includes(id)) return makeLook(id, { numbers, swaps: [makeSwap(team.indexOf(id), { id, name: known(id).species.name })], best: null })
  const swaps = team.length < 3 ? [swapAt(team, team.length, id)] : team.map((_, place) => swapAt(team, place, id))
  const worth = ({ gains, power }: SwapView) => gains.length * 1000 + power
  const best = swaps.indexOf([...swaps].sort((one, other) => worth(other) - worth(one))[0]!)
  return makeLook(id, { numbers, swaps, best, fits: swaps[best]!.verdict === 'better' })
}

// A player with five Familiars, and a server that knows them
export function mockCrew(loadout = ['a', 'b', 'c'], more: Parameters<typeof mockApi>[0] = {}) {
  const me = { ...player, loadout, creatureCount: crowd.length }
  const asked: URLSearchParams[] = []
  const calls = mockApi({
    ...signedInHandlers,
    ...Object.fromEntries(crowd.map((one) => [`GET roster/${one.id}`, () => ({ body: one })])),
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: me } }),
    'GET player': () => ({ body: me }),
    'PUT player/loadout': () => ({ body: me }),
    'GET roster': (_body, request) => {
      const params = new URL(request.url).searchParams
      asked.push(params)
      const [role, ids] = [params.get('role'), params.get('ids')?.split(',')]
      const creatures = crowd.filter(({ id, species }) => (!role || species.role === role) && (!ids || ids.includes(id))).sort((x, y) => (params.get('way') === 'up' ? x.power - y.power : y.power - x.power))
      return { body: { creatures, total: creatures.length, page: 1, pageCount: 1 } }
    },
    'GET roster/scout': (_body, request) => {
      const team = scoutedIds(request, 'team')
      return { body: { team: reportOn(team), looks: scoutedIds(request, 'looks').map((id) => lookAt(team, id)) } }
    },
    'GET roster/suggestion': () => ({ body: { creatureIds: ['a', 'd', 'c'], text: 'Brings Full Crew, and Dell stands in front.' } }),
    ...more,
  })
  return { calls, asked }
}

// Answers the questions about width only
export const atWidth = (width: number) => vi.stubGlobal('matchMedia', (query: string) => {
  const [, side, limit] = /\((min|max)-width: (\d+)px\)/.exec(query) ?? []
  return { matches: side === 'min' ? width >= Number(limit) : side === 'max' && width <= Number(limit), addEventListener: () => {}, removeEventListener: () => {} }
})
