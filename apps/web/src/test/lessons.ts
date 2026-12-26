import type { BattleAction, Feature, PracticeBoard, PracticeId } from '@hollowtide/contracts'
import { guideFor, mockApi, player, signedInHandlers } from './fixtures'
import type { loadFights } from './realFights'

const IDS: PracticeId[] = ['turns', 'captain', 'together', 'weather', 'elements', 'ultimates', 'evolution', 'catching']
const GUIDED = IDS.slice(0, 4)
const NEEDS: Record<PracticeId, Feature> = {
  turns: 'harbour', captain: 'captain', together: 'encounter', weather: 'arena', elements: 'harbour', ultimates: 'encounter', evolution: 'evolution', catching: 'encounter',
}

export const boardFor = (open: readonly Feature[], done: readonly PracticeId[] = []): PracticeBoard => ({
  lessons: IDS.map((id) => ({
    id, title: `Lesson ${id}`, text: `About ${id}`, teaches: [`Skill of ${id}`], feature: NEEDS[id], reward: { dust: 15 },
    guided: GUIDED.includes(id), battle: id !== 'evolution' && id !== 'catching', open: open.includes(NEEDS[id]), done: done.includes(id),
  })),
})

type Handlers = Parameters<typeof mockApi>[0]
interface Served { someone?: typeof player; done?: PracticeId[]; handlers?: Handlers }
// Asked steps that are behind the player already
interface Course extends Served { answered?: 'all' }

export const serveLessons = ({ someone = player, done = [], handlers = {} }: Served = {}) => mockApi({
  ...signedInHandlers,
  'POST auth/refresh': () => ({ body: { accessToken: 't', player: someone } }),
  'GET player': () => ({ body: someone }),
  'GET guide': () => ({ body: guideFor(someone) }),
  'GET practice': () => ({ body: boardFor(someone.journey.open, done) }),
  ...handlers,
})

// The page plays against the drill engine of the server
export function serveDrill(fights: Awaited<ReturnType<typeof loadFights>>, lesson: PracticeId, { answered, ...served }: Course = {}) {
  const fight = fights(lesson)
  let { battle } = fight.opening
  let isOn = answered === 'all'
  while (isOn && battle.drill!.asks) battle = fight.act(fight.answer()!).battle
  const calls = serveLessons({
    ...served,
    handlers: {
      [`POST practice/${lesson}/start`]: () => {
        isOn = true
        return { body: fight.opening }
      },
      'GET battles/active': () => ({ body: { battle: isOn ? battle : null } }),
      [`POST battles/${battle.id}/actions`]: (body: unknown) => {
        const { action } = body as { action: BattleAction }
        const reason = fight.refusal(action)
        if (reason) return { status: 409, body: { error: { code: 'drill_step', message: reason } } }
        const step = fight.act(action)
        battle = step.battle
        return { body: step }
      },
      ...served.handlers,
    },
  })
  return { calls, battle: () => battle, answer: fight.answer }
}
