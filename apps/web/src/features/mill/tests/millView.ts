import type { Book, CreatureView, MillView, MillWorkerView, ProgramView, ShiftForecast, ShiftResult } from '@hollowtide/contracts'
import { creature, mockApi, player, signedInHandlers } from '../../../test/fixtures'
import { kin } from '../../../test/crew'

const HOUR = 3_600_000

export const teacher = kin('t', 'Krakenopy', 'Tanker', 900, 90, { level: 33, levelCap: 60, star: 2 })
export const pupil = kin('p', 'Threadle', 'Support', 120, 91, { level: 3, exp: 10, levelCap: 60, star: 2 })
export const second = kin('q', 'Yaklet', 'Tanker', 400, 92, { level: 24, levelCap: 60, star: 2, species: { ...creature.species, id: 92, name: 'Yaklet', elements: ['frost'] } })
export const others = [kin('x', 'Ash', 'Combat', 100, 93, { level: 5 }), kin('y', 'Bay', 'Combat', 100, 94, { level: 6 })]
export const household = [teacher, second, ...others, pupil]

export const PROGRAMS: ProgramView[] = [
  { id: 'wheel', name: 'The Wheel', text: 'Round and round.', hours: [1, 4, 8], open: true, opensWith: null, wanted: null },
  { id: 'errands', name: 'Harbour Errands', text: 'Parcels.', hours: [4], open: true, opensWith: null, wanted: 'frost' },
  { id: 'songs', name: 'The Old Songs', text: 'Moth hums.', hours: [8], open: false, opensWith: 'Bring the mill to level 3', wanted: null },
]
const shelf = (owned: Partial<Record<Book, number>> = {}): MillView['books'] => [
  { id: 'notes', name: 'Drift Notes', text: 'Damp pages', exp: 150, owned: owned.notes ?? 0 }, { id: 'log', name: "Ship's Log", text: 'Weather', exp: 700, owned: owned.log ?? 0 },
  { id: 'memoir', name: "Captain's Memoir", text: 'Three lies', exp: 3000, owned: owned.memoir ?? 0 },
]
export const makeMill = ({ owned, ...patch }: Partial<MillView> & { owned?: Partial<Record<Book, number>> } = {}): MillView => ({
  level: 2, places: 2, workers: [], programs: PROGRAMS, ceiling: { level: 33, name: 'Krakenopy' },
  upgrade: { level: 3, cost: { dust: 450, wick: 1 }, brings: ['The Old Songs'] }, books: shelf(owned), ...patch,
})

export const makeForecast = (hours: number, patch: Partial<ShiftForecast> = {}): ShiftForecast => ({ hours, exp: hours * 50, levelTo: 3 + hours, capped: false, also: null, ...patch })

// Begun so many hours ago
export function makeWorker(who: CreatureView, { ago = 1, now = Date.now(), ...patch }: Partial<MillWorkerView> & { ago?: number; now?: number } = {}): MillWorkerView {
  const hours = patch.hours ?? 4
  const startedAt = now - ago * HOUR
  const endsAt = new Date(startedAt + hours * HOUR).toISOString()
  return {
    id: `shift-${who.id}`, creature: { ...who, awayUntil: endsAt }, program: 'wheel', hours, startedAt: new Date(startedAt).toISOString(), endsAt, ready: ago >= hours,
    forecast: makeForecast(hours), soFar: Math.round(50 * Math.min(ago, hours)), ...patch,
  }
}

export const makeResult = (who: CreatureView, patch: Partial<ShiftResult> = {}): ShiftResult => ({
  mill: makeMill(), creature: { ...who, awayUntil: null, level: who.level + 2 }, levelBefore: who.level, expGained: 200, balances: {}, echoes: 0, mastery: null, early: false, text: 'It turned the wheel all the way round.', ...patch,
})

type Handlers = Parameters<typeof mockApi>[0]
// A signed in player who has been at the mill before
export function mockMill(mill: () => MillView, more: Handlers = {}, { welcomed = true, crew = household, patch = {} }: { welcomed?: boolean; crew?: CreatureView[]; patch?: Partial<typeof player> } = {}) {
  localStorage.setItem('hollowtide.mill.p1', JSON.stringify({ welcomed }))
  const me = { ...player, creatureCount: crew.length, loadout: ['t'], ...patch }
  return mockApi({
    ...signedInHandlers,
    'POST auth/refresh': () => ({ body: { accessToken: 'token-1', player: me } }), 'GET player': () => ({ body: me }),
    'GET adventure': () => ({ body: { islands: [], expedition: null } }), 'GET tower': () => ({ body: { run: null } }),
    'GET mill': () => ({ body: mill() }),
    'GET mill/forecast': (_body, request) => {
      const program = PROGRAMS.find(({ id }) => id === new URL(request.url).searchParams.get('program'))!
      return { body: program.hours.map((hours) => makeForecast(hours, program.id === 'errands' ? { exp: 0, also: 'Treats and dust, and sometimes a page to read' } : {})) }
    },
    'GET roster': () => ({ body: { creatures: crew, total: crew.length, page: 1, pageCount: 1 } }),
    ...more,
  })
}
